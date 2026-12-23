# TINY EFFECTS: see ../platinchen.py. Runs inside ../make.py
exec(compile((HERE.parent / 'platinchen.py').read_text(encoding='utf-8'), 'platinchen.py', 'exec'))
def assemble(): board()
