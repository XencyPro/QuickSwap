<p align="center">
  <img src="logo.png" alt="QuickSwap logo" width="96">
</p>

<h1 align="center">QuickSwap</h1>

<p align="center">A keyboard-first launcher for your saved websites.</p>

<p align="center">
  Save useful sites, open the circular glass wheel over your current page, and choose a destination with the keyboard or scroll wheel.
</p>

![QuickSwap wheel with the browser background blurred](docs/images/quickswap-wheel-github.png)

## Browser packages

QuickSwap has two browser-engine builds in this release. Chromium browsers share one Blink package; Firefox uses the separate Gecko package. Safari/WebKit is not included.

| Release ZIP | Engine | Browser |
|---|---|---|
| `QuickSwap-Chromium-Chrome-Edge-Brave-0.5.6.zip` | Blink / Chromium | Google Chrome, Microsoft Edge, Brave |
| `QuickSwap-Firefox-Gecko-0.5.6.zip` | Gecko | Firefox desktop |

Opera, Vivaldi, and other Chromium browsers may accept the Chromium ZIP, but they have not been individually runtime-tested. Safari/WebKit is intentionally not included.

## Download v0.5.6

- [Chromium package — Chrome, Edge, Brave](release-assets/v0.5.6/QuickSwap-Chromium-Chrome-Edge-Brave-0.5.6.zip)
- [Firefox package](release-assets/v0.5.6/QuickSwap-Firefox-Gecko-0.5.6.zip)
- [Cross-browser setup guide](release-assets/v0.5.6/README-Cross-Browser-Setup.md)
- [SHA-256 checksums](release-assets/v0.5.6/SHA256SUMS.txt)

The project owner reports that the target browsers have been tested. Package generation also checks manifests, JavaScript syntax, ZIP contents, and archive checksums. See the [validation notes](release-assets/v0.5.6/VALIDATION.md) and [manual checklist](release-assets/v0.5.6/TEST-CHECKLIST.md).

## Install

Download the matching ZIP linked above and extract it first. The ZIP itself is not loaded directly in Chrome, Edge, Brave, or Firefox.

### Chrome, Edge, and Brave

1. Extract `QuickSwap-Chromium-Chrome-Edge-Brave-0.5.6.zip`.
2. Open the browser's extensions page:
   - Chrome: `chrome://extensions`
   - Edge: `edge://extensions`
   - Brave: `brave://extensions`
3. Turn on **Developer mode**.
4. Select **Load unpacked** and choose the extracted `QuickSwap-Chromium-Chrome-Edge-Brave-0.5.6` folder.
5. Open QuickSwap Settings once, check the shortcut, then import a backup if you have one.

The same ZIP is used for all three browsers. Their extension shortcut pages are browser-specific.

### Firefox

1. Extract `QuickSwap-Firefox-Gecko-0.5.6.zip`.
2. Open `about:debugging#/runtime/this-firefox`.
3. Select **Load Temporary Add-on** and choose the extracted folder's `manifest.json`.
4. Open QuickSwap Settings once, check the shortcut, then import a backup if you have one.

Firefox removes temporary add-ons when it closes. For a permanent Firefox install, QuickSwap must be submitted and signed through Mozilla's add-on distribution process.

## Use the wheel

- Open it with **Ctrl+Shift+Space** on Windows/Linux, or **Command+Shift+Space** on macOS. The browser may leave the default unassigned if another shortcut owns it.
- In QuickSwap Settings, use **Change shortcut settings** to find the browser's shortcut manager. Chromium browsers may block extension-driven navigation to their internal settings pages, so QuickSwap shows the address to copy into the browser's address bar.
- Type part of a saved domain to jump to the closest match.
- Press **Space** to move forward one site. Double-press **Space** within the adjustable response time to open the selected site.
- Use the arrow keys to move one site, **Home/End** to jump to the first/last site, and **Page Up/Down** to skip a wheel page.
- Scroll the mouse wheel or touchpad to move one site at a time.
- Press **Escape** or click outside the wheel to close it.
- The wheel shows each saved site's favicon and hostname, including subdomains such as `subdomain.example.com`.

## Save and manage websites

- Click the QuickSwap toolbar icon and choose **Save current page**.
- Right-click a page or link and choose the QuickSwap save option.
- Add or edit a site in Settings.
- Import selected bookmarks. Chrome and Firefox can request bookmark permission when this feature is used. Bookmark HTML files can also be imported.
- Use **Backup & restore** to move saved sites and preferences between browsers or profiles.

QuickSwap stores data locally in each browser profile. Data is not synced between browsers automatically. Export a backup before replacing an unpacked extension from a different folder path; the browser may assign it a different extension ID and separate its local storage.

## Settings

QuickSwap Settings includes the double-Space response time, number of sites on the wheel, maximum saved sites, open behavior, dark/light wheel appearance, wheel size, glass opacity/blur, favicon size, and a settings reset that preserves saved sites. The popup and Settings page use the same glass surface, dark background, and lime accent as the wheel.

## Privacy and permissions

QuickSwap has no account, server, analytics, or cloud sync. Saved URLs and preferences remain in the browser's local extension storage. A backup file is created only when you choose to export it.

| Permission | Purpose |
|---|---|
| `storage` | Save sites and settings in this browser profile |
| `activeTab`, `scripting` | Show the wheel on the page you invoke it from |
| `contextMenus` | Add the right-click save options |
| Optional `bookmarks` | Read bookmarks only after you choose the import feature and grant access |

The wheel cannot be injected into browser settings, extension stores, or other protected pages. A browser or operating system shortcut can also take priority over QuickSwap's shortcut.

## Build release packages

From a PowerShell prompt in this folder, run:

```powershell
.\build-engine-zips.ps1
```

The script creates extracted package folders and the two named ZIPs under `dist/QuickSwap-v0.5.6/`, plus a setup guide, browser test checklist, validation notes, and SHA-256 checksums. To deliberately rebuild the generated release folder, add `-ReplaceExisting`. Users do not need to validate checksums to install the ZIP; the checksum file is an optional integrity check for release maintainers.

## Release status

Version 0.5.6 contains the wheel readability, bookmark import, favicon, settings reset, and navigation fixes. The project owner reports completing runtime testing across the target engines; the build process independently checks package structure, manifests, JavaScript syntax, and ZIP checksums.

See [CHANGELOG.md](CHANGELOG.md), [CONTRIBUTING.md](CONTRIBUTING.md), and [LICENSE](LICENSE).
Use [TEST-CHECKLIST.md](TEST-CHECKLIST.md) to record the final manual pass for each browser before publishing a release.
