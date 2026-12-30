# GENESIS phone app

The app is one file: `apps/genesis-live.html`. This folder holds its source.

It runs the Volume II engine itself (`engine.cpp`, unchanged) compiled to WebAssembly, and the full grammar of laws ported to JavaScript (`genome.js`), including numpy's random generator. The same seed gives the same law, the same start and the same path as in the paper.

| Panel | What it does |
|---|---|
| Equations | the running law written out; a meter shows the present strength of every term; a tap switches a term off |
| Controls | what is drawn, the twelve strengths of the paper, starts, signs of eigenvalues, matrix size, view |
| Evolve | mutants, crossings, a search for rare forms, history, saved laws, links |
| Map | the 8,705 living laws of the 10,000-law study, placed by likeness of form (t-SNE of the 37 form features) |
| Measure | size against the proven bound, Lyapunov exponent, rarity, eigenvalues, energy by scale, couplings |

Build: `bash build.sh` (needs clang with the wasm32 target), then `python3 build.py`. `embed.py`, `surf.js` and `mkdata.py` make `data.json` from the raw results. Paths inside the scripts point to the machine they were written on.

## Checks

| Check | Result |
|---|---|
| Path of the phone engine against the paper's engine, 200 laws, 5 time units | 200 of 200 identical in every stored digit |
| Laws, four-step mutants and crossings against Python, 7,000 genomes | 6,999 identical; in one, a single coefficient differs in its fourth digit |
| Printed terms add up to the law's whole motion, 300 laws | largest relative gap 1.3e-14 |
| Switching a term off removes exactly that term | 1,122 of 1,122 |
| Surface polynomial against the determinant | error below 1e-13 (double), 2e-7 (single) |
| Three spin matrices give a round sphere of radius (N-1)/2 | N = 2 to 5 |
| Every control reaches the engine and changes what it names | 66 of 66 |
| Layout at seven screen sizes, scrolling that starts on a control, turning, zooming | 14 of 14 |
| Damaged links are refused, sound laws accepted | 16 of 16, 3,000 of 3,000 |

Browser checks used Chromium at phone sizes. The app was not run on an iPhone before release, so its speed there is unmeasured.
