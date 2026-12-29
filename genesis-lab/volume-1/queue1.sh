while ! grep -q "STAGE main done" main.log; do sleep 5; done
python3 experiments.py cmp G=240 > cmp.log 2>&1
python3 experiments.py conv > q_conv.log 2>&1; python3 experiments.py mem > q_mem.log 2>&1
python3 experiments.py abl n=150 > q_abl.log 2>&1
python3 experiments.py lyap n=200 > q_lyap.log 2>&1
python3 experiments.py hom G=90 > q_hom.log 2>&1
touch queue1.done
