// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

// Where the site's links point, in one place.

export const VERSION = __APP_VERSION__;
export const REPO = "https://github.com/rwetz/biblelm";
export const RELEASE = `${REPO}/releases/latest`;
export const WALKTHROUGH = `${REPO}/blob/main/docs/media/biblelm-walkthrough.mp4`;
export const NOTICES = `${REPO}/blob/main/THIRD-PARTY-NOTICES.md`;
export const CREDITS = `${REPO}/blob/main/docs/art-credits.md`;
export const HOME = "https://ryanwetzstein.com";

/**
 * The cathedral walkthrough (cathedral-of-st-vigilia) is not ready: until it
 * is, its section is a dithered still marked "in progress" and the engine is
 * never loaded. To open it, set NAVE_URL to where the built walkthrough is
 * served and NAVE_LIVE to true; the section then offers "Walk in".
 */
export const NAVE_LIVE = false;
export const NAVE_URL = "/nave/";
