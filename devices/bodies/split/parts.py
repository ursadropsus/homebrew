# SPLITTER: a narrow box with four keys down its side. Runs inside ../make.py
exec(compile((HERE.parent / 'kleinkram.py').read_text(encoding='utf-8'), 'kleinkram.py', 'exec'))
part('key', *lampkey(L['keys'][0]['w'], L['keys'][0]['h'], L['keylift']))
def assemble():
    stand()
    for q in L['keys']: put('key_' + q['id'], 'key', q['x'] + q['w'] / 2, q['y'] + q['h'] / 2)
