# ARPEGGIATOR: one wide screen in a soft white rim. Runs inside ../make.py
exec(compile((HERE.parent / 'pokko.py').read_text(encoding='utf-8'), 'pokko.py', 'exec'))
part('screen', *window(L['screen'], 6, 18))
def assemble(): stand(); place('screen', L['screen'])
