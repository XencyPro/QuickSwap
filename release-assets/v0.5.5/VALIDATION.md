# QuickSwap v0.5.5 package validation

## Completed static checks

- Both package manifests parse as JSON.
- Blink package uses a Chromium service worker; Gecko package declares Firefox background scripts and a Gecko extension ID.
- Each ZIP contains the runtime files, icons, and MIT license, with manifest.json at the archive root.
- No Safari/WebKit package is produced.
- JavaScript syntax is checked by the release build process when Node.js is available.
- ZIP SHA-256 checksums are generated and verified.
- A per-browser manual checklist is included for recording runtime results before publication.

## Not established by these checks

- Fresh browser runtime testing in Chrome, Edge, Brave, or Firefox.
- Firefox permanent distribution/signing.
- Compatibility with Opera, Vivaldi, or other Chromium derivatives.

Treat this as a locally prepared release candidate until the manual browser checklist has been completed.