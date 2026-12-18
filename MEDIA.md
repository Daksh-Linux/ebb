# Media and third-party software

The Windows build uses Chromium 160.0.8195.45 with proprietary_codecs enabled and ffmpeg_branding set to Chrome. This configuration supports H.264 and AAC media playback. It does not include Widevine. Protected streaming services, HEVC, HDR and multichannel audio are outside the compatibility claims of this candidate.

Chromium includes modified FFmpeg. Its notices and license text are in FFMPEG-NOTICES.txt and LGPL-2.1.txt. The [FFmpeg source revision](https://chromium.googlesource.com/chromium/third_party/ffmpeg/+/69fcec9338cdd9f1c48ee80851c2edbb337328b7) is available upstream. This source release contains no compiled Chromium or FFmpeg binaries. See source/BUILD.md and source/args.gn for rebuilding the Chromium integration. Additional notices are in chrome://credits.

The source archive and notices do not establish patent or redistribution clearance. Before public distribution, have the shipping configuration and applicable obligations reviewed, including source and relinking requirements, codec licensing in target jurisdictions, bundled assets and Windows runtime files. Keep the corresponding source available alongside distributed builds.
