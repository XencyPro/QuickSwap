# QuickSwap v0.5.6 package validation

## Completed static checks

- Both package manifests parse as JSON.
- Blink package uses a Chromium service worker; Gecko package declares Firefox background scripts and a Gecko extension ID.
- Each ZIP contains the runtime files, icons, and MIT license, with manifest.json at the archive root.
- No Safari/WebKit package is produced.
- JavaScript syntax is checked by the release build process when Node.js is available.
- ZIP SHA-256 checksums are generated and verified.
- A per-browser manual checklist is included. The project owner reports that target browsers were tested before this stable push; this build process does not repeat interactive browser tests.

## Limits

- Firefox permanent distribution/signing.
- Compatibility with Opera, Vivaldi, or other Chromium derivatives.

Static package checks do not prove that the extension is secure or that every browser update remains compatible. Firefox temporary installs still need Mozilla signing for permanent distribution.