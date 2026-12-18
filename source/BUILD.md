# Building ebb

The Windows entry point is source/ebb.cs. Run source/build.ps1 from Windows PowerShell with .NET Framework 4.8 available. It rebuilds the x64 launcher using the included icon and application manifest. It grants the Windows app container groups read and execute access to the engine folder when missing, so Chromium's sandboxed processes can load their binaries. It only initializes the footer setting on profile creation.

The browser hosts its built-in interface at chrome://ebb/. The Chromium patch includes the complete UI sources as a generated include and the WebUI controller that connects to the browser window. To change a page, edit the HTML, CSS or JavaScript in app/, run source/pages.ps1 -ChromiumSrc PATH_TO_SRC after applying the patch, then rebuild chrome. Runtime media is read from app/ beside the launcher. No extension is required.

The launcher uses Chromium’s default feature configuration. Keep feature overrides out of release launchers. The generator combines each page’s trusted styles and scripts in document order before compilation.

## Native Windows build

The media build sets proprietary_codecs = true and ffmpeg_branding = "Chrome" for H.264 and AAC. Keep both settings together and rebuild chrome. These flags do not supply DRM components. Review codec and FFmpeg distribution rights before release. Changing either setting requires rerunning the playback suite.

Network rules in chrome/common/ebb_network.h and page rules in chrome/renderer/ebb_filter_page.h use two compiled data files. See [FILTERS.md](FILTERS.md) for sources, license and regeneration. Review them for each release. The profile preference ebb.performance is delivered through renderer_configuration.mojom. Frame visibility and the top origin are copied at document commit and updated on visibility changes so background requests can use the correct policy without per-request browser IPC. Build and ship both chrome.dll and chrome_renderer.dll together.

The source patch is relative to the [Chromium source](https://chromium.googlesource.com/chromium/src/+/c939902b6dafdbe4085a31c5703569f2efd56588), tag 160.0.8195.45. Keep git line endings unchanged. The upstream [Windows build instructions](https://chromium.googlesource.com/chromium/src/+/main/docs/windows_build_instructions.md) and [cross-compilation notes](https://chromium.googlesource.com/chromium/src/+/main/docs/win_cross.md) describe the toolchain prerequisites. The proprietary Windows SDK and Visual C++ build tools are separate dependencies.

1. Use a depot_tools checkout with the pinned Chromium source and its dependencies on Windows. This build uses Visual Studio 2026 toolset 14.53.36930 and Windows SDK 10.0.28000.2270. Include both desktop and Store CRT libraries.
2. In src, apply source/ebb.patch with git apply --binary, then run gclient runhooks.
3. Copy source/args.gn to out/ebb/args.gn. Run gn gen out/ebb and autoninja -C out/ebb -j 12 chrome on the 64 GB build machine. Limit parallelism on laptops with less RAM.
4. Set CHROMIUM_SRC to the absolute path of the src checkout. From src, save the UTF-8 output of gn desc out/ebb //chrome:chrome runtime_deps as runtime_deps.txt. In the same directory, run Python 3.11 or later with source/pack.py stage and then source/pack.py zip, using the full paths to that script. Stage updates the engine in the launcher folder, so close ebb first. The ZIP is written to the current directory.

The native profile lives in %LOCALAPPDATA%\DakshHQ\ebb\Candidate1. Keep the engine folder with the executable and app folder. See [Windows.md](Windows.md) for frame behavior.
