# Windows frame

The launcher enables the native --ebb-edge layout for normal browser windows. Minimize, restore, maximize and F11 change the Windows state without permanently exposing Chromium's tab strip. A new tab provides its own controls. The ebb logo at the left of the start page header acts as a native drag target, including the standard Windows double-click to maximize or restore.

The Chromium patch builds the normal toolbar before enabling auto-hide. It uses the same content layout for regular and full-screen windows while keeping the operating system's placement and resize behavior separate. A web page can still enter its own full-screen mode for videos. Library views and website content live in separate Chromium processes.

The window hosts the floating bar and music panel in separate WebViews above the page. Its chrome://ebb controller uses the owning window to resolve tab IDs and interacts with Chromium's tab model, bookmark model and history service. The YouTube player filter runs only in the supported YouTube documents when blocking is enabled. Website media playback uses Chromium's media pipeline. Music uses Web Audio, local IndexedDB storage, a BroadcastChannel and one playback owner across the profile.

To rebuild from source use the version specified in BUILD.md. The launcher, start page and engine from this folder are a matched set.
