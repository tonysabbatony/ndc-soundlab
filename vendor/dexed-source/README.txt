Browser preview uses the prebuilt dexed-preview.wasm from mosynthkey/volcafm2-tools,
with Dexed MSFA sources pinned at 2e182b3db85c09083ab13c8b9b00565ce7d9ff85.
Core source is in this directory, alongside the MIT C wrapper, tuning stub and headers.
The required Dexed.h is one directory above (GPL-3.0, see root COPYING.txt).
Upstream build instructions: build-upstream.sh; source layout differs in this bundle.
The upstream project, including the original layout, is available at:
https://github.com/mosynthkey/volcafm2-tools/tree/main/native/dexed-preview
https://github.com/asb2m10/dexed/tree/2e182b3db85c09083ab13c8b9b00565ce7d9ff85

NDC integration does not modify DSP equations. It wraps the generated loader for
classic-script/offline execution, embeds the same WASM binary as base64, and adds
patch/note/render calls in dexed-audio-v14.js. No external network load is needed.
Generated loader: ../dexed-preview.js, binary: ../dexed-preview.wasm.
The plugin/JUCE host is not included in the runtime.
