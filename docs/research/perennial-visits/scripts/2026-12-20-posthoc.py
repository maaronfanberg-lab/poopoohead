# Visit 2026-12-20, post-hoc (NOT preregistered): is there any ln q / q term at large q?
# Fit on q >= 480 with and without the log term; compare the log coefficient with its size
# needed to matter. Usage: python3 2026-12-20-posthoc.py a.jsonl b.jsonl
import sys, json
import numpy as np
rows = sorted((json.loads(l) for f in sys.argv[1:] for l in open(f)), key=lambda r: r['q'])
q = np.array([r['q'] for r in rows], float); S = np.array([float(r['S_A']) for r in rows])
for lo in (480, 960, 1920):
    m = q >= lo
    for name, cols in [('poly 1,1/q,1/q2,1/q3', [q*0+1, 1/q, q**-2., q**-3.]),
                       ('+ ln q/q          ', [q*0+1, np.log(q)/q, 1/q, q**-2., q**-3.])]:
        A = np.column_stack(cols)
        coef, *_ = np.linalg.lstsq(A[m], S[m], rcond=None)
        print('q>=%5d %s  S_inf %.10f  coefs %s  max|err| %.1e' % (lo, name, coef[0],
              ' '.join('%+.4e' % c for c in coef[1:]), abs(A[m] @ coef - S[m]).max()))
