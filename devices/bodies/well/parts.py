# A rim around an opening. Runs inside ../make.py
part('well', frame('rim', W, H, 6, 3, 2.6, .8, M['satin']), box('floor', -W/2 + 2.5, W/2 - 2.5, -H/2 + 2.5, H/2 - 2.5, 0, .3, M['black']))
def assemble(): put('well', 'well')
