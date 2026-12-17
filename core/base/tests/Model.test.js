/* Helper, not on class diagram · tests for core/base/Model.js: schema defaults, validate, toJSON and fromJSON */
import { Model } from '../Model.js';
import { assert, equal, deepEqual } from '../../../tools/assert.js';

// A small model just for these tests
const JarSchema = {
  jarId: { type: 'id' },
  label: { type: 'text', required: true },
  grams: { type: 'number', min: 0 },
  opened: { type: 'bool', default: false },
  kind: { type: 'enum', values: ['jam', 'honey'], default: 'jam' },
  bought: { type: 'date' },
  tags: { type: 'list', of: 'text' },
};
class Jar extends Model {
  static schema = JarSchema;
  static collection = 'jars';
}

export function fillsMissingFieldsFromTheSchema() {
  const jar = new Jar({ jarId: 'jar-001', label: 'Jam' });
  equal(jar.jarId, 'jar-001');
  equal(jar.grams, null, 'no default: null');
  equal(jar.opened, false, 'default');
  equal(jar.kind, 'jam', 'enum default');
  deepEqual(jar.tags, [], 'list default');
  equal('colour' in new Jar({ colour: 'red' }), false, 'fields not in the schema are dropped');
}

export function validateListsEveryProblem() {
  deepEqual(new Jar({ label: 'Jam', grams: 200, bought: '2026-12-13' }).validate(), [], 'a valid jar');
  const errors = new Jar({ grams: -5, kind: 'pickle', bought: '13/12/2026', tags: [1] }).validate();
  deepEqual(errors, [
    'label is required',
    'grams must be at least 0',
    'kind must be one of jam, honey',
    'bought must be date',
    'tags must hold only text values',
  ]);
}

export function toJSONAndFromJSONRoundTrip() {
  const row = { jarId: 'jar-002', label: 'Honey', grams: 340, opened: true, kind: 'honey', bought: '2026-12-01', tags: ['breakfast'] };
  const jar = Jar.fromJSON(row);
  assert(jar instanceof Jar, 'fromJSON makes a Jar');
  deepEqual(jar.toJSON(), row);
  jar.tags.push('toast');
  deepEqual(row.tags, ['breakfast'], 'the model keeps its own copy');
}
