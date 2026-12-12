# Security

Report a vulnerability through [private reporting](https://github.com/mil-orb/looplint/security/advisories/new). Include the release, browser version and a minimal synthetic example. Please keep sensitive files and crash reports out of public issues. Security fixes target the latest release.

Looplint reads untrusted GIF bytes. It checks dimensions and frame budgets before asking the browser to decode images. A file inside those limits can still use substantial memory. Use an up-to-date browser. The page restricts network access through a content security policy. Report downloads are optional and contain frame timings and dimensions.

## Boundaries

GitHub Pages receives the initial page request. No file upload service exists. For sensitive work, verify the offline release and open it without a network connection. The app uses the browser's decoder and runs on the page's main thread. Memory limits reduce exposure to large files but cannot prevent all browser hangs or defects in native codecs.

## Review before a release

Run the parser and browser suites against the packaged page. Reject truncated blocks, excessive frame counts and out-of-bounds patches. Check that filenames render as plain text, report downloads omit private details and analysis sends no external requests. Compare the public page byte for byte with the build. Review changes to the content security policy and every new dependency.

Pull request checks have read-only repository access. The main branch build passes its digest to a separate provenance job. The deployment job uses Pages and identity permissions and never checks out the source. A separate browser job tests the public URL after deployment. A failed live check requires a fix or restoration of the last verified build.
