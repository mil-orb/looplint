# Security

Report a vulnerability through [private reporting](https://github.com/mil-orb/looplint/security/advisories/new). Include the release, browser version and a minimal synthetic example. Please keep sensitive files and crash reports out of public issues. Security fixes target the latest release.

Looplint reads untrusted GIF bytes. It checks dimensions and frame budgets before asking the browser to decode images. A file inside those limits can still use substantial memory. Use an up-to-date browser. The page restricts network access through a content security policy. Report downloads are optional and contain frame timings and dimensions.
