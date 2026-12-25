# Visit 2026-12-20: preregistered fits on the 1/q surprises from 2026-12-20-oneoverq.py.
# Usage: python3 2026-12-20-fits.py a.jsonl b.jsonl
import sys, json, math
import numpy as np
from scipy.optimize import least_squares
rows = sorted((json.loads(l) for f in sys.argv[1:] for l in open(f)), key=lambda r: r['q'])
q = np.array([r['q'] for r in rows], float); S = np.array([float(r['S_A']) for r in rows])
fit, held = q <= 1280, np.isin(q, [2560, 5120, 10240])
extra = q > 10240

def linfit(cols):
    A = np.column_stack([f(q) for f in cols])
    coef, *_ = np.linalg.lstsq(A[fit], S[fit], rcond=None)
    return coef, A @ coef

L = np.log
models = {
    'H8  : S + (a ln q + b)/q + (c ln^2 q + d ln q + e)/q^2':
        [lambda x: x * 0 + 1, lambda x: L(x) / x, lambda x: 1 / x, lambda x: L(x) ** 2 / x ** 2, lambda x: L(x) / x ** 2, lambda x: x ** -2.],
    'H8min: S + (a ln q + b)/q + e/q^2':
        [lambda x: x * 0 + 1, lambda x: L(x) / x, lambda x: 1 / x, lambda x: x ** -2.],
    'poly : S + b/q + e/q^2 + g/q^3 (no logs; added after seeing ratios -> 2 - O(1/q))':
        [lambda x: x * 0 + 1, lambda x: 1 / x, lambda x: x ** -2., lambda x: x ** -3.],
}
for name, cols in models.items():
    coef, pred = linfit(cols)
    err = pred - S
    print(name); print('   coef', ' '.join('%+.6e' % c for c in coef))
    print('   max |err| fit %.2e  held-out(2560-10240) %.2e  beyond(20480-81920) %.2e'
          % (abs(err[fit]).max(), abs(err[held]).max(), abs(err[extra]).max()))

def alt(p, x): return p[0] + p[1] * x ** -p[2] + p[3] * x ** (-2 * p[2])
best = None
for a0 in (0.5, 0.8, 1.0, 1.3, 2.0):
    r = least_squares(lambda p: alt(p, q[fit]) - S[fit], [0.0347, 0.01, a0, -0.01], max_nfev=20000, xtol=1e-15, ftol=1e-15)
    if best is None or r.cost < best.cost: best = r
err = alt(best.x, q) - S
print('H8-alt: S + A q^-alpha + B q^-2alpha'); print('   params', best.x)
print('   max |err| fit %.2e  held-out %.2e  beyond %.2e' % (abs(err[fit]).max(), abs(err[held]).max(), abs(err[extra]).max()))

# Richardson on the largest q of each series, assuming 1/q + 1/q^2
for series in (20, 30):
    sel = [(r['q'], float(r['S_A'])) for r in rows if (r['q'] / series) == 2 ** round(math.log2(r['q'] / series))]
    (q1, s1), (q2, s2), (q3, s3) = sel[-3:]
    R1 = [2 * s2 - s1, 2 * s3 - s2]
    print('series %d: Richardson 1/q: %.10f %.10f  then 1/q^2: %.10f' % (series, R1[0], R1[1], (4 * R1[1] - R1[0]) / 3))
