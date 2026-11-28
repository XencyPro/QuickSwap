# Contributing to QuickSwap

Thanks for taking an interest in QuickSwap. Bug reports and focused pull requests are welcome.

## Before opening an issue

- Include the QuickSwap version and browser name/version.
- Describe the steps to reproduce the behavior and what you expected to happen.
- Remove private URLs, profile data, and personal information from screenshots or logs.
- For browser-specific problems, say whether the browser is Chromium/Blink or Firefox/Gecko.

## Local development

1. Clone or download this repository.
2. Load the repository folder as an unpacked extension in a Chromium browser, or load `manifest.json` as a temporary add-on in Firefox.
3. Make a focused change and verify the affected flow in the target browser.
4. Run `node --check` on any changed JavaScript file.
5. Run `./build-engine-zips.ps1` in PowerShell to create the engine-specific packages.

The release script uses only the extension runtime files and `LICENSE` in each ZIP. It creates generated output under `dist/`, which is intentionally ignored by Git.

## Pull request checklist

- Explain the user-facing change and the browser(s) affected.
- Include manual verification steps and clearly identify anything not tested.
- Do not include browser profile data, backups, credentials, or generated release ZIPs.
- Update `CHANGELOG.md` when the change affects users.

## Project principles

- Keep saved sites and preferences local to the browser profile unless a future change explicitly adds sync.
- Request optional permissions only when the user chooses the feature that needs them.
- Keep the launcher keyboard-first and preserve the wheel's compact glassmorphism design.
