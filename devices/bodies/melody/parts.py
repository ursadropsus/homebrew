# LEAD: a screen and a long touch strip in soft white rims. Runs inside ../make.py
exec(compile((HERE.parent / 'pokko.py').read_text(encoding='utf-8'), 'pokko.py', 'exec'))
part('screen', *window(L['screen'], 6, 16)); part('ribbon', *window(L['ribbon'], 6, 22))
def assemble(): stand(); place('screen', L['screen']); place('ribbon', L['ribbon'])
