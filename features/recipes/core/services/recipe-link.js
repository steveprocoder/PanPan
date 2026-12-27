/* Helper, not on class diagram · links to recipes: finding one in pasted or shared text, and which app or website it goes to */

const MAX_LENGTH = 2000;

/** Where videos and posts come from. Anything else is a website */
const APPS = [
  { id: 'tiktok', name: 'TikTok', hosts: ['tiktok.com'] },
  { id: 'instagram', name: 'Instagram', hosts: ['instagram.com', 'instagr.am'] },
  { id: 'youtube', name: 'YouTube', hosts: ['youtube.com', 'youtu.be'] },
  { id: 'facebook', name: 'Facebook', hosts: ['facebook.com', 'fb.watch', 'fb.com'] },
  { id: 'pinterest', name: 'Pinterest', hosts: ['pinterest.com', 'pinterest.co.uk', 'pin.it'] },
  { id: 'snapchat', name: 'Snapchat', hosts: ['snapchat.com'] },
  { id: 'threads', name: 'Threads', hosts: ['threads.net', 'threads.com'] },
  { id: 'x', name: 'X', hosts: ['x.com', 'twitter.com'] },
  { id: 'reddit', name: 'Reddit', hosts: ['reddit.com', 'redd.it'] },
];

/**
 * The first web link in a text, or null. Apps often share words around it ("Look at this! https://vm.tiktok.com/abc"), and people
 * leave out the https://. Only http and https count, so what comes back is safe to put behind a button.
 */
export function findLink(text) {
  const words = String(text ?? '').trim();
  const found = words.match(/https?:\/\/[^\s<>"']+/i)?.[0] ?? (/^[\w-]+(\.[\w-]+)+(\/\S*)?$/.test(words) ? `https://${words}` : null);
  if (!found) return null;
  try {
    const url = new URL(found.replace(/[.,;:!?)\]]+$/, ''));
    return url.hostname.includes('.') && url.href.length <= MAX_LENGTH ? url.href : null;
  } catch {
    return null;
  }
}

/** Where a link goes: { id, name, icon, isApp }. The name of a website is its address: 'bbcgoodfood.com' */
export function placeOf(link) {
  const host = new URL(link).hostname.replace(/^(www|m)\./, '');
  const app = APPS.find(({ hosts }) => hosts.some((known) => host === known || host.endsWith(`.${known}`)));
  return app ? { id: app.id, name: app.name, icon: 'video', isApp: true } : { id: 'website', name: host, icon: 'search', isApp: false };
}
