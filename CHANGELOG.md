# Changelog

Notable changes to QuickSwap are recorded here.

## 0.5.7 — 2026-11-29

- Skip favicon requests for common local hostnames such as `.lan`, `.home`, `.internal`, and single-label router names, as well as private, carrier-grade NAT, and benchmarking IP ranges.
- Apply the same local-host filtering in the wheel, popup, and Settings site list.

## 0.5.6 — 2026-11-29

- Keep the selected site label readable at minimum glass opacity on both dark and light pages.
- Avoid automatic favicon requests to localhost and private-network sites, which could trigger browser local-network permission prompts.
- Keep browser bookmark import available until the user grants its optional permission.
- Align the website and optional icon fields, show site favicons in Settings, and replace text arrows with accessible SVG controls.
- Add a settings-only reset action and Home/End/Page Up/Page Down wheel navigation for large saved-site lists.
- Preserve the delayed double-Space selection behavior so a double tap opens the currently highlighted site.

## 0.5.5 — 2026-11-28

- Refreshed the extension popup and Settings page with the wheel's glass surfaces, dark palette, and lime accent.
- Prepared separate Chromium/Blink and Firefox/Gecko packages with clear browser names.
- Added public-repository documentation, usage artwork, and an MIT license.
- Release package checks are static; a fresh cross-browser runtime pass remains to be completed.

## 0.5.4

- Added the circular website selector wheel, keyboard selection, type-to-search, and mouse/touchpad scrolling.
- Added website management, bookmark import, settings, and JSON backup/restore.
