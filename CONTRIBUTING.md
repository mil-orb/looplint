# Contributing

For a timing mismatch, include your browser version, the expected delays and the smallest synthetic GIF that reproduces the result. Keep private exports out of issues. Report security concerns [privately](SECURITY.md).

Run the [build and tests](README.md#build-from-source). Parser changes need a byte-level fixture in test/unit.mjs. For a rendering change, cover the visible result in test/browser.mjs and try the sample with the keyboard. Keep the delivered HTML self-contained. Never edit dist directly.
