/* Helper, not on class diagram · sharing to PanPan from another app's Share menu: Android lists the installed app there (share_target in app.webmanifest), an iPhone needs a shortcut; both open PanPan with what was shared in the address */

/** The iCloud link of the iPhone shortcut (README.md says how it is made). With null here, nothing offers it */
export const IPHONE_SHORTCUT = 'https://www.icloud.com/shortcuts/e04cf2acbddf48cc959831d54c8a1cc9';

/** What the address calls them, the same names as in app.webmanifest. The link can be in any of them: TikTok puts it in the text */
export const SHARE_PARAMS = ['share-url', 'share-text', 'share-title'];

/** { text, title } of what was shared, or null when PanPan was opened as usual. query: the address's URLSearchParams */
export function sharedFrom(query) {
  const [url, text, title] = SHARE_PARAMS.map((name) => query.get(name)?.trim() ?? '');
  return url || text || title ? { text: [url, text, title].filter(Boolean).join(' '), title } : null;
}
