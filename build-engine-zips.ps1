param(
  [string]$OutputDirectory = (Join-Path $PSScriptRoot 'dist'),
  [switch]$ReplaceExisting
)

$ErrorActionPreference = 'Stop'
$sourceDirectory = [System.IO.Path]::GetFullPath($PSScriptRoot)
$outputRoot = [System.IO.Path]::GetFullPath($OutputDirectory)
$sourceManifestPath = Join-Path $sourceDirectory 'manifest.json'
$sourceManifest = Get-Content -Raw -LiteralPath $sourceManifestPath | ConvertFrom-Json
$version = [string]$sourceManifest.version
$releaseDirectory = Join-Path $outputRoot "QuickSwap-v$version"
$runtimeFiles = @(
  'manifest.json', 'background.js', 'content.js', 'logo.png',
  'options.css', 'options.html', 'options.js',
  'popup.css', 'popup.html', 'popup.js', 'LICENSE'
)

if (-not (Test-Path -LiteralPath (Join-Path $sourceDirectory 'LICENSE'))) {
  throw 'LICENSE is missing from the source directory.'
}
foreach ($runtimeFile in $runtimeFiles) {
  if (-not (Test-Path -LiteralPath (Join-Path $sourceDirectory $runtimeFile) -PathType Leaf)) {
    throw "Required runtime file is missing: $runtimeFile"
  }
}
if (-not (Test-Path -LiteralPath (Join-Path $sourceDirectory 'icons') -PathType Container)) {
  throw 'Required icons directory is missing.'
}
if (-not (Test-Path -LiteralPath (Join-Path $sourceDirectory 'TEST-CHECKLIST.md') -PathType Leaf)) {
  throw 'TEST-CHECKLIST.md is missing from the source directory.'
}
if (Test-Path -LiteralPath $releaseDirectory) {
  if (-not $ReplaceExisting) {
    throw "Release folder already exists: $releaseDirectory. Review it or rerun with -ReplaceExisting to rebuild this generated release folder."
  }
  $resolvedOutputRoot = [System.IO.Path]::GetFullPath($outputRoot).TrimEnd([System.IO.Path]::DirectorySeparatorChar) + [System.IO.Path]::DirectorySeparatorChar
  $resolvedRelease = [System.IO.Path]::GetFullPath($releaseDirectory)
  if (-not $resolvedRelease.StartsWith($resolvedOutputRoot, [System.StringComparison]::OrdinalIgnoreCase) -or
      (Split-Path -Leaf $resolvedRelease) -ne "QuickSwap-v$version") {
    throw "Refusing to replace a folder outside the expected release path: $resolvedRelease"
  }
  Remove-Item -LiteralPath $resolvedRelease -Recurse -Force
}

New-Item -ItemType Directory -Path $releaseDirectory -Force | Out-Null

$targets = @(
  @{
    Package = "QuickSwap-Chromium-Chrome-Edge-Brave-$version"
    Engine = 'Blink / Chromium'
    Kind = 'blink'
    BrowserList = 'Google Chrome, Microsoft Edge, and Brave'
  },
  @{
    Package = "QuickSwap-Firefox-Gecko-$version"
    Engine = 'Gecko'
    Kind = 'gecko'
    BrowserList = 'Firefox desktop'
  }
)

foreach ($target in $targets) {
  $packageDirectory = Join-Path $releaseDirectory $target.Package
  New-Item -ItemType Directory -Path $packageDirectory | Out-Null

  foreach ($runtimeFile in $runtimeFiles) {
    Copy-Item -LiteralPath (Join-Path $sourceDirectory $runtimeFile) -Destination $packageDirectory
  }
  Copy-Item -LiteralPath (Join-Path $sourceDirectory 'icons') -Destination $packageDirectory -Recurse

  $manifestPath = Join-Path $packageDirectory 'manifest.json'
  $manifest = Get-Content -Raw -LiteralPath $manifestPath | ConvertFrom-Json
  if ($target.Kind -eq 'blink') {
    $manifest.background = [pscustomobject]@{ service_worker = 'background.js' }
  } else {
    $manifest.background = [pscustomobject]@{ scripts = @('background.js') }
    $manifest | Add-Member -NotePropertyName browser_specific_settings -Force -NotePropertyValue ([pscustomobject]@{
      gecko = [pscustomobject]@{ id = 'quickswap@xencypro.com'; strict_min_version = '128.0' }
    })
  }
  $json = ConvertTo-Json -InputObject $manifest -Depth 50
  [System.IO.File]::WriteAllText($manifestPath, $json + "`n", [System.Text.UTF8Encoding]::new($false))
  Get-Content -Raw -LiteralPath $manifestPath | ConvertFrom-Json | Out-Null

  $packageReadme = @"
# QuickSwap $($target.Engine) package

Version: $version
For: $($target.BrowserList)

This ZIP contains the unpacked extension files, a quick-start guide, and the MIT license. Saved websites and preferences are kept in the browser's local extension storage. Use **QuickSwap Settings → Backup & restore** to transfer them between browsers or profiles.

## Install

"@
  if ($target.Kind -eq 'blink') {
    $packageReadme += @"
1. Extract this ZIP.
2. Open the browser extensions page: chrome://extensions, edge://extensions, or brave://extensions.
3. Turn on **Developer mode**.
4. Select **Load unpacked** and select this extracted folder.
5. Open QuickSwap Settings, confirm the shortcut, and restore a backup if needed.

This same package targets Chrome, Edge, and Brave. Other Chromium browsers may accept it, but are not individually covered by the stated compatibility targets.
"@
  } else {
    $packageReadme += @"
1. Extract this ZIP.
2. Open about:debugging#/runtime/this-firefox.
3. Select **Load Temporary Add-on** and choose this folder's manifest.json.
4. Open QuickSwap Settings, confirm the shortcut, and restore a backup if needed.

Firefox removes temporary add-ons when it closes. A permanent Firefox install requires a signed add-on distributed through Mozilla's add-on process.
"@
  }
  $packageReadme += @"

## Use the wheel

- Press **Ctrl+Shift+Space** on Windows/Linux or **Command+Shift+Space** on macOS to open it. A browser or operating system can reserve the default shortcut; set or verify it in that browser's extension shortcut manager.
- Type part of a domain to jump to a match. Press **Space** to cycle and double-press **Space** to open the highlighted website. Adjust the double-Space interval in QuickSwap Settings.
- Use arrow keys to move one site, **Home/End** to jump to the first/last site, and **Page Up/Down** to skip one wheel page. Scroll the mouse wheel or touchpad to move one site at a time.
- Press **Escape** or click outside the wheel to close it.
- Save a page using the QuickSwap toolbar popup or the right-click menu. Use Settings to edit sites, import selected bookmarks, adjust appearance, and download/restore a JSON backup.
- Bookmark access is requested only when you choose **Load browser bookmarks**. Favicons for localhost and private-network sites are skipped to avoid unexpected local-network permission prompts.

QuickSwap stores saved websites and preferences in the browser profile. Nothing is uploaded to a QuickSwap server. Browser-protected pages such as extension settings cannot host the wheel.
"@
  [System.IO.File]::WriteAllText((Join-Path $packageDirectory 'README.md'), $packageReadme, [System.Text.UTF8Encoding]::new($false))

  $zipPath = Join-Path $releaseDirectory "$($target.Package).zip"
  Compress-Archive -Path (Join-Path $packageDirectory '*') -DestinationPath $zipPath -CompressionLevel Optimal
}

$setupGuide = @"
# QuickSwap v$version — browser package guide

## Choose a ZIP

| ZIP | Engine | Browser |
|---|---|---|
| QuickSwap-Chromium-Chrome-Edge-Brave-$version.zip | Blink / Chromium | Google Chrome, Microsoft Edge, Brave |
| QuickSwap-Firefox-Gecko-$version.zip | Gecko | Firefox desktop |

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
"@
[System.IO.File]::WriteAllText((Join-Path $releaseDirectory 'README-Cross-Browser-Setup.md'), $setupGuide, [System.Text.UTF8Encoding]::new($false))

$validation = @"
# QuickSwap v$version package validation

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
"@
[System.IO.File]::WriteAllText((Join-Path $releaseDirectory 'VALIDATION.md'), $validation, [System.Text.UTF8Encoding]::new($false))
Copy-Item -LiteralPath (Join-Path $sourceDirectory 'TEST-CHECKLIST.md') -Destination $releaseDirectory

$zipFiles = Get-ChildItem -LiteralPath $releaseDirectory -Filter '*.zip' | Sort-Object Name
$hashLines = foreach ($zip in $zipFiles) {
  $hash = Get-FileHash -LiteralPath $zip.FullName -Algorithm SHA256
  "$($hash.Hash.ToLower())  $($zip.Name)"
}
[System.IO.File]::WriteAllLines((Join-Path $releaseDirectory 'SHA256SUMS.txt'), $hashLines, [System.Text.UTF8Encoding]::new($false))

foreach ($zip in $zipFiles) {
  $expected = (Get-Content -LiteralPath (Join-Path $releaseDirectory 'SHA256SUMS.txt') | Where-Object { $_ -match "  $([regex]::Escape($zip.Name))$" } | Select-Object -First 1).Split(' ')[0]
  $actual = (Get-FileHash -LiteralPath $zip.FullName -Algorithm SHA256).Hash.ToLower()
  if ($actual -ne $expected) { throw "Checksum mismatch: $($zip.Name)" }
  $entries = @([System.IO.Compression.ZipFile]::OpenRead($zip.FullName).Entries | ForEach-Object FullName)
  if ('manifest.json' -notin $entries -or 'LICENSE' -notin $entries) { throw "Required files missing from archive: $($zip.Name)" }
}

$node = Get-Command node -ErrorAction SilentlyContinue
if ($node) {
  foreach ($script in @('background.js', 'content.js', 'options.js', 'popup.js')) {
    & $node.Source --check (Join-Path $sourceDirectory $script)
    if ($LASTEXITCODE -ne 0) { throw "JavaScript syntax check failed: $script" }
  }
}

Write-Output "Created versioned packages: $releaseDirectory"
Get-ChildItem -LiteralPath $releaseDirectory -Filter '*.zip' | Select-Object Name, Length
