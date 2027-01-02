# a right hand of clear glass, pointing up: capsules melted together, a steel cuff, and a thread of light that runs through it to the tip
glass = material('handglass', '#eafff6', .03, 0, .4); b = glass.node_tree.nodes['Principled BSDF']; b.inputs['Transmission Weight'].default_value = 1; b.inputs['IOR'].default_value = 1.38
steel = material('cuff', COL['metal'], .25, 1); light = material('beam', '#201a14', .25, 0, 1); b = light.node_tree.nodes['Principled BSDF']; b.inputs['Emission Color'].default_value = linear(COL['light']); b.inputs['Emission Strength'].default_value = 7
scene.cycles.film_transparent_glass = True
bones = [((3, -23, 2), (2, -12, 6.5), 3.7, 3.4), ((2, -12, 6.5), (0, 0, 2.6), 3.4, 2.9),
         *[((x, -23 - k, 3), (x - .6, -15.5 - k * 1.3, 2.6), 3.7, 3.6) for k, x in enumerate((-3.6, -9.4))], *[((x - .6, -15.5 - k * 1.3, 2.6), (x + .2, -21 - k, -3.2), 3.5, 3.1) for k, x in enumerate((-3.6, -9.4))],
         ((5.5, -33, -1), (8.2, -24, -3.5), 4, 3.5), ((8.2, -24, -3.5), (3.5, -17.5, -4.2), 3.4, 3),
         ((-7.5, -25, 1.5), (-4.5, -38, 0), 5.4, 5.6), ((-1.5, -24, 1.8), (-.5, -38, 0), 5.6, 5.8), ((3.2, -25, 1), (2, -38, 0), 5.2, 5.4), ((-1, -38, 0), (-1, -46, 0), 5.8, 5.4)]
balls = []
for a, z, ra, rz in bones:
    for k in range(9): t = k / 8; bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3, radius=ra + (rz - ra) * t, location=Vector(a).lerp(Vector(z), t)); balls.append(bpy.context.object)
for o in balls: o.select_set(True)
bpy.context.view_layer.objects.active = balls[0]; bpy.ops.object.join(); o = bpy.context.object; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
m = o.modifiers.new('melt', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = .42; m = o.modifiers.new('soft', 'SMOOTH'); m.iterations = 9; m.factor = .5
me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o); me.materials.clear(); me.materials.append(glass); me.shade_smooth(); me.transform(Matrix.Scale(U, 4)); part('hand', me)
c = loft('cuff', [(circle(6.2), 0), (circle(8.2), .6), (circle(8.6), 2), (circle(8.6), 6), (circle(8), 7.6), (circle(5), 8.2)], steel, 50); c.transform(Matrix.Translation((-1 * U, -44 * U, 0)) @ Matrix.Rotation(math.pi / 2, 4, 'X')); part('cuff', c)
P = [Vector(p) for p in ((-1, -50, 0), (-1, -46, 0), (1, -30, 1.6), (2, -12, 5.6), (.3, -2.5, 3))]; P = [P[0]] + P + [P[-1]]; way = [.5 * (2 * P[i] + (P[i+1] - P[i-1]) * t + (2 * P[i-1] - 5 * P[i] + 4 * P[i+1] - P[i+2]) * t * t + (3 * P[i] - P[i-1] - 3 * P[i+1] + P[i+2]) * t ** 3) for i in range(1, len(P) - 2) for t in [k / 12 for k in range(12)]]
part('beam', *[loft(f'bead{k}', [([(p.x + 1.5 * math.cos(b) * x, p.y + 1.5 * math.cos(b) * y) for x, y in circle(1, 16)], p.z + 1.5 * math.sin(b)) for b in [math.radians(-85 + 17 * i) for i in range(11)]], light, 80) for k, p in enumerate(way)])
def assemble():
    for k in ('hand', 'cuff', 'beam'): put(k, k, 24, 8)
