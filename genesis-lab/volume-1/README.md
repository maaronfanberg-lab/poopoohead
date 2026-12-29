# GENESIS, Volume I: code, raw results, seeds

`genesis.pdf` is the paper. Everything below regenerates its numbers.

## Build
    g++ -O3 -march=native -ffast-math -fno-finite-math-only -std=c++17 -shared -fPIC -o engine.so engine.cpp
    g++ -O3 -march=native -ffast-math -fno-finite-math-only -std=c++17 -shared -fPIC -o geomlib.so descr.cpp
Needs Python 3 with numpy, scipy, numba, networkx, sympy, matplotlib, Pillow; Node for the OMEF runs.

## Files
| File | Content |
|---|---|
| engine.cpp | reference engine: master equation, operators, Runge-Kutta, Lyapunov exponents |
| genome.py | typed grammar, sampling prior, mutation, crossover, symmetry typing, bounds |
| descr.cpp, descr.py | 46 geometry features |
| membrane.py, proj.py | emergent surfaces, alternative projections |
| omef_src/, omef_run.js | the original OMEF attractor core, unmodified, and its runner |
| refs.py | the other four reference families |
| experiments.py, sig.py, queue1.sh, queue2.sh | all experiments, with the exact commands used |
| verify.py, verify2.py, t1.py, t3.py, t4.py | identity and known-answer checks |
| fingerprint.py, analyze.py, plots.py, figs.py, memfig.py, worked.py, texlaw.py | statistics, tables, figures, typesetting of laws |
| pilot*.py, pilot*.npz | exploratory runs that shaped the sampling prior |
| results/ | raw results |
| tex/ | paper source |

## Reproduce
    python3 verify.py; python3 verify2.py; python3 fingerprint.py
    python3 experiments.py main n=10000
    bash queue1.sh; bash queue2.sh
    python3 memfig.py; python3 figs.py fps; python3 figs.py first; python3 worked.py
    python3 analyze.py; python3 plots.py          # then run LaTeX on tex/genesis.tex

A law is its integer seed: `new_genome(1000001, SpecH)`. After mutation it is its JSON (`json_out`).
The pilot scripts record history. The prior changed after them (see the paper, "Pilot record"), so they do not reproduce bit for bit.

## results/main.npz, array R, one row per law
columns 0-45 features (names in descr.py) · 46 numerical failure · 47 largest radius · 48,49 size in first and second half · 50 alive · 51 mean energy · 52 seconds · 53 state size in the engine · 54 bound respected · 55 bound · 56 N · 57 K · 58 tensors · 59 graph nodes · 60 edges · 61 triads · 62 chiral triads · 63 symmetry type · 64 parity type · 65 memory cells · 66 noisy generator · 67-70 law-level latents
