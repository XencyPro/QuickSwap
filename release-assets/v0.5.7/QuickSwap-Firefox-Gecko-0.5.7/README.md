# QuickSwap Gecko package

Version: 0.5.7
For: Firefox desktop

This ZIP contains the unpacked extension files, a quick-start guide, and the MIT license. Saved websites and preferences are kept in the browser's local extension storage. Use **QuickSwap Settings → Backup & restore** to transfer them between browsers or profiles.

## Install
1. Extract this ZIP.
2. Open about:debugging#/runtime/this-firefox.
3. Select **Load Temporary Add-on** and choose this folder's manifest.json.
4. Open QuickSwap Settings, confirm the shortcut, and restore a backup if needed.

Firefox removes temporary add-ons when it closes. A permanent Firefox install requires a signed add-on distributed through Mozilla's add-on process.
## Use the wheel

- Press **Ctrl+Shift+Space** on Windows/Linux or **Command+Shift+Space** on macOS to open it. A browser or operating system can reserve the default shortcut; set or verify it in that browser's extension shortcut manager.
- Type part of a domain to jump to a match. Press **Space** to cycle and double-press **Space** to open the highlighted website. Adjust the double-Space interval in QuickSwap Settings.
- Use arrow keys to move one site, **Home/End** to jump to the first/last site, and **Page Up/Down** to skip one wheel page. Scroll the mouse wheel or touchpad to move one site at a time.
- Press **Escape** or click outside the wheel to close it.
- Save a page using the QuickSwap toolbar popup or the right-click menu. Use Settings to edit sites, import selected bookmarks, adjust appearance, and download/restore a JSON backup.
- Bookmark access is requested only when you choose **Load browser bookmarks**. Favicons for localhost and private-network sites are skipped to avoid unexpected local-network permission prompts.

QuickSwap stores saved websites and preferences in the browser profile. Nothing is uploaded to a QuickSwap server. Browser-protected pages such as extension settings cannot host the wheel.