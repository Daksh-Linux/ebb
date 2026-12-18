# Report a security issue

Report a suspected security issue privately to [dakshhqapps@gmail.com](mailto:dakshhqapps@gmail.com). Use the subject “ebb security” and include the ebb version, operating system, what happened, its impact and minimal steps to reproduce it with test data. Keep details private until a fix is available.

Do not send passwords, session cookies, authentication headers, browsing histories, identity documents, private keys or unredacted profiles. If a report needs a sensitive attachment, first ask for a secure transfer method.

## Support status

Windows 1.0 RC1 is a test build without a live security update channel. It is unsuitable for sensitive browsing. Android releases follow a separate version and signing process. Check the version in Customize ebb → Home → About ebb on Windows.

## Maintainer response

Triage privately and track each report with an owner. Review Chromium stable releases daily and after upstream advisories. Pause distribution of affected builds as needed. Rebuild the patched browser and renderer together, test both update routes, release a higher version and confirm delivery. Publish mitigation guidance without exposing reporter details. Never ask anyone to bypass signature checks or install an older vulnerable build.
