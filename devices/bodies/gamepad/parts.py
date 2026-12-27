# GAMEPAD: a wide window, keys of three sizes, and the box. Runs inside ../make.py
exec(compile((HERE.parent / 'kleinkram.py').read_text(encoding='utf-8'), 'kleinkram.py', 'exec'))
SC, SIZES = L['screen'], sorted({(q['w'], q['h']) for q in L['keys']})
for i, (w, h) in enumerate(SIZES): part(f'key{i}', *lampkey(w, h, L['keylift']))
part('screen', frame('scrim', SC['w'] + 12, SC['h'] + 12, 8, 6, 5, 1.6, M['metal']), box('scrback', -SC['w']/2 - 1, SC['w']/2 + 1, -SC['h']/2 - 1, SC['h']/2 + 1, 0, .5, M['pit']))
def assemble():
    stand(); put('screen', 'screen', SC['x'] + SC['w'] / 2, SC['y'] + SC['h'] / 2)
    for q in L['keys']: put('key_' + q['id'], f"key{SIZES.index((q['w'], q['h']))}", q['x'] + q['w'] / 2, q['y'] + q['h'] / 2)
