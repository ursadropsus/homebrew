# SCALER: a wide display, two knobs and one key that is a lamp. Runs inside ../make.py
exec(compile((HERE.parent / 'kleinkram.py').read_text(encoding='utf-8'), 'kleinkram.py', 'exec'))
SC = L['screen']
part('key', *lampkey(L['keys'][0]['w'], L['keys'][0]['h'], L['keylift']))
part('screen', frame('scrim', SC['w'] + 10, SC['h'] + 10, 5, 5, 4, 1.4, M['metal']), box('scrback', -SC['w']/2 - 1, SC['w']/2 + 1, -SC['h']/2 - 1, SC['h']/2 + 1, 0, .5, M['pit']))
def assemble():
    stand(); put('screen', 'screen', SC['x'] + SC['w'] / 2, SC['y'] + SC['h'] / 2)
    for q in L['keys']: put('key_' + q['id'], 'key', q['x'] + q['w'] / 2, q['y'] + q['h'] / 2)
