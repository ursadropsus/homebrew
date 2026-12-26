"""PARIS: a boulevard in the blue hour after the rain, painted. Everything here is ours: modelled (paint/street.py, paint/figures.py),
then painted stroke by stroke (paint/strokes.py) in the manner of the impressionists. No painting of theirs was used or traced.
  <blender>/5.2/python/bin/python.exe scenes/paris/make.py [--work folder] [--only render,plates,figures,maps,pack]
`--only shop` = the paint seller's stall and what lies on it (shop.webp, shop.json, goods/): a minute, needs nothing of the rest.
Takes about five minutes. The work folder keeps the steps between (1.5 GB), so one step can be done again alone."""
import argparse,os,subprocess,sys,tempfile; import numpy as np
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
A=argparse.ArgumentParser(); A.add_argument('--work',default=str(Path(tempfile.gettempdir())/'paris')); A.add_argument('--only',default='render,plates,figures,maps,pack'); A=A.parse_args()
HERE=Path(__file__).resolve().parent; WORK=Path(A.work); WORK.mkdir(parents=True,exist_ok=True); does=A.only.split(','); PY=sys.executable; BLENDER=next(p for p in Path(PY).parents if (p/'blender.exe').exists() or (p/'blender').exists())/'blender'
env={**os.environ,'OMP_NUM_THREADS':'1','OPENBLAS_NUM_THREADS':'1','PYTHONDONTWRITEBYTECODE':'1'}
def run(*a): subprocess.run([str(x) for x in a],cwd=WORK,check=True,env=env,stdout=subprocess.DEVNULL)
def blender(f,*a): run(BLENDER,'-b','--factory-startup','--python-exit-code','1','-P',HERE/'paint'/f,'--',*a)
def many(jobs,at_once):
    with ThreadPoolExecutor(at_once) as pool: list(pool.map(lambda j: run(PY,HERE/'paint'/j[0],*j[1:]),jobs))
if 'render' in does: blender('street.py','--out',WORK); blender('figures.py','--out',WORK)
if 'plates' in does: many([('plate.py',s) for s in range(3)],3)
if 'figures' in does:
    many([('figure.py','c',y,'L') for y in range(4)]+[('figure.py',w,y,'LMS') for w in range(5) for y in range(5)]+[('figure.py','c',y,'MS') for y in range(4)],min(11,os.cpu_count() or 4))
    for w in '01234c':
        for l in 'LMS': np.save(WORK/f'sheet-{w}{l}.npy',np.concatenate([np.load(WORK/f'part-{w}{l}{y}.npy') for y in range(4 if w=='c' else 5)],0))
if 'maps' in does: many([('maps.py',)],1)
if 'pack' in does: blender('pack.py',HERE)
if 'shop' in does:
    blender('stall.py','--out',WORK); many([('stallpaint.py','stall'),('stallpaint.py','goods')],2); blender('pack.py','shop',HERE); (HERE/'shop.json').write_text((WORK/'stall.json').read_text(),newline='\n')
