# GENESIS phone app

The app is one file: `apps/genesis-live.html`. This folder holds its source.

It runs the Volume II engine itself (`engine.cpp`, unchanged) compiled to WebAssembly, and the full grammar of laws ported to JavaScript (`genome.js`), including numpy's random generator. The same seed gives the same law, the same start and the same path as in the paper.

| Panel | What it does |
|---|---|
| Equations | the running law written out; a meter shows the present strength of every term; a tap switches a term off |
| Controls | what is drawn, the twelve strengths of the paper, starts, signs of eigenvalues, matrix size, view |
| Evolve | mutants, crossings, a search for rare forms, history, saved laws, links |
| Run by itself | grows children of the present law, scores each by the paper's rule (novelty minus how much a law differs from itself between two starts), and melts into the best one; keeps a memory, a tally of what worked and a diary in the browser's storage; jumps to unexplored ground after three setbacks |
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
| Melting from one law into another against an independent integration, 24 pairs | largest difference 7.7e-6 |
| Melting at random speeds, 864 pairs | no failure, no bound broken, at most 0.515 of the bound reached |
| Running by itself: starts, decides, melts, remembers, jumps, stops, goes on after a reload; picture; layout | 39 of 39 |
| Fifty-five moves without a pause | no errors, memory of the page steady at 11 MB |
| Damaged links are refused, sound laws accepted | 16 of 16, 3,000 of 3,000 |

## Does its judgement help?

Forty moves per journey, eight children per move, two starts per child. Novelty is the distance to the ten nearest of the 8,705 studied laws; `test/mind_run.js` runs one journey, `volume-2/mind_score.py` scores them.

| Way of deciding, 12 journeys each | Mean novelty | Rarer than | Different forms (Vendi) |
|---|---|---|---|
| with memory, boredom and learning | 4.99 | 90% | 10.2 |
| the same without learning | 4.59 | 85% | 11.1 |
| always the best child, nothing else | 4.39 | 84% | 9.3 |
| a random living child | 3.03 | 50% | 7.4 |

Against random wandering the judgement won 12 of 12 journeys (gain in novelty 1.96, 95% interval 1.65 to 2.33).
The first form of learning, a tally of gains per kind of change, did not help: over 48 fresh journeys it gained 0.02 (interval -0.19 to 0.21) and won 26 of 48.

The second form starts from what 41,461 tested children showed and updates the chance that each kind of change gives the best child. It was tried with one change at a time and with one to three, on 48 fresh journeys each.

| 48 journeys each | Mean novelty | Rarer than | Different forms (Vendi) |
|---|---|---|---|
| no learning | 4.78 | 87.9% | 10.1 |
| learning, one change at a time | 4.88 | 87.9% | 9.9 |
| learning, one to three changes at once | 4.88 | 89.3% | 11.5 |

Learning gave no proven gain in novelty (0.10, interval -0.09 to 0.27, 31 of 48 for the last row). One to three changes at once gave more varied journeys (1.36 more forms, interval 0.51 to 2.21, 33 of 48). The app uses the last row. The gain in variety may come from the larger changes alone; that was not tested separately.

Browser checks used Chromium at phone sizes. The app was not run on an iPhone before release, so its speed there is unmeasured.
