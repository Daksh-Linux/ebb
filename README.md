# ebb

A Chromium-based browser for Windows that gives the page the whole window. Move to the top to reveal the address bar and tabs, or press **Ctrl+L**. Use **Ctrl+M** for the music sidebar.

[Explore ebb](https://dakshhq.com/ebb.html) · [Build instructions](source/BUILD.md) · [Privacy](PRIVACY.md) · [Security](SECURITY.md)

![ebb in daylight mode with the tab bar above a coastal wallpaper](docs/daylight.webp)

## 1.0.0-rc.1.2 · Windows x64

This source revision includes offline typing, provider-specific consent and a fix for tabs bunching up on the start page. Under **Customize ebb → Tabs**, choose **Fill row** to spread tabs across the bar or **Left** for a shorter group. The Windows launcher retains the RC1 version and profile for compatibility.

This is a **source-only prerelease** for developers. It includes the browser interface, launcher, tests and patch for Chromium 160.0.8195.45. Fetch Chromium separately using the pinned revision in the [build guide](source/BUILD.md). There is no public installer, APK or working browser update feed in this release. Use a maintained browser for sensitive activity.

## Build and test

1. Read [BUILD.md](source/BUILD.md) for the Windows SDK, compiler and Chromium prerequisites. The desktop launcher and patched engine belong together.
2. Apply the patch and build Chromium. Build the launcher with `./source/build.ps1` and stage the runtime using the instructions in the build guide.
3. Run `./tests/check.ps1 -Build .` from the checkout with Node.js 24. The suite uses isolated test profiles, a loopback server and one opt-in live search test. The [packaging guide](release/README.md) covers separate preview identities and runtime integrity checks.

## License

The original ebb code is available under [Apache 2.0](LICENSE). Chromium and third-party files retain their own terms. See [NOTICE](NOTICE), [filters](source/FILTERS.md) and [media](MEDIA.md). The code license excludes branding, music and artwork.

## Using a local build

For portable testing, extract the whole folder to a location you own. Run **ebb.exe** to open a maximized window with the Windows taskbar visible. Drag across the top edge, the exposed top of a page, the wave logo or empty toolbar space to move the window. Pull down from the address field or a tab to move the window. Drag sideways to select text or reorder tabs. Double-click the wave logo to maximize or restore. Hold Shift when dragging to select text in a page header. Use the buttons at the upper right to minimize, restore or close the window. The same minimal layout applies at every size.

You can launch with `ebb.exe --fullscreen` or `ebb.exe --windowed`. The start page, popup and music player are built into Chromium. You do not need to install an extension.

## Browsing

Sites fill the window. A two-pixel progress line follows the active page during loading and disappears when it finishes. The floating controls tuck away when the pointer leaves. Use Ctrl+L to show the current address or Alt+Left and Alt+Right to move through the site.

On the home page, the address bar stays above your tabs. You can type in the center search box or press Ctrl+L to edit the top address field. If you hid the center search field, typing brings it back until you leave it. The star in the home toolbar opens bookmarks. The star on a website saves or removes that page.

Type a few letters to see matches from open tabs, bookmarks, recent history and popular sites. For example, typing **you** shows **YouTube** as a website and **YouMate** as a search. Click a match or use the arrow keys and Enter. Enter alone uses what you typed. Escape closes the list.

Open **Customize ebb → Home → Search** to choose which local sources appear. Open tabs, bookmarks, browsing history and built-in popular sites each have their own switch. **Zero-network typing** is on by default and prevents both live suggestions and predictive connections from the suggestion list.

To use **Live search suggestions**, turn off zero-network typing, enable live suggestions and confirm the provider. Partial search text can then reach that provider before you press Enter, without account cookies. Changing engines requires fresh consent. Local matches still work when the provider is unavailable. Chromium’s search suggestion policy is respected.

| Key | Action |
| --- | --- |
| F11 | Enter or exit full screen |
| Ctrl L | Open the floating bar and select the current address |
| Ctrl Shift A | Focus the active tab in the header or floating row |
| Escape | Dismiss the active panel or bar |
| Ctrl T | New ebb tab with search and an address field |
| Ctrl Tab / Ctrl Shift Tab | Next or previous tab |
| Ctrl W / Ctrl Shift T | Close or reopen a tab |
| Alt Left / Alt Right | Back or forward |
| Ctrl M | Show or hide the music sidebar |
| Ctrl Shift Space | Play or pause ebb music |
| Ctrl D | Toggle a bookmark for the current page |
| Ctrl Shift O / Ctrl H | Show recent bookmarks or history |
| Ctrl F | Find on the current page |

The floating tab row shows all the tabs in this window. Click a tab to switch, drag to reorder, and use the speaker icon to mute audio. Close with the cross or a middle click. When the row fills up, scroll with the wheel, trackpad or arrows. The row hides together with the floating controls. With a tab title focused, use Left and Right to switch tabs or Shift with Left and Right to move a tab.

On the start page and on websites, use the plus at the right end of the tab row to open a new tab. The browser menu includes bookmarks and history. Press Ctrl+Shift+A to focus the active tab. Ctrl+L uses the existing homepage toolbar or opens the floating address bar on a website.

On a website, pause the pointer at the top edge of the window. The bar floats over the page. Move away to hide it, or press Escape when editing. To see Chromium’s full site permissions and extension buttons, click the icon next to the address or choose **Chromium controls** from the three-dot menu.

## Customize ebb

Open the sliders on a new tab or choose **Customize ebb** from the three-dot menu. From a website, this opens a new tab and keeps the current page. Changes apply immediately and are saved in this ebb profile.

- **Style** selects a dark, light or system theme, an accent color, corner shape and wallpaper. Choose a built-in background or a local image, then adjust brightness and blur. Follow theme uses Daylight in light mode and Sunset in dark mode. You can also choose either wallpaper independently. A single tab fills the row. Width and alignment settings apply when more tabs are open.
- **Home** changes the clock, date, time format, search field and layout. The search engine applies to the start page, floating address bar and music sidebar. Ctrl+L still works when the home search field is hidden.
- **Tabs** changes tab width, alignment on the start page, placement above or below the address field, site icons and close buttons. Choose whether the forward, bookmark and music buttons appear. Narrow windows adapt to the available space.
- **Music** shows or hides the mini player and its animation. Select a spectrum or waveform and choose a color palette. Clicking the player visualizer also switches the saved style.
- **Speed** controls the performance mode, predictive connections and ad blocking.

Choose **Done** to close the panel. **Reset defaults** asks for confirmation and restores customization and speed defaults. Allowed sites, your wallpaper, music, history, bookmarks and site data stay in place. Use **Browser settings** for Chromium settings such as privacy and permissions.

## Music

Press Play for one of three included instrumental tracks. Click the track name for the larger player. Click the visualizer to switch between frequency bars and a waveform. Open the side panel from the menu or press Ctrl M. Use the search icon in the sidebar to open a search or an address in a new tab.

Add local music stores a copy in the profile. Removing a track removes that copy and leaves the original file alone. Playback can continue with the panel closed. No music starts automatically. The visualizer follows the player, so audio from other websites is separate.

## Performance

Open **⋯ → Performance** or **Customize ebb → Speed**. Changes take effect for new requests in the current profile. The modes give visible tabs priority by reducing competition from scripts, images, fonts and stylesheets in hidden tabs. Music and live calls retain their normal priorities.

| Mode | Behavior |
| --- | --- |
| Balanced (default) | Uses maximum Memory Saver. Pressing a bookmark or history entry can start connecting before navigation. |
| Performance | Uses medium Memory Saver to keep recent tabs ready. Pausing over a bookmark or history entry can contact its HTTPS site before you click. |
| Eco | Uses maximum Memory Saver, requests Energy Saver, skips ebb connection predictions, stops decorative stars and slows visualizer redraws. |

**Predict connections** controls ebb's early connections. These are subject to Chromium's preloading settings. No partial addresses or search text are sent by this feature. Chromium can prioritize frequently reused cached resources and warm eligible cached files. Sites still control cache freshness.

**Block ads and trackers** starts on. It checks requests locally, hides common ad containers and filters YouTube player ad data. If a YouTube ad still appears and the player offers a visible Skip button, ebb tries to use it. Ads embedded in the stream and new formats may remain. The bundled [EasyList and EasyPrivacy subset](source/FILTERS.md) is updated with browser builds.

To allow ads on a site, use **⋯ → Allow ads and trackers here**, then reload. The exception applies to that hostname. Reverse it from the same menu or remove it from **Allowed sites** in Speed. Reload after changing the setting to refresh existing pages.

Open **Chromium performance settings** for advanced options. Explicit settings and policies override mode defaults. Memory Saver can free memory from eligible inactive tabs, which reload when selected.

The player starts on first use. Pausing stops audio analysis, and closing the visualizer lets music continue without continuous drawing. Home stars twinkle briefly on entry or interaction, then settle. You can turn off motion in Customize ebb.

## Jellyfin and video playback

This build enables H.264 video and AAC audio in Chromium. Jellyfin can play compatible MP4s directly. It can also change the container for some other files without re-encoding the video. For the best chance of keeping the original stream, select Auto or the original quality when the connection supports it.

During playback, open Jellyfin’s player menu and choose **Playback Info**. Direct playing and remuxing keep the original video. When transcoding is necessary, check the reason and speed. Sustained speeds under 1× can drain the buffer. Some subtitle types, codec profiles and quality limits still require conversion.

## Private windows and video

Use Ctrl+Shift+N or choose New private window in either ebb menu. The crescent in the address field identifies a private window. The launcher also accepts --incognito. Private tabs use Chromium’s incognito profile and share temporary storage until the last private window closes. Bookmarks and downloaded files persist. Live suggestions, history suggestions, tab restore and ebb’s predictive connections are disabled there.

On YouTube, F, double-click and the player fullscreen button expand the standard watch player toward the window as Chromium enters fullscreen. The animation moves the picture, controls and captions together. The video stays at full brightness. Reduced motion in Windows or Eco mode skips this effect. Reload the video page after switching modes.

With zero-network typing off and predictive connections enabled, Balanced mode can begin connecting when you press an HTTPS suggestion. Performance mode also uses a short hover or keyboard selection.

## Profiles and extensions

On the YouTube homepage, ebb can show up to three current thumbnail previews in the loading placeholders before the cards become clickable. Eco mode skips previews. On desktop YouTube video grids, ebb lets YouTube start fetching the next batch up to 1.25 screens early. This can use extra data when you stop near the end of a batch. Eco mode skips this adjustment after a page reload.

This is the native Windows build of ebb 1.0.0, based on Chromium 160.0.8195.45. It uses an isolated preview profile in %LOCALAPPDATA%\DakshHQ\ebb\Candidate1. Your default browser and your Chrome, Edge, Vela and standalone preview profiles remain unchanged.

The built-in interface stores its own preferences and imported tracks under chrome://ebb. Settings and tracks from the older extension are separate. Chromium bookmarks and history stay in the same browser profile. Optional extensions can be managed at chrome://extensions. Chrome Web Store installation, Google account features, DRM, HEVC support and individual extension compatibility can vary.

## Media compatibility

This test build enables H.264 and AAC for ordinary MP4 playback and Media Source Extensions. This does not include Widevine or guarantee HEVC, surround audio or protected streaming. Jellyfin may transcode unsupported formats. Confirm distribution rights before sharing binaries.

## Build status and licenses

This is a candidate for testing. The portable build has no browser updater. Store and direct App Installer distribution require publisher setup. See release/README.md, PRIVACY.md, SECURITY.md and NOTICE. Use it for testing and keep a maintained browser for sensitive activity. Close all ebb windows before replacing files. Browser data lives outside this folder.

See engine/LICENSE and chrome://credits for Chromium and third-party notices. See source/BUILD.md for build details. The app directory contains the editable interface. The original music generation code and wallpaper prompt are included in source.



