"""Lettres 3D de « Ouïe » et « boum ». Origine de chaque lettre en son centre ;
la place dans le mot est gardée dans les propriétés x, y (hauteur de capitale = 1)."""
import bpy, os, math
from mathutils import Vector
ICI = os.path.dirname(os.path.abspath(__file__))
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
police = bpy.data.fonts.load(os.path.join(ICI, 'anybody.ttf')); col = bpy.context.scene.collection
def mat(nom, c, r, v):
    m = bpy.data.materials.new(nom); m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value = (*c, 1); b.inputs['Roughness'].default_value = r; b.inputs['Coat Weight'].default_value = v; b.inputs['Coat Roughness'].default_value = .2
    return m
JAUNE = mat('lettre_jaune', (1, .45, .004), .5, .25); NUIT = mat('lettre_nuit', (.018, .032, .125), .5, .3)
def texte(s, gonfle):
    c = bpy.data.curves.new('t', 'FONT'); c.body = s; c.font = police; c.size = 1; c.resolution_u = 8
    if gonfle: c.extrude = .10; c.bevel_depth = .035; c.offset = -.03; c.bevel_resolution = 4
    o = bpy.data.objects.new('t', c); col.objects.link(o); bpy.context.view_layer.update()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(o); return me
def bornes(me):
    v = [p.co for p in me.vertices]; return Vector([min(p[i] for p in v) for i in range(3)]), Vector([max(p[i] for p in v) for i in range(3)])
a, b = bornes(texte('O', False)); CAP = b.y - a.y
def mot(s, m, prefixe):
    total = bornes(texte(s, False)); mil = (total[0].x + total[1].x) / 2
    for i, l in enumerate(s):
        me = texte(l, True); mn, mx = bornes(me)
        # position réelle (crénage compris) : bord droit du préfixe s[:i+1]
        droite = bornes(texte(s[:i + 1], False))[1].x; seul = bornes(texte(l, False))[1].x
        c = (mn + mx) / 2
        for p in me.vertices: q = p.co - c; p.co = Vector((q.x, -q.z, q.y)) / CAP   # debout, face vers -Y
        me.update(); me.materials.clear(); me.materials.append(m)
        me.polygons.foreach_set('material_index', [0] * len(me.polygons)); me.shade_smooth(); me.set_sharp_from_angle(angle=math.radians(40))
        o = bpy.data.objects.new(f'{prefixe}_{i}', me); col.objects.link(o)
        o['x'] = (droite - seul + c.x - mil) / CAP; o['y'] = c.y / CAP - .5; o['large'] = (total[1].x - total[0].x) / CAP
        me.calc_loop_triangles(); print('LETTRE', o.name, ascii(l), round(o['x'], 3), round(o['y'], 3), round(o['large'], 3), len(me.loop_triangles), tuple(round(d, 2) for d in o.dimensions))
mot('Ouıe', JAUNE, 'ouie'); mot('boum', NUIT, 'boum')
# les deux points du tréma sont des billes
bpy.ops.mesh.primitive_uv_sphere_add(segments=48, ring_count=24, radius=1); p = bpy.context.object; p.name = 'point'; bpy.ops.object.shade_smooth(); p.data.materials.append(JAUNE)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ICI, 'lettres.blend'))
bpy.ops.export_scene.gltf(filepath=os.path.join(ICI, 'lettres.glb'), export_format='GLB', export_extras=True, export_texcoords=False)
