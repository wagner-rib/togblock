/* Shop-wide switches. */

/** Door / Room Sign on sale. false hides it everywhere customers browse (pages, builder tab, links,
 *  sitemap); its product page redirects to the letters. Old orders, admin and emails are unaffected.
 *  To bring it back: first add a new photo as public/products/charlie-sign.jpg (the old one was not ours and
 *  was deleted) or update the links to it, then set to true and rebuild. */
export const DOOR_SIGN_ENABLED = false;
