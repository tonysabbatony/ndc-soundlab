# NDC SoundLab v16.4

Browser FM synthesis laboratory, published as a static application on GitHub Pages.

**Open the application:** https://tonysabbatony.github.io/ndc-soundlab/

The current release is **v17.0**, with 40 sound directions and a new aggregate-based FM randomizer. It retains the v15.6 interface, six-operator editing, 32 algorithms, historical generator engines, Dexed/WASM playback, MIDI controls, SysEx import/export, and Library Path, Import and Backup controls. Release notes below describe the earlier versions in chronological order.

## Personal presets

No personal preset exports, browser storage, backups, or selected library folders are part of this repository. Bundled generator reference templates are application assets. Imported and generated personal presets stay in the browser's localStorage and, when explicitly connected, the user's chosen Library Path folder. There is no preset upload endpoint or cloud library synchronization.

Browser storage belongs to an origin. Presets saved in an older local copy will not automatically appear on the GitHub Pages origin. Keep the old copy, use **Backup** there, then **Import** the backup into this HTTPS application. Import merges presets without clearing the current library.

Use Chrome or Edge for **Library Path**. Select the folder and grant access when the browser asks. Reselect it after reopening the application. New saves also write separate JSON and SYX files into the selected folder. Browsers without folder access can use Import and Backup. Do not select this repository directory as your personal library folder.

## Hosting and development

No build step, CDN, or server application is required. GitHub Pages serves the root of `main`; `.nojekyll` keeps the files unchanged. All scripts, styles, template data, and WASM are local relative assets, so the project works under `/ndc-soundlab/`.

For local development, serve this directory over localhost. HTTPS or localhost is required for browser features such as folder access and Web MIDI. MIDI and audio input require compatible hardware and browser permissions. Audio playback starts after a user gesture.

## Licenses

See [COPYING.txt](COPYING.txt), [THIRD-PARTY-NOTICES.txt](THIRD-PARTY-NOTICES.txt), and the license files under `vendor/`. Corresponding Dexed core and wrapper sources are included under `vendor/dexed-source/`.

## v16.1 workspace update

Drag the divider between the analysis columns or rows to resize the four graph panels. Each panel scrolls independently so controls remain reachable. Split proportions persist locally; double-click a divider or press Enter while it is focused to reset it to equal proportions. Arrow keys move a focused divider; Home/End select its limits. On smaller screens the page scrolls normally. The inactive duplicate info button beside Live has been removed. Synthesis engines and personal preset storage are unchanged.

## v16.2 Character and compact directions

The direction menu now contains 19 choices: Electric Piano, Organ, Pluck, Bell, Pad, Percussion, seven FM Worlds and six FM Hybrid directions. Bass and less convincing instrument simulations are hidden from the menu; internal reference templates remain available to the generators. Personal library presets are unaffected.

R randomizes within the selected direction even while its dropdown has focus. Text fields retain normal text input. Character now edits the current patch deterministically: brightness, attack, decay, release, harmonicity, detune and motion. The displayed zero is the original patch; Reset Character restores that baseline. Manual patch edits or loading another patch establish a new baseline. Character positions persist across Randomize; changing direction resets them. Locks preserve the current locked values. Brightness and harmonicity require active modulators. Variation is separate and affects the next generation only. These FM controls change voice parameters, not post-processing effects.

## v16.3 three sound families

The active menu is now Electric Piano, Drone and Dream Pad. Electric Piano retains the reference-template engine. Drone and Dream Pad have separate six-operator FM foundations: slow sustained layers for Drone, a softer attack and decaying body for Dream Pad. Their browser auditions allow a longer note hold.

Character combines the wider v16.0 palette with stable edits of the current foundation: Brightness, Texture, Warmth, Metal, Complexity, Hit, Attack, Duration, Release, Detune, Motion and Evolution. The midpoint 50 reproduces the foundation. The controls change FM depth, modulator ratios, feedback, operator envelopes, layer balance, detune and LFO. They do not reroll the seed while moving a slider. R makes a new foundation in the same family and retains Character settings; changing family resets them. Variation remains separate. Locks, Library Path, personal library storage and resizable analysis panels are retained. Historical templates remain internal assets for future development.

## v16.4 envelope editing and generation spread

EG and Pitch EG now expose four numbered draggable stage points. Horizontal motion edits the stage Rate; vertical motion edits Level. Arrow keys provide fine steps, with Shift for steps of ten. All four stages remain visible in a schematic time layout, regardless of audition note hold. L4 is both the initial and final level in the DX7 envelope. The time axis is a schematic editing aid, not calibrated DX7 seconds. Original Rate/Level controls are preserved under Precise Parameters, with robust pointer-drag handling for their dials.

Generation Spread is now a percentage from 0 to 100. At 0, repeated R produces the same voice foundation (with a new patch name). Low settings constrain both topology/template selection and parameter jitter. High settings broaden FM algorithms, modulator frequency ratios, envelope shapes, layer balance, feedback and LFO within the selected family. Electric Piano also varies its reference-template selection and strike coloration. Character settings and family selection are preserved on R.

## v17.0 library-informed generation

The active direction menu has 40 choices, organized into Cinematic, Pads, Orchestral, Keys, Acoustic FM, Synth, Percussive, Textures and Nature. Dream Pads is the initial direction. Cinematic Strings, Noir Strings, Cinematic Brass, Deep Drones, Metallic Drones, Ambient Textures and Sci-Fi are directly accessible. Bass directions remain excluded.

A local parameter analysis examined 3,971 candidate bank files, extracting 114,238 valid voice occurrences and 27,905 distinct parameter sets after removing names from the duplicate comparison. Seventeen files contained no usable complete DX7 voices. Invalid or unsupported records were excluded. This was a structural analysis, not a listening review of every preset. Family labels use name/folder evidence and parameter features; cinematic families are deliberately derived subsets. Families overlap, so their counts must not be added together. They are 40 practical musical directions, not a claim that the archive has exactly 40 objectively separate clusters.

Only coarse distributions are included in `ndc-archive-stats-v170.js`: family counts, algorithm/ratio histograms and rounded 10th/50th/90th percentiles for carrier/modulator envelopes, levels, detune and global movement. Each family has up to four statistical profiles with at least 24 distinct source voices per profile. No new source patch vectors, source names, archive paths or archive files are published. Historical reference assets from earlier releases remain unchanged.

The new generator synthesizes independent parameter combinations from those distributions. It samples different profiles and FM topologies, preserves a pitched root carrier, applies family-specific envelope constraints and controls stacked modulation depth. Spread narrows or broadens both discrete choices and continuous parameters: 0% repeats a foundation, low values produce relatives, 100% explores widely within the chosen direction. Results are new procedural voices, not recalled library presets. Character edits remain deterministic and persist across R. Existing locks, four-point envelope editing, resizable panels and personal library behavior are retained. The initial patch is generated without automatically playing sound or saving it to the personal library.

Validation covered 7,200 generated voices across all 40 directions and five spread settings, deterministic seeds, all parameter locks, increasing parameter diversity, and no exact matches to the analyzed source parameter sets. Another 104 renders through the shipped Dexed/WASM engine checked audible finite signals for every direction and audible Character changes for the primary families. These checks do not replace musical listening and refinement of individual directions.
