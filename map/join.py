"""The pieces of map.json that several runs of make.py wrote (--part 0, 1, 2) → map/page/map.json. Any Python:  .venv\\Scripts\\python map\\join.py"""
import json
from pathlib import Path
P = Path(__file__).resolve().parent / 'page'; f = P / 'map.json'; all_ = json.loads(f.read_text()) if f.exists() else {}
for q in sorted(P.glob('map-*.json')): all_.update(json.loads(q.read_text())); q.unlink()
f.write_text(json.dumps(all_), encoding='utf-8', newline='\n'); print(*all_)
