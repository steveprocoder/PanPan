/* Helper, not on class diagram · tests for core/data/LocalRepository.js: the user profile goes from seed to model and back, invalid models are refused, and a new datapoint is one schema line */
import { LocalRepository } from '../LocalRepository.js';
import { HardcodedDataSource } from '../sources/HardcodedDataSource.js';
import { UserProfile } from '../../../shared/user/models/UserProfile.js';
import { UserProfileSchema } from '../../../shared/user/schema/user-profile.schema.js';
import { collections as sharedCollections } from '../../../shared/collections.js';
import { assert, equal, rejects } from '../../../tools/assert.js';

async function repositoryWith(collections) {
  const source = new HardcodedDataSource({ collections });
  await source.loadSeeds();
  return new LocalRepository({ source, collections });
}

export async function loadsTheSeededProfileAsAUserProfile() {
  const repo = await repositoryWith(sharedCollections);
  const profile = await repo.loadUserProfile('user-1');
  assert(profile instanceof UserProfile, 'a UserProfile model');
  equal(profile.expiryAlertDays, 2);
  equal(profile.macroTrackingEnabled, true);
  equal(await repo.loadUserProfile('user-404'), null, 'an unknown user is null');
}

export async function savesAChangedProfile() {
  const repo = await repositoryWith(sharedCollections);
  const profile = await repo.loadUserProfile('user-1');
  profile.updatePreference('reducedMotion', true);
  equal(await repo.saveUserProfile(profile), true);
  profile.updatePreference('reducedMotion', false);
  equal((await repo.loadUserProfile('user-1')).reducedMotion, true, 'the saved value, not the later change');
}

export async function refusesAnInvalidProfile() {
  const repo = await repositoryWith(sharedCollections);
  const profile = await repo.loadUserProfile('user-1');
  profile.expiryAlertDays = 'soon';
  await rejects(() => repo.saveUserProfile(profile), 'expected validate() errors to stop the save');
}

export function theAppHasOneSharedRepository() {
  return import('../LocalRepository.js').then(({ repository }) => {
    assert(repository instanceof LocalRepository, 'repository is a LocalRepository');
    assert(repository.source instanceof HardcodedDataSource, "config.js says 'hardcoded'");
  });
}

/*
 * A new datapoint is one line (CLAUDE.md rule 7): a test-only profile model whose schema gains one line, favouriteFood.
 * Nothing else changes, yet the field comes in from the seed, through the source and the repository into the model,
 * and back out through save.
 */
class TestProfile extends UserProfile {
  static schema = {
    ...UserProfileSchema,
    favouriteFood: { type: 'text', default: 'toast' }, // the one new line
  };
}

export async function aNewDatapointIsOneSchemaLine() {
  const collections = {
    userProfiles: {
      model: TestProfile,
      seed: async () => ({ default: [{ userId: 'user-1', favouriteFood: 'cheese' }, { userId: 'user-2' }] }),
    },
  };
  const repo = await repositoryWith(collections);
  const profile = await repo.loadUserProfile('user-1');
  assert(profile instanceof TestProfile, 'the registered model is used');
  equal(profile.favouriteFood, 'cheese', 'from the seed into the model');
  equal((await repo.loadUserProfile('user-2')).favouriteFood, 'toast', 'a row without it gets the default');
  profile.favouriteFood = 'eggs';
  await repo.saveUserProfile(profile);
  equal((await repo.source.get('userProfiles', 'user-1')).favouriteFood, 'eggs', 'saved in the record');
  equal((await repo.loadUserProfile('user-1')).favouriteFood, 'eggs', 'and loaded back');
}
