# Living Field evolutionary pilot

Thirty candidate acoustic worlds across three generations, with two source seeds for selection and two untouched holdout seeds for finalist validation. The working novelty score uses monaural modulation and compressed-envelope correlation, scaled by within-world variation and static gain/EQ/width controls. It is not a human-validated audibility, taste, or localization measure. The ablation in the results shows most of the finalist novelty came from texture statistics, rather than room geometry alone.

Run from this directory with Python (NumPy/SciPy) and a C++ compiler:

```sh
g++ -O3 world.cpp -o world
PYTHONPATH=../../mathlab python evolve.py
PYTHONPATH=../../mathlab python check_finalists.py
```

Outputs include a comparison WAV and JSON with genomes, holdout scores and ablations. The browser app is `apps/living-field.html`; it runs an independently tested JavaScript forward wave solver and procedural texture renderer locally, with no externally hosted sound assets. Browser seeds are independent realizations, not exact NumPy RNG reproductions.
