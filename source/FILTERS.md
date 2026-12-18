# Ad and tracking filters in ebb 1.0.0

The bundled rule data is adapted from [EasyList and EasyPrivacy by The EasyList authors](https://easylist.to/). The adapted tables and selectors in chrome/common/ebb_filter_data.inc and chrome/renderer/ebb_slot_style.inc are distributed under [Creative Commons Attribution-ShareAlike 3.0 Unported](https://creativecommons.org/licenses/by-sa/3.0/). See the [original licensing terms](https://easylist.to/pages/licence.html).

| Source | Version | Commit |
| --- | --- | --- |
| [EasyList](https://easylist.to/easylist/easylist.txt) | 202612150826 | d76279b200ed9c9e1f56ca71d286547965ccb8cd |
| [EasyPrivacy](https://easylist.to/easylist/easyprivacy.txt) | 202612150818 | 157dbf16a7a8694b0543b63813666e4680af7524 |

## Changes and limits

- Selected whole hostname rules with either no option or just third-party. Restricted these to third-party requests. Omitted hosts for recognized exceptions and common shared services. Converted 96,325 unique hosts to sorted 64-bit reverse FNV-1a hashes. Suffix matches start at DNS label boundaries.
- Added 154 plain ad paths from EasyList for exact path or directory checks. Kept 508 generic selectors for ad containers and discarded recognized selector exceptions. Web pages receive no code downloaded from the lists.
- This is a subset of the lists. Unsupported syntax and most conditional rules are omitted. The matcher does not implement the complete exception language. Some sites may still show ads or need an exception.
- Separate built-in rules cover specific ad services, player responses and YouTube interface elements. The Future auction loader rule follows EasyList and exempts gamesradar.com and tomsguide.com at the publisher level. No separate extension is needed. Creator sponsorships inside a recording and ads joined directly to a media stream may still play.

## Updating the snapshot

After applying ebb.patch, place the two reviewed source files in an empty working folder as easylist.txt and easyprivacy.txt. The packaged filters.py pins the input SHA-256 hashes. Run Python 3.11 or later on filters.py from that folder. Copy ebb_filter_data.inc to chrome/common/ and ebb_slot_style.inc to chrome/renderer/ in the patched Chromium source. Both generated files are included in the patch for an offline build.

To update, review the new inputs and exceptions, update the hashes and attribution, then regenerate and inspect both tables. Rebuild both engine DLLs, refresh the source patch and test blocking, playback, exceptions and regular navigation before distributing a release. This build does not refresh lists automatically.
