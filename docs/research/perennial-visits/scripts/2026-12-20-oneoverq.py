# Visit 2026-12-20: surprise of the main-cardioid 1/q buds at high q, 60 digits.
# Method A: analytic second-derivative jet at the centre (same formula as the engine, but
# in decimal arithmetic). Method B (optional, --check): verify.py's finite difference of the
# multiplier, which shares no formula with A. Prediction is exact: sin(pi/q)/q^2.
# Usage: python3 2026-12-20-oneoverq.py q [q ...] [--check]   (run from experiments/perennial)
import sys, math, json, cmath
sys.path.insert(0, '.')
from decimal import Decimal as D, getcontext
src = open('verify.py').read().split('org = E.Organism()')[0]
src = src.replace('h = C(D(10) ** -18)', 'h = C(D(10) ** -32)')  # tighter step for tiny buds
ns = {}; exec(compile(src, 'verify_helpers', 'exec'), ns)
getcontext().prec = 60
C, ONE, TWO = ns['C'], ns['ONE'], ns['TWO']
dec_radius_and_period = ns['dec_radius_and_period']

def dec_pi():
    # Machin, 60 digits
    def arctan_inv(x):
        x = D(x); s, t, n, sign = D(0), 1 / x, 1, 1
        x2 = x * x
        while True:
            term = t / n
            if term < D(10) ** -65: break
            s += sign * term; t /= x2; n += 2; sign = -sign
        return s
    return 4 * (4 * arctan_inv(5) - arctan_inv(239))
PI = dec_pi()

def dsin(x):
    s, t, n = D(0), x, 1
    while abs(t) > D(10) ** -65:
        s += t; t = -t * x * x / ((n + 1) * (n + 2)); n += 2
    return s
def dcos(x): return dsin(PI / 2 - x)

def centre(q):
    th = 2 * PI / q
    lam = C(dcos(th), dsin(th))
    half = C(D('0.5'))
    croot = lam * half - lam * lam * C(D('0.25'))
    d = half - lam * half
    pred = dsin(PI / q) / (q * q)
    normal = d * lam / C(d.abs())
    c = croot + normal * C(pred * D('1.035'))
    for it in range(80):
        z, dz = C(0), C(0)
        for _ in range(q):
            dz, z = TWO * z * dz + ONE, z * z + c
        step = z / dz
        c = c - step
        if step.abs() < pred * D(10) ** -40:
            return c, pred, it
    raise RuntimeError('newton q=%d' % q)

def radius_jet(c, P):
    z, a, b, d, e = C(0), ONE, C(0), C(0), C(0)
    for _ in range(P):
        z, a, b, d, e = (z * z + c, TWO * z * a, TWO * z * b + ONE,
                         TWO * a * a + TWO * z * d, TWO * a * b + TWO * z * e)
    return (ONE / (e + d * b)).abs()

out = []
check = '--check' in sys.argv
for q in [int(x) for x in sys.argv[1:] if not x.startswith('--')]:
    c, pred, it = centre(q)
    rA = radius_jet(c, q)
    rec = {'q': q, 'c': [str(c.x), str(c.y)], 'S_A': str((rA / pred).ln()), 'newton_iters': it}
    if check:
        rB, first = dec_radius_and_period(c, q)
        rec['S_B'] = str((rB / pred).ln()); rec['rel_AB'] = float(abs(rA / rB - 1)); rec['period_ok'] = first == q
    print(json.dumps(rec), flush=True)
