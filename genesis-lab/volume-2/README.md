# GENESIS, Volume II

Paper: `GENESIS-volume-2.pdf` (source in `paper/`).

| File | What it is |
|---|---|
| `engine.cpp`, `build.sh` | simulator (strict IEEE arithmetic; `engine32.so` is the same source in single precision) |
| `genome.py` | grammar, law prior, mutation, crossover, bounds |
| `lab.py` | runs one task from `jobs/*.json`: `python3 lab.py '<task json>' shard shards out.npz` |
| `descr.*`, `dyn.py`, `bench.py` | form fingerprint, dynamical measures, diversity score |
| `refs.py`, `refs2.py`, `omef_run.js`, `omef_src/` | comparison systems |
| `analyze2.py`, `plots2.py`, `figs2.py`, `pick.py` | raw results to numbers, tables, figures |
| `half.py`, `guess.py` | two follow-up tests, results in `followup/` |
| `t_add.py`, `t_lock.py`, `t_burst.py`, `theory.py`, `theory2.py`, `check2.py` | checks |

Raw results are on the branch `genesis-lab-data`: `results/pilot-1..3` (tuning), `results/confirm-1` (the results of the paper), `results/confirm-2` and `results/confirm-3` (the 20 sensitivity laws that hit the time limit in the first pass, repeated without it; the two stiffest are in `confirm-3`, split by run).

To repeat the analysis put those folders in `data/`, the files of `followup/` in `data/` too, run `bash build.sh`, then `python3 analyze2.py all`, then `python3 check2.py`. `t_add.py` needs the Volume I engine compiled with the flags of `build.sh` as `/tmp/engine1.so`.

Changing `jobs/run.json` on `main` starts a run on GitHub Actions.
