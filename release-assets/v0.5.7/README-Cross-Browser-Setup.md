# QuickSwap v0.5.7 — browser package guide

## Choose a ZIP

| ZIP | Engine | Browser |
|---|---|---|
| QuickSwap-Chromium-Chrome-Edge-Brave-0.5.7.zip | Blink / Chromium | Google Chrome, Microsoft Edge, Brave |
| QuickSwap-Firefox-Gecko-0.5.7.zip | Gecko | Firefox desktop |

Opera, Vivaldi, and other Chromium browsers may accept the Blink package, but are not individually runtime-tested for this release. Safari/WebKit is not included.

## Install

Extract the ZIP first. Use the matching instructions in the package's README.md. Chromium browsers load the extracted folder through their extensions page with Developer mode enabled. Firefox loads manifest.json as a temporary add-on from about:debugging.

## Move saved sites

Each browser profile has its own extension storage. In QuickSwap Settings, select **Download backup** in the old installation, then **Restore backup** in the new one. Restoring replaces that installation's saved websites and wheel settings after confirmation.

## Controls and privacy

Open the wheel with Ctrl+Shift+Space (Windows/Linux) or Command+Shift+Space (macOS). Type to search, press Space to cycle, double-Space to open, scroll to move one site, or Escape to close. Save pages from the toolbar popup or right-click menu. Saved data remains in the local browser profile; see the repository README for all settings and permissions.

## Checksums

SHA256SUMS.txt contains a SHA-256 digest for each ZIP. Checking it is optional for installing a local copy; it helps confirm that an archive matches the one whose checksum you received. It does not prove the extension is safe or that it works correctly.

## Validation scope

Package manifests, required files, JavaScript syntax, ZIP contents, and SHA-256 digests are checked during packaging. These checks do not replace a fresh manual runtime test in each browser family. See VALIDATION.md for the release status.

Complete TEST-CHECKLIST.md from the repository before publishing the release.