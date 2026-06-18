# Short Video Blocker

A small Manifest V3 browser extension for desktop YouTube and Facebook. It hides YouTube Shorts, blocks direct Shorts pages, hides Facebook Reels, and blocks direct Reels pages.

## Install locally

1. Open Chrome or Edge.
2. Go to `chrome://extensions` or `edge://extensions`.
3. Enable Developer mode.
4. Choose Load unpacked.
5. Select this folder: `outputs/youtube-shorts-blocker`.

## Controls

- Extension: turn all rules on or off.
- YouTube rules: enable or disable YouTube-only rules.
- Hide Shorts: remove Shorts navigation links, shelves, reels, and tiles.
- Block Shorts pages: handle direct `youtube.com/shorts/...` links.
- Stop scrolling: hide extra Shorts items inside the Shorts reel.
- Facebook rules: enable or disable Facebook-only rules.
- Hide Reels: remove Facebook Reels cards, links, and tabs.
- Block Reels pages: handle direct `facebook.com/reel/...` and `facebook.com/reels/...` links.

The popup lets you choose what happens when a YouTube Short or Facebook Reel opens.

## Notes

YouTube and Facebook change their layouts often, so selectors may need updates over time. This extension targets desktop/browser web pages; it cannot modify native mobile apps.
