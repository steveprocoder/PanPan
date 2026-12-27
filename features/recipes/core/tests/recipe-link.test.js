/* Helper, not on class diagram · tests for finding the link in pasted or shared text, and where it goes */
import { findLink, placeOf } from '../services/recipe-link.js';
import { deepEqual, equal } from '../../../../tools/assert.js';

export function aLinkIsFoundAmongOtherWords() {
  equal(findLink('Look at this! https://vm.tiktok.com/ZGabc/ so good'), 'https://vm.tiktok.com/ZGabc/');
  equal(findLink('(see https://example.com/pie).'), 'https://example.com/pie');
  equal(findLink('  www.bbcgoodfood.com/recipes/pancakes '), 'https://www.bbcgoodfood.com/recipes/pancakes');
  equal(findLink('https://www.instagram.com/reel/abc/?igsh=1&x=2'), 'https://www.instagram.com/reel/abc/?igsh=1&x=2');
}

export function whatIsNotAWebLinkIsRefused() {
  for (const text of ['', null, undefined, 'pancakes', 'eggs and milk', 'javascript:alert(1)', 'data:text/html,hi', 'ftp://a.com/x', 'https://', 'https://localhost', `https://a.com/${'x'.repeat(2000)}`]) equal(findLink(text), null, String(text));
}

export function itKnowsWhereALinkGoes() {
  const at = (link) => placeOf(link).id;
  deepEqual(['https://vm.tiktok.com/a', 'https://www.instagram.com/p/a', 'https://youtube.com/shorts/a', 'https://youtu.be/a', 'https://m.facebook.com/reel/1', 'https://x.com/a', 'https://www.bbcgoodfood.com/a'].map(at),
    ['tiktok', 'instagram', 'youtube', 'youtube', 'facebook', 'x', 'website']);
  equal(at('https://nottiktok.com/a'), 'website', 'a name that only ends the same');
  equal(at('https://netflix.com/a'), 'website');
  equal(placeOf('https://www.bbcgoodfood.com/a').name, 'bbcgoodfood.com');
}
