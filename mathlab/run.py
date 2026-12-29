import json,sys,ast,math,zlib,hashlib
import sympy as s
import numpy as np
from pathlib import Path
def run(j):
    op=j["operation"]
    if op=="expression":
        src=j["expression"]
        if len(src)>20000: raise ValueError("expression too long")
        tree=ast.parse(src,mode="eval")
        funcs={k:getattr(s,k) for k in ["sin","cos","tan","tanh","exp","log","sqrt","Abs","sinh","cosh"]}
        def parse(n):
            if isinstance(n,ast.Constant) and type(n.value) in (int,float): return s.sympify(n.value)
            if isinstance(n,ast.Name) and n.id.isidentifier(): return s.Symbol(n.id)
            if isinstance(n,ast.UnaryOp) and isinstance(n.op,ast.USub): return -parse(n.operand)
            if isinstance(n,ast.BinOp):
                a,b=parse(n.left),parse(n.right)
                if isinstance(n.op,ast.Add): return a+b
                if isinstance(n.op,ast.Sub): return a-b
                if isinstance(n.op,ast.Mult): return a*b
                if isinstance(n.op,ast.Div): return a/b
                if isinstance(n.op,ast.Pow):
                    if b.is_number and abs(float(b))>100: raise ValueError("power limit")
                    return a**b
            if isinstance(n,ast.Call) and isinstance(n.func,ast.Name) and n.func.id in funcs and len(n.args)==1 and not n.keywords: return funcs[n.func.id](parse(n.args[0]))
            raise ValueError("unsupported expression")
        e=parse(tree.body); nodes=list(s.preorder_traversal(e)); canonical=s.srepr(e)
        def depth(x): return 1+max(map(depth,x.args),default=0)
        return {"canonical":canonical,"expression":str(e),"tree_nodes":len(nodes),"unique_dag_nodes":len(set(nodes)),"depth":depth(e),"operator_types":sorted({str(x.func) for x in nodes if x.args}),"operations":int(s.count_ops(e)),"compressed_bytes":len(zlib.compress(canonical.encode(),9)),"derivatives":{str(x):str(s.diff(e,x)) for x in sorted(e.free_symbols,key=str)}}
    if op=="matrix":
        a=np.array(j["matrix"],dtype=float)
        if a.ndim!=2 or max(a.shape)>256 or not np.isfinite(a).all(): raise ValueError("invalid matrix")
        v=np.linalg.svd(a,compute_uv=False)
        return {"rank":int(np.linalg.matrix_rank(a)),"singular_values":v.tolist(),"eigenvalues":[[float(x.real),float(x.imag)] for x in np.linalg.eigvals(a)] if a.shape[0]==a.shape[1] else None}
    raise ValueError("unsupported operation")
p=Path(sys.argv[1]); raw=p.read_bytes()
try: result={"ok":True,"result":run(json.loads(raw))}
except Exception as e: result={"ok":False,"error":str(e)}
result["sha256"]=hashlib.sha256(raw).hexdigest()
result["versions"]={"sympy":s.__version__,"numpy":np.__version__}
out=Path("mathlab/outbox")/p.name;out.parent.mkdir(exist_ok=True);out.write_text(json.dumps(result,indent=2,allow_nan=False))
