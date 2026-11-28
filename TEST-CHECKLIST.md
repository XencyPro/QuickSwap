# QuickSwap v0.5.7 manual release checklist

The project owner reported testing the v0.5.6 target engines. For v0.5.7, specifically verify that opening the wheel with saved local addresses never triggers a local-network permission prompt.

## Chrome

Browser version: __________  Date: __________

- [ ] ZIP extracts and the unpacked extension loads without a manifest error.
- [ ] First install opens QuickSwap Settings; extension stays enabled after browser restart.
- [ ] Shortcut opens the wheel on a normal website; verify or assign it in Chrome's shortcut manager.
- [ ] Save the current page from the toolbar and save a page/link from the context menu; duplicate handling is clear.
- [ ] Wheel shows exact saved hostnames and usable site icons; type-to-search selects a matching site.
- [ ] Space advances one item, double-Space opens the highlighted item, and the response-time setting changes the interval.
- [ ] Home/End jumps to the first/last saved site; Page Up/Down skips by one wheel page.
- [ ] Mouse wheel and touchpad each move the selection one site at a time without rapid skipping.
- [ ] Opening behavior works for new tab, current tab, and background tab.
- [ ] Light and dark glass themes remain readable at minimum opacity; wheel size, site count, and saved-site limit work.
- [ ] Bookmark import lets the user filter/select bookmarks; bookmark permission is requested only when needed.
- [ ] Saved-site favicons and reorder icons render; local/private-network sites do not trigger favicon permission prompts.
- [ ] Reset settings restores defaults but keeps saved websites.
- [ ] Backup download and restore work; restore confirmation is shown and data stays local.
- [ ] Protected pages fail safely; extension errors and background worker state show no unexpected error.

## Microsoft Edge

Browser version: __________  Date: __________

- [ ] Repeat all applicable Chrome checks using the shared Chromium ZIP and Edge shortcut manager.
- [ ] Shortcut settings button/address works with `edge://extensions/shortcuts`.

## Brave

Browser version: __________  Date: __________

- [ ] Repeat all applicable Chrome checks using the shared Chromium ZIP and Brave shortcut manager.
- [ ] Shortcut settings button/address works with `brave://extensions/shortcuts`.

## Firefox desktop

Browser version: __________  Date: __________

- [ ] ZIP extracts and loads as a temporary add-on from `about:debugging#/runtime/this-firefox`.
- [ ] Note that temporary add-ons are removed when Firefox closes; verify the shortcut under Firefox Add-ons → Manage Extension Shortcuts.
- [ ] Repeat the saved-site, wheel, search, scrolling, settings, bookmark, and backup/restore checks above.
- [ ] Confirm the Firefox console and browser extension errors show no unexpected issue.

## Report summary

| Browser | Version | Load | Core wheel | Save/import/backup | Notes |
|---|---|---|---|---|---|
| Chrome | | | | | |
| Edge | | | | | |
| Brave | | | | | |
| Firefox | | | | | |

Opera, Vivaldi, Safari/WebKit, and other browser families are outside this release's tested target list.
