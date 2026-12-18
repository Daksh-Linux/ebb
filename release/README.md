# Publishing ebb for Windows

The source targets ebb 1.0 RC1 (1.0.0.0) for Windows x64. Preview identities and example.invalid links are intentionally unusable for public delivery. The unsigned packages are for validation only. Do not tell users to disable Windows protections.

## 1. Build and test

Follow source/BUILD.md. Keep engine, the launcher and the app directory together. Use a clean build directory. In PowerShell, set $sdk to the x64 Windows SDK directory containing MakeAppx.exe and SignTool.exe. Set $out to an absolute directory outside the source checkout. Run from the project root.

    ./source/build.ps1
    ./tests/check.ps1 -Build .
    ./release/package.ps1 -Sdk $sdk -Out $out -Channel Store -Rehearsal
    ./release/package.ps1 -Sdk $sdk -Out $out -Channel Direct -Rehearsal

The suite needs Node.js 24 and creates isolated temporary profiles. It uses a loopback HTTP server and exercises an opt-in search query for weather london. Review logs and remove only test profiles when finished. For package checks run Python 3.11 or later.

    python release/verify.py "$out/DakshHQ.EbbPreview.Store-1.0.0.0-x64.msix" "$out/DakshHQ.EbbPreview.Direct-1.0.0.0-x64.msix" "$out/ebb.appinstaller.pending"

This candidate locks the runtime to Fedora's SHA-256 inventory in release/engine.sha256. A fresh source build can have different binaries. Review and regenerate the list from the verified clean runtime when building another version. Never auto-approve unknown changes. The RC1 launcher uses an isolated portable profile.

    python release/check_cases.py "$out/ebb.appinstaller.pending"

The metadata checks simulate an upgrade and reject inconsistent versions, unsigned preview configuration in production, unexpected publishers, redirects to another package host, and rollback settings. They do not launch Windows App Installer. Before signing subsequent releases use python release/update_check.py FEED CURRENT_MSIX PREVIOUS_MSIX with the last published direct package. Keep the HTTPS endpoint fixed.

The package script creates separate temporary staging directories. It ships the compiled browser, required media, launcher and notices. The UI is compiled into Chromium. Portable and packaged versions use separate profile folders. The Store and direct channels have distinct identities and do not share sessions. Keep each channel's identity and publisher constant across updates.

## 2. Microsoft Store

1. Register in [Partner Center](https://partner.microsoft.com/dashboard), verify the account and reserve the app name. Use the exact package identity name, publisher and display name from Product identity. Check current [Store policies](https://learn.microsoft.com/en-us/windows/apps/publish/store-policies) and explain why the desktop Chromium process needs runFullTrust.
2. Set $storeName, $storePublisher and $display to the reserved values. Build a fresh package.

       ./release/package.ps1 -Sdk $sdk -Out $out -Channel Store -Name $storeName -Publisher $storePublisher -DisplayPublisher $display

3. Run the Windows App Certification Kit. Supply Store artwork, system requirements, supported languages, age rating, publisher and privacy URLs, support contact, and a truthful description of media limitations. Submit the MSIX for private testing first. Microsoft signs the Store package. Confirm updates through the Store. Never ship a direct update descriptor for this channel.

## 3. Direct delivery

1. Obtain a publicly trusted code-signing certificate or a managed signing service. Keep private keys in approved hardware or a signing service. Use a dedicated direct identity distinct from the Store identity. The manifest Publisher must exactly match the certificate subject. Set $base to a dedicated HTTPS directory ending in a slash.

       ./release/package.ps1 -Sdk $sdk -Out $out -Channel Direct -Name $directName -Publisher $subject -DisplayPublisher $display -UpdateRoot $base

2. Verify both real packages with release/verify.py using their actual filenames and the pending feed path. For a certificate accessible via CurrentUser/My, set $thumbprint to its public thumbprint and $timestamp to the provider's HTTPS RFC 3161 URL.

       ./release/sign-direct.ps1 -Sdk $sdk -Out $out -Thumbprint $thumbprint -Timestamp $timestamp

   For a managed cloud signing service use the provider's authenticated signing tool, timestamp and verify the final package with SignTool verify /pa /all /v. Check that its publisher matches, then rename the pending descriptor to ebb.appinstaller. The signed MSIX protects the contents. Standalone executables are not separately signed by this workflow. Do not distribute an unpacked direct build.

3. Upload the versioned signed MSIX first. Download and verify its signature and SHA-256 from a clean machine. Upload ebb.appinstaller last. Serve .msix as application/msix and .appinstaller as application/appinstaller, with fresh metadata and HTTPS. Link users to the .appinstaller file so they register for updates. Opening a standalone MSIX does not configure this feed.
4. [Windows App Installer](https://learn.microsoft.com/en-us/windows/msix/app-installer/update-settings) handles background and launch checks, subject to device policy. Launch checks are configured four hours apart. The descriptor specifies no forced downgrade. Test delivery on a second Windows account before promoting the feed.

## 4. Release gates

- Compare the pinned revision with [Windows stable](https://chromiumdash.appspot.com/fetch_releases?channel=Stable&platform=Windows&num=1) on release day. Update every version reference and regenerate the patch, binaries and checksums together. Increase the first three MSIX version components as needed and keep the fourth at zero. Never reuse a published package version.
- Review Chromium credits, filter attribution, rights for artwork and music, codec availability and current publisher obligations. Publish completed privacy and security contacts. Review the custom WebUI, page integration and native message handling independently.
- On supported clean Windows installations, test normal and private browsing, JS-heavy sites, keyboard-only navigation, assistive technology, display scaling, window drag, video fullscreen, downloads, invalid certificate warnings, site permissions, the sandbox and each channel's update behavior. The included tests/sample.mp4 is a synthetic 3-second testsrc2 and sine sample encoded with FFmpeg (OpenH264, AAC, fragmented MP4). Run the media test against both direct and segmented playback. Confirm codec redistribution rights before public uploads. Test MP3 and WebM, YouTube and Jellyfin direct play and transcoding. Verify actual playback before claiming codec support.
- Exercise fresh install, N to N+1 update, interrupted download, rejected modified package, expired or wrong publisher, offline launch, app removal via Windows Settings, and remaining user data. Check that no update resets bookmarks or preferences. A package structure check cannot establish these results.
- Record evidence, operating system versions, build hashes, performance measurements and sign-off in the release record. Approve each channel separately. No scripts here publish, upload, install certificates or change default browser settings.
