# What all machines by Veloura share: a case of black lacquer with a chrome rim round its front, a strip of violet velvet along the
# bottom and chrome letters. Run by their parts.py
M['paint'] = material('lacquer', COL['paint'], 0.16, 0, 1)
M['chrome'] = material('chromed', '#e3e6eb', 0.1, 1)
M['velvet'] = material('velvet', '#3d1a5c', 0.95, 0, 0)
try: M['velvet'].node_tree.nodes['Principled BSDF'].inputs['Sheen Weight'].default_value = 1; M['velvet'].node_tree.nodes['Principled BSDF'].inputs['Sheen Tint'].default_value = (0.9, 0.6, 1, 1)
except KeyError: pass
M['smoke'] = material('smoke', COL['glass'], 0.06, 0, 1)
soft = lambda w, h, r, z0, z1, cut, n=6: edge(lambda i: rounded(w, h, r, i, 12), z0, z1, cut, n)
part('case', loft('case', soft(W, H, L['corner'], -D, 0, 5), M['paint'], 60))
part('rim', frame('rim', W + 3, H + 3, L['corner'] + 1.5, 5, 2.2, 1, M['chrome']))
S = L['stripe']
part('stripe', box('stripe', -(W - 60) / 2, (W - 60) / 2, -S['h'] / 2, S['h'] / 2, -.6, .5, M['velvet']))
part('title', *raised('title', lettering.text(L['title']['text'], MAKER['display'], L['title']['cap'])[0], 2.4, .5, M['chrome']))
part('maker', *raised('maker', lettering.text(MAKER['name'], MAKER['label'], L['maker_at'][2])[0], 1.2, .25, M['chrome']))
def stand():
    put('case', 'case'); put('rim', 'rim'); put('stripe', 'stripe', W / 2, S['y'] + S['h'] / 2)
    put('title', 'title', *L['title']['at']); put('maker', 'maker', *L['maker_at'][:2])
