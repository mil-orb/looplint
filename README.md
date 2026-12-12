# Looplint

[![Build and browser tests](https://github.com/mil-orb/looplint/actions/workflows/check.yml/badge.svg?branch=main&event=push)](https://github.com/mil-orb/looplint/actions/workflows/check.yml)
[![Latest release](https://img.shields.io/github/v/release/mil-orb/looplint?color=7b5dcc)](https://github.com/mil-orb/looplint/releases/latest)
[![MIT license](https://img.shields.io/badge/license-MIT-495057)](LICENSE)
[![Security policy](https://img.shields.io/badge/security-report_privately-33675e)](SECURITY.md)

Find the extra beat where a GIF starts over. Looplint compares the rendered frames on both sides of the loop and measures how long the image stays still.

**[Open Looplint in your browser](https://mil-orb.github.io/looplint/)** · [Offline version](https://github.com/mil-orb/looplint/releases/latest/download/looplint.html) · [Release notes](https://github.com/mil-orb/looplint/releases)

The sample opens immediately in desktop Chrome or Edge. Analysis runs locally, even on the hosted page. Your GIF stays in your browser.

[![Open Looplint. A pixel-art comet pauses for 160 ms across frames 13 and 1.](docs/example.png)](https://mil-orb.github.io/looplint/)

## Try the orbit

Press **Play**. The comet slows down at the top right. Every frame in the timeline lasts 80 ms, so why does one position take twice as long?

Select **#13**, then **#1**. The counter changes and the comet stays put. The last pose repeats at the start of the next pass. Together those two frames hold for **160 ms**.

If you wanted a steady orbit, export frames 1 through 12 and check the new file. If you wanted the pause, leave it in. Looplint never changes your GIF.

## Check your own export

Drop a GIF onto the window or choose **Open GIF**. The highlighted bars mark the frames that make up the hold. Select the timeline and use the arrow keys to step through it. **Save JSON report** exports the timings and one-based frame numbers without the filename or image data.

| Result | What the number means |
| --- | --- |
| Matching endpoints | The full uninterrupted hold across the end and start |
| Distinct endpoints | The duration of the opening pose alone |
| Still image | The duration of one pass, with every frame counted once |

### Reading the report

The sample produces these fields in playback order.

```json
{
  "kind": "Matching endpoints",
  "holdMs": 160,
  "frameNumbers": [13, 1]
}
```

The complete report also includes `width`, `height`, each frame's `delaysMs` entry and a `loopMarker` flag. The flag says whether Looplint recognized a repeat extension. It makes no claim about how many times a viewer will play it.

## What counts as a match?

A GIF can update a tiny patch while the rest of the picture stays put. Comparing compressed bytes would miss that. Looplint asks the browser's [ImageDecoder](https://developer.mozilla.org/en-US/docs/Web/API/ImageDecoder) for composited frames. It compares each canvas pixel with the first frame at full size, then walks in from both ends until the pose changes. A single changed pixel breaks the match. Similar colors and near-duplicates can still look identical to a person.

The [GIF reader](src/gif.mjs) reads the original delay fields separately. The preview repeats even if the file has no recognized loop marker and uses a 20 ms minimum delay. A missing delay counts as zero in the report. Actual playback depends on the viewer. Distinct endpoints can still look choppy.

## Limits and troubleshooting

- Use a current desktop Chrome or Edge with GIF support in ImageDecoder. If the file opens as text, check that its name ends in `.html`.
- Up to 12 MiB, 500 frames, 2,097,152 pixels per canvas and 30 million canvas pixels across the file. Reduce the dimensions or trim a cycle if you hit a limit.
- The preview scales down large frames to save memory. Plain text GIF extensions and frames outside the canvas are unsupported.
- GitHub Pages serves the initial page. After loading, the app analyzes files without network requests and keeps the analysis in memory. Closing the page leaves any reports you chose to download on disk.

### Working offline

Save [looplint.html](https://github.com/mil-orb/looplint/releases/latest/download/looplint.html) to your computer, then open it in Chrome or Edge. The sample is included. You can [verify the file](#verify-a-download) before opening it. If your browser lacks ImageDecoder, use a supported desktop browser.

## Build from source

Node.js 24.13.0 was used for the release. The build uses Node's standard library.

```sh
node build.mjs
```

Open `dist/looplint.html`. To run the browser tests, install desktop Chrome on Linux or macOS, or Edge on Windows.

```sh
npm ci --ignore-scripts
npm test
npm run test:browser
```

The unit suite checks file boundaries and every pattern of matching frames in loops of two through ten frames. Browser tests cover partial frame updates, keyboard controls, invalid input and JSON downloads. After deployment, `npm run test:live` checks the hosted page against the local build and repeats the browser tests there. Run it from the deployed commit.

## Verify a download

In the download directory, use the [GitHub CLI](https://cli.github.com/) with a signed-in account.

```sh
gh attestation verify looplint.html -R mil-orb/looplint --signer-workflow mil-orb/looplint/.github/workflows/check.yml
```

## Help and contributions

[Report a timing issue](https://github.com/mil-orb/looplint/issues/new) with the browser version, expected frame sequence and a small example you can share. [Contributing](CONTRIBUTING.md) explains how to add a regression test. Please send security concerns through [private reporting](SECURITY.md).

Looplint is available under the [MIT license](LICENSE).
