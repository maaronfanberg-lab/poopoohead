while [ ! -f queue1.done ]; do sleep 5; done
python3 sig.py 100 > q_sig.log 2>&1
python3 experiments.py iso n=70 > q_iso.log 2>&1
python3 experiments.py mut n=240 > q_mut.log 2>&1
python3 experiments.py evo > q_evo.log 2>&1
python3 experiments.py sobol nl=6 > q_sob.log 2>&1
python3 experiments.py jac nl=8 > q_jac.log 2>&1
touch queue2.done
