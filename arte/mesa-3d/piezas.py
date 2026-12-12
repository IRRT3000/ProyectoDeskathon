"""Piezas 3D de la mesa. Todo se modela por codigo: sin modelos ni texturas de terceros."""
import bpy, bmesh, math, random
from mathutils import Vector, Matrix

TAU = math.tau

# ---------- materiales ----------
def srgb(h):
    h = h.lstrip("#")
    f = lambda v: v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4
    return tuple(f(int(h[i:i + 2], 16) / 255) for i in (0, 2, 4)) + (1,)

_mats = {}
def mat(color, rug=0.5, sss=0.0, bump=0.0, escala=60, brillo=0.0, emite=0.0, metal=0.0, trans=0.0, rayas=None, coat=0.0):
    k = (color, rug, sss, bump, escala, brillo, emite, metal, trans, rayas, coat)
    if k in _mats: return _mats[k]
    m = bpy.data.materials.new(str(len(_mats))); m.use_nodes = True
    nt = m.node_tree; b = nt.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = srgb(color)
    b.inputs["Roughness"].default_value = rug
    b.inputs["Metallic"].default_value = metal
    b.inputs["Coat Weight"].default_value = coat
    b.inputs["Coat Roughness"].default_value = 0.12
    b.inputs["Transmission Weight"].default_value = trans
    if sss:
        b.inputs["Subsurface Weight"].default_value = sss
        b.inputs["Subsurface Radius"].default_value = (0.05, 0.02, 0.01)
        b.inputs["Subsurface Scale"].default_value = 0.6
    if emite:
        b.inputs["Emission Color"].default_value = srgb(color)
        b.inputs["Emission Strength"].default_value = emite
    if rayas:
        otro, frec = rayas
        tc = nt.nodes.new("ShaderNodeTexCoord"); w = nt.nodes.new("ShaderNodeTexWave")
        w.bands_direction = "Z"; w.inputs["Scale"].default_value = frec
        r = nt.nodes.new("ShaderNodeValToRGB"); r.color_ramp.interpolation = "CONSTANT"
        r.color_ramp.elements[0].color = srgb(color); r.color_ramp.elements[1].color = srgb(otro); r.color_ramp.elements[1].position = 0.62
        nt.links.new(tc.outputs["Object"], w.inputs["Vector"]); nt.links.new(w.outputs["Fac"], r.inputs["Fac"])
        nt.links.new(r.outputs["Color"], b.inputs["Base Color"])
    if bump:
        n = nt.nodes.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = escala; n.inputs["Detail"].default_value = 6
        bp = nt.nodes.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = bump; bp.inputs["Distance"].default_value = 0.01
        nt.links.new(n.outputs["Fac"], bp.inputs["Height"]); nt.links.new(bp.outputs["Normal"], b.inputs["Normal"])
    _mats[k] = m
    return m

def vidrio(color="#FFFFFF", a=0.28):
    k = ("vidrio", color, a)
    if k not in _mats:
        m = mat(color, 0.06, coat=1.0).copy(); m.node_tree.nodes["Principled BSDF"].inputs["Alpha"].default_value = a; _mats[k] = m
    return _mats[k]

# ---------- formas ----------
def obj(me_or_bm, nombre, material, suave=True):
    if isinstance(me_or_bm, bmesh.types.BMesh):
        me = bpy.data.meshes.new(nombre); me_or_bm.to_mesh(me); me_or_bm.free()
    else: me = me_or_bm
    if suave:
        for p in me.polygons: p.use_smooth = True
    o = bpy.data.objects.new(nombre, me); bpy.context.collection.objects.link(o)
    if material: me.materials.append(material)
    return o

def bola(p, r, material, esc=(1, 1, 1), rot=None, seg=32):
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=seg // 2, radius=r)
    o = obj(bm, "bola", material); o.location = p; o.scale = esc
    if rot: o.rotation_euler = rot
    return o

def masa(esferas, material, voxel=0.012, liso=6):
    """Une esferas (x, y, z, r[, sx, sy, sz]) en una sola forma suave, como plastilina."""
    bm = bmesh.new()
    for e in esferas:
        x, y, z, r = e[:4]; s = e[4:7] if len(e) > 4 else (1, 1, 1)
        bmesh.ops.create_icosphere(bm, subdivisions=3, radius=r, matrix=Matrix.Translation((x, y, z)) @ Matrix.Diagonal((*s, 1)))
    o = obj(bm, "masa", material)
    m = o.modifiers.new("r", "REMESH"); m.mode = "VOXEL"; m.voxel_size = voxel; m.use_smooth_shade = True
    if liso:
        s = o.modifiers.new("s", "SMOOTH"); s.factor = 0.5; s.iterations = liso
    return o

def tramo(a, b, r0, r1, n=10):
    a, b = Vector(a), Vector(b)
    return [(*a.lerp(b, i / (n - 1)), r0 + (r1 - r0) * i / (n - 1)) for i in range(n)]

def tubo(puntos, r, material, cerrado=False, suave=True):
    c = bpy.data.curves.new("tubo", "CURVE"); c.dimensions = "3D"; c.bevel_depth = r; c.bevel_resolution = 5; c.use_fill_caps = True
    s = c.splines.new("BEZIER" if suave else "POLY")
    pts = s.bezier_points if suave else s.points
    pts.add(len(puntos) - 1)
    for i, p in enumerate(puntos):
        if suave:
            pts[i].co = p; pts[i].handle_left_type = pts[i].handle_right_type = "AUTO"
        else: pts[i].co = (*p, 1)
    s.use_cyclic_u = cerrado
    o = bpy.data.objects.new("tubo", c); bpy.context.collection.objects.link(o); c.materials.append(material)
    return o

def torno(perfil, material, seg=64):
    """Gira un perfil [(radio, z)] alrededor de Z."""
    bm = bmesh.new(); anillos = []
    for r, z in perfil:
        anillos.append([bm.verts.new((r * math.cos(i * TAU / seg), r * math.sin(i * TAU / seg), z)) for i in range(seg)] if r > 1e-5 else [bm.verts.new((0, 0, z))])
    for a, b in zip(anillos, anillos[1:]):
        for i in range(seg):
            j = (i + 1) % seg
            q = [a[i % len(a)], a[j % len(a)], b[j % len(b)], b[i % len(b)]]
            q = list(dict.fromkeys(q))
            if len(q) > 2: bm.faces.new(q)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return obj(bm, "torno", material)

def caja(p, d, material, bisel=0.01, rot=(0, 0, 0)):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    o = obj(bm, "caja", material); o.location = p; o.scale = d; o.rotation_euler = rot
    bpy.context.view_layer.update()
    o.data.transform(Matrix.Diagonal((*d, 1))); o.scale = (1, 1, 1)
    if bisel:
        m = o.modifiers.new("b", "BEVEL"); m.width = bisel; m.segments = 4
    return o

def grupo(objs, p=(0, 0, 0), giro=0, esc=1):
    e = bpy.data.objects.new("grupo", None); bpy.context.collection.objects.link(e)
    for o in objs:
        if o.parent is None: o.parent = e
    e.location = p; e.rotation_euler = (0, 0, giro); e.scale = (esc,) * 3
    return e

# ---------- silla ----------
def silla_plastico(color="#F7F1E6"):
    """La silla blanca de toda la vida. Mira hacia +Y."""
    m = mat(color, rug=0.32, coat=0.25); o = []
    a = caja((0, 0.0, 0.44), (0.45, 0.43, 0.035), m, 0.016); o.append(a)
    # respaldo curvo con ranuras
    n = 9
    for i in range(n):
        u = (i / (n - 1) - 0.5) * 2; x = u * 0.205; y = -0.235 + 0.05 * u * u
        if i % 2 == 0 or i in (0, n - 1):
            o.append(tubo([(x * 0.94, y + 0.02, 0.45), (x, y - 0.015, 0.62), (x * 1.04, y - 0.05, 0.80)], 0.0165 if 0 < i < n - 1 else 0.022, m))
    o.append(tubo([(-0.222, -0.205, 0.80), (-0.12, -0.282, 0.835), (0, -0.298, 0.845), (0.12, -0.282, 0.835), (0.222, -0.205, 0.80)], 0.034, m))
    o.append(tubo([(-0.2, -0.185, 0.56), (-0.1, -0.235, 0.565), (0, -0.25, 0.567), (0.1, -0.235, 0.565), (0.2, -0.185, 0.56)], 0.018, m))
    for s in (-1, 1):
        o.append(tubo([(s * 0.222, -0.205, 0.80), (s * 0.262, -0.13, 0.685), (s * 0.268, 0.03, 0.655), (s * 0.262, 0.17, 0.645), (s * 0.25, 0.205, 0.60), (s * 0.235, 0.2, 0.44), (s * 0.25, 0.23, 0.0)], 0.023, m))
        o.append(tubo([(s * 0.21, -0.17, 0.44), (s * 0.235, -0.235, 0.0)], 0.023, m))
    return o

def silla_tiffany(color="#C79A4B", cojin="#F4ECDD"):
    m = mat(color, rug=0.28, metal=0.75); o = []
    for s in (-1, 1):
        o.append(tubo([(s * 0.2, -0.2, 0), (s * 0.19, -0.2, 0.45), (s * 0.18, -0.25, 0.92)], 0.016, m))
        o.append(tubo([(s * 0.19, 0.19, 0), (s * 0.19, 0.19, 0.44)], 0.016, m))
        o.append(tubo([(s * 0.19, -0.2, 0.43), (s * 0.19, 0.19, 0.43)], 0.014, m))
    for i in range(7):
        x = (i - 3) * 0.052; o.append(tubo([(x, -0.205, 0.5), (x, -0.245, 0.86)], 0.0085, m))
    for z, y in ((0.5, -0.205), (0.82, -0.24), (0.92, -0.25)): o.append(tubo([(-0.185, y, z), (0, y - 0.008, z), (0.185, y, z)], 0.015, m))
    o.append(tubo([(-0.19, 0.19, 0.43), (0.19, 0.19, 0.43)], 0.014, m))
    o.append(caja((0, 0, 0.465), (0.39, 0.39, 0.055), mat(cojin, 0.8, bump=0.1, escala=200), 0.025))
    return o

# ---------- gente ----------
PIEL = ["#F0C4A0", "#DDA27A", "#B9774E", "#7E4B30"]
NEGRO, CAFE, CASTANO, CANAS = "#1C1512", "#43281A", "#7A4426", "#CFC9BE"
GENTE = {  # pelo, piel, ropa
    "largo": ("largo", NEGRO, 1), "corto": ("corto", NEGRO, 2), "colitas": ("colitas", CAFE, 0),
    "chongo": ("chongo", NEGRO, 1), "gorra": ("gorra", NEGRO, 1), "castano": ("largo", CASTANO, 0),
    "chino": ("chino", NEGRO, 2), "calvo": ("calvo", CANAS, 1), "sombrero": ("sombrero", NEGRO, 2),
    "nino": ("corto", NEGRO, 2), "afro": ("afro", "#221813", 3), "canas": ("canas", CANAS, 1), "trenza": ("trenza", NEGRO, 3),
}
CHICOS = {"colitas", "nino"}

def persona(variante, ropa, rayas=None, traje=False, mira=(0, 0), botella=0, trago="cheve", ala=1.0):
    """mira: giro y levantada de la cabeza, en radianes.
    botella: 0 para comer en la mesa; 1 o -1 es la mano (x local) que detiene la cheve, sin mesa:
    los brazos bajan a las rodillas y se asoman las piernas completas. trago: "cheve" o "michelada".
    ala: radio del ala del sombrero, en fraccion del normal (en la rueda se achica para no tapar al de atras)."""
    tipo, pelo, tono = GENTE[variante]; o = []
    piel = mat(PIEL[tono], rug=0.48, sss=0.12); tela = mat(ropa, rug=0.85, bump=0.12, escala=180, rayas=rayas)
    mp = mat(pelo, rug=0.42, bump=0.16, escala=70)
    cz = 1.145; R = 0.152
    # torso y mangas
    t = [(0, -0.01, 0.60, 0.165, 1.0, 0.82, 0.9), (0, -0.01, 0.74, 0.168, 1.04, 0.8, 1), (0, -0.005, 0.86, 0.15, 1.12, 0.78, 0.8)]
    largo = traje
    for s in (-1, 1):
        hombro, codo, mano = (s * 0.165, 0.0, 0.90), (s * 0.275, 0.10, 0.755), (s * 0.15, 0.375, 0.785)
        if botella:   # sin mesa: el codo baja y la mano descansa sobre la rodilla
            codo, mano = ((s * 0.235, 0.0, 0.71), (s * 0.165, 0.255, 0.595)) if s == botella else ((s * 0.23, 0.05, 0.69), (s * 0.12, 0.22, 0.615))   # la de la cheve, codo doblado y la mano junto a la rodilla
        t += tramo(hombro, codo, 0.072, 0.061)
        if largo: t += tramo(codo, Vector(codo).lerp(Vector(mano), 0.86), 0.06, 0.047)
        o.append(masa(tramo(codo, mano, 0.046, 0.036) + [(mano[0], mano[1] + 0.02, mano[2], 0.046, 0.95, 1.2, 0.72), (mano[0] - s * 0.035, mano[1] + 0.015, mano[2] + 0.005, 0.02, 1, 1.5, 1)], piel, 0.009, 4))
    o.append(masa(t, tela, 0.013, 8))
    o.append(masa([(0, 0, 0.94, 0.075, 1, .9, 1), (0, 0.005, 1.02, 0.056)], piel, 0.012, 3))  # cuello
    if traje:
        o.append(masa([(0, 0.095, 0.86, 0.045, 0.75, 0.6, 1.5), (0, 0.085, 0.94, 0.04, 0.9, 0.7, 0.8)], mat("#F6F1E7", 0.8), 0.009, 2))
    # piernas, solo lo que se asoma antes del mantel
    pant = mat("#2F3E57" if not traje else "#23262E", 0.9, bump=0.1, escala=200)
    o.append(masa(tramo((-0.09, -0.03, 0.515), (-0.1, 0.25, 0.515), 0.085, 0.07) + tramo((0.09, -0.03, 0.515), (0.1, 0.25, 0.515), 0.085, 0.07), pant, 0.014, 5))
    if botella:   # sin mesa se ven las espinillas, los tenis y lo que trae en la mano
        o.append(masa(sum((tramo((s * 0.1, 0.26, 0.49), (s * 0.115, 0.31, 0.09), 0.066, 0.046) for s in (-1, 1)), []), pant, 0.012, 4))
        o.append(masa([(s * 0.115, 0.345, 0.04, 0.05, 0.95, 1.75, 0.75) for s in (-1, 1)], mat("#26262A" if ropa != "#1F2A3C" else "#E9E4DA", 0.6), 0.01, 3))
        x, y, z = botella * 0.135, 0.275, 0.548   # el vaso o la cheve, apoyado en la rodilla y agarrado por un lado
        if variante in CHICOS: o.append(grupo(vaso("#F28C1E", 0.1, False), (x, y, z)))   # los chicos con refresco
        elif trago == "michelada": o.append(grupo(vaso_chile("#8E2F16"), (x, y, z)))
        else: o.append(grupo(cheve(0.215), (x, y, z)))
    # cabeza
    n0 = len(o)
    c = Vector((0, 0.025, cz))
    cab = [(*c, R, 0.96, 1.0, 1.03)]
    cab += [(s * R * 0.97, c.y - 0.005, cz - 0.01, 0.034, 0.55, 1, 1.15) for s in (-1, 1)]
    cab += [(0, c.y + R * 1.0, cz - 0.015, 0.024, 0.85, 0.9, 0.95)]
    o.append(masa(cab, piel, 0.0085, 3))
    ojo = mat("#1A1210", 0.2)
    for s in (-1, 1):
        o.append(bola((s * 0.054, c.y + R * 0.925, cz + 0.022), 0.0165, ojo, (0.8, 0.55, 1.15)))
        o.append(bola((s * 0.088, c.y + R * 0.80, cz - 0.03), 0.024, mat("#E5846B" if tono < 2 else "#A8553E", 0.7), (1, 0.45, 0.7), (0, 0, -s * 0.65)))
    o.append(tubo([(-0.034, c.y + R * 0.93, cz - 0.052), (0, c.y + R * 0.945, cz - 0.066), (0.034, c.y + R * 0.93, cz - 0.052)], 0.0052, mat("#7A2E25", 0.5)))
    # pelo
    gorro = [(0, c.y - 0.022, cz + 0.026, R * 1.06, 1.0, 1.0, 1.0)]
    if tipo == "corto":
        o.append(masa(gorro + [(x, c.y + 0.085, cz + 0.115, 0.052) for x in (-0.06, 0, 0.05)], mp, 0.0095, 4))
    elif tipo == "largo":
        g = gorro + [(s * 0.1, c.y - 0.03, cz - 0.05, 0.075, 0.8, 1.1, 1.5) for s in (-1, 1)]
        g += tramo((0, c.y - 0.105, cz), (0, c.y - 0.13, cz - 0.30), 0.12, 0.085) + tramo((-0.08, c.y - 0.085, cz - 0.05), (-0.09, c.y - 0.11, cz - 0.28), 0.075, 0.05) + tramo((0.08, c.y - 0.085, cz - 0.05), (0.09, c.y - 0.11, cz - 0.28), 0.075, 0.05)
        g += [(x, c.y + 0.075, cz + 0.118, 0.05) for x in (-0.07, 0.07)]
        o.append(masa(g, mp, 0.0105, 5))
    elif tipo == "chongo":
        o.append(masa(gorro + [(0, c.y - 0.075, cz + 0.175, 0.078), (0, c.y + 0.07, cz + 0.115, 0.06, 1.6, 0.8, 0.7)], mp, 0.0095, 4))
        o.append(tubo([(0.05 * math.cos(a), c.y - 0.062 + 0.05 * math.sin(a), cz + 0.135) for a in [i * TAU / 8 for i in range(8)]], 0.012, mat("#E0457B", 0.5), True))
    elif tipo == "colitas":
        o.append(masa(gorro + [(0, c.y + 0.075, cz + 0.112, 0.055, 1.7, 0.8, 0.7)], mp, 0.0095, 4))
        for s in (-1, 1):
            o.append(masa(tramo((s * 0.165, c.y - 0.03, cz + 0.055), (s * 0.235, c.y - 0.05, cz - 0.095), 0.05, 0.028) + [(s * 0.205, c.y - 0.04, cz - 0.01, 0.058)], mp, 0.009, 3))
            o.append(bola((s * 0.158, c.y - 0.03, cz + 0.065), 0.027, mat("#FFD24D", 0.4)))
    elif tipo in ("chino", "afro"):
        rnd = random.Random(7); k = 1.0 if tipo == "chino" else 1.2; g = list(gorro)
        for i in range(90):
            z = 1 - 1.25 * i / 90; a = i * 2.39996; q = math.sqrt(max(0, 1 - z * z)); v = Vector((q * math.cos(a), q * math.sin(a), z))
            if v.y > 0.45 and v.z < 0.5: continue
            p = Vector((0, c.y - 0.018, cz + 0.026)) + v * R * k; g.append((*p, (0.036 if tipo == "chino" else 0.044) * rnd.uniform(0.85, 1.15)))
        o.append(masa(g, mp, 0.0085, 1))
    elif tipo == "calvo":
        g = [(R * 1.02 * math.cos(a), c.y - 0.015 + R * 0.98 * math.sin(a), cz - 0.005, 0.042, 1, 1, 1.25) for a in [math.radians(x) for x in range(170, 371, 10)]]
        o.append(masa(g, mp, 0.009, 3))
        o.append(masa(tramo((-0.045, c.y + R * 0.99, cz - 0.037), (0.045, c.y + R * 0.99, cz - 0.037), 0.017, 0.017), mp, 0.006, 1))
    elif tipo == "canas":
        o.append(masa(gorro + [(0.1 * math.cos(a), c.y - 0.03 + 0.1 * math.sin(a), cz + 0.085, 0.062) for a in [i * TAU / 9 for i in range(9)]] + [(s * 0.135, c.y - 0.02, cz - 0.04, 0.05) for s in (-1, 1)], mp, 0.0095, 3))
        for s in (-1, 1): o.append(tubo([(s * 0.054 + 0.036 * math.cos(a), c.y + R * 1.02, cz + 0.02 + 0.034 * math.sin(a)) for a in [i * TAU / 10 for i in range(10)]], 0.0042, mat("#8A2E3B", 0.3), True))
    elif tipo == "trenza":
        o.append(masa(gorro + [(0, c.y + 0.075, cz + 0.112, 0.055, 1.7, 0.8, 0.7)], mp, 0.0095, 4))
        o.append(masa([(0.012 * (-1) ** i, c.y - 0.15 - 0.012 * i, cz - 0.02 - 0.052 * i, 0.047 - 0.003 * i) for i in range(6)], mp, 0.0085, 1))
        o.append(bola((0, c.y - 0.222, cz - 0.315), 0.03, mat("#E0457B", 0.5)))
    elif tipo == "gorra":
        o.append(masa([(0, c.y - 0.03, cz - 0.02, R * 1.02)], mp, 0.0095, 2))
        mg = mat("#F3EEE2" if ropa != "#F3EEE2" else "#B3261E", 0.8, bump=0.1, escala=200)
        o.append(masa([(0, c.y - 0.008, cz + 0.045, R * 1.07, 1, 1.02, 0.95)], mg, 0.0095, 2))
        v = torno([(0, 0), (0.118, 0), (0.122, 0.006), (0.118, 0.012), (0, 0.016)], mg); v.scale = (1.0, 1.25, 1); v.location = (0, c.y + 0.105, cz + 0.118); v.rotation_euler = (0.34, 0, 0); o.append(v)
        o.append(bola((0, c.y - 0.008, cz + 0.205), 0.014, mg))
    elif tipo == "sombrero":
        o.append(masa([(0, c.y - 0.03, cz - 0.02, R * 1.02)], mp, 0.0095, 2))
        paja = mat("#E2BE78", 0.8, bump=0.5, escala=110)
        k = (0.305 * ala - 0.15) / 0.155   # solo el ala, la copa queda igual
        s = torno([(0.15 + (r - 0.15) * k if r > 0.15 else r, z) for r, z in [(0.001, 0.15), (0.07, 0.15), (0.108, 0.135), (0.13, 0.09), (0.142, 0.02), (0.15, 0.004), (0.22, 0.0), (0.285, 0.022), (0.305, 0.05), (0.30, 0.055), (0.28, 0.034), (0.22, 0.012), (0.15, 0.016)]], paja)
        s.location = (0, c.y - 0.062, cz + 0.085); s.rotation_euler = (0.50, 0, 0); o.append(s)
        b = torno([(0.139, 0.012), (0.148, 0.014), (0.142, 0.05), (0.133, 0.052)], mat("#A8322B", 0.7)); b.location = s.location; b.rotation_euler = s.rotation_euler; o.append(b)
    Rm = Matrix.Rotation(mira[0], 4, "Z") @ Matrix.Rotation(mira[1], 4, "X"); piv = Vector((0, -0.01, cz - 0.13))
    cabeza = grupo(o[n0:]); cabeza.matrix_world = Matrix.Translation(piv) @ Rm @ Matrix.Translation(-piv); o.append(cabeza)
    g = grupo(o)
    if variante in CHICOS: g.scale = (0.86, 0.86, 0.9); g.location = (0, 0.05, 0.045)
    return [g] + o

# ---------- comida y cosas ----------
def plato(color="#FBF6EC", filo=None, r=0.135):
    m = mat(color, rug=0.16, coat=0.5)
    o = [torno([(0.001, 0.006), (r * 0.62, 0.006), (r * 0.70, 0.010), (r * 0.97, 0.022), (r, 0.024), (r * 0.985, 0.019), (r * 0.68, 0.001), (0.001, 0.0)], m)]
    if filo: o.append(torno([(r * 0.955, 0.0225), (r * 1.003, 0.0262), (r * 1.003, 0.0235), (r * 0.955, 0.0205)], mat(filo, 0.25, metal=0.9)))
    return o

def carne(esc=1.0, semilla=0):
    r = random.Random(semilla); m = mat("#5B2414", 0.42, bump=0.5, escala=70, coat=0.25)
    o = [masa([(-0.045, 0, 0.012, 0.034, 1, 1, .45), (-0.01, 0.012, 0.014, 0.04, 1, 1, .45), (0.032, 0.006, 0.013, 0.036, 1, 1, .45), (0.058, -0.012, 0.011, 0.022, 1, 1, .5)], m, 0.005, 2)]
    o.append(masa([(-0.05 + 0.02 * i, 0.036 + r.uniform(0, 0.008) - abs(i - 3) * 0.004, 0.012, 0.010) for i in range(6)], mat("#F0C9A0", 0.4), 0.004, 1))
    q = mat("#1E0B06", 0.6)
    for i in range(4): o.append(tubo([(-0.045 + i * 0.028, -0.026, 0.029), (-0.035 + i * 0.028, 0.028, 0.0305)], 0.0028, q))
    g = grupo(o, esc=esc); return [g] + o

def limon(corte=True):
    if not corte: return [bola((0, 0, 0.02), 0.024, mat("#5E9E2B", 0.35, bump=0.2, escala=200, coat=.3), (1.12, 1, 0.95))]
    o = [torno([(0.001, 0.0), (0.015, 0.002), (0.0245, 0.012), (0.026, 0.02), (0.0245, 0.0205), (0.001, 0.0205)], mat("#4F8F26", 0.35, coat=.3)), torno([(0.001, 0.0212), (0.0225, 0.0212), (0.0225, 0.02)], mat("#EEF5C9", 0.4))]
    for i in range(8):
        a = i * TAU / 8; o.append(bola((0.0125 * math.cos(a), 0.0125 * math.sin(a), 0.0212), 0.0078, mat("#B9DB55", 0.2, coat=.4), (1.25, 0.62, 0.22), (0, 0, a)))
    return o

def vaso(color="#A3123F", alto=0.105, hielo=True):
    v = vidrio("#EAF4F7", .38); r = 0.04
    o = [torno([(0.001, 0.0), (r * 0.82, 0.0), (r, alto), (r * 0.93, alto), (r * 0.76, 0.008), (0.001, 0.008)], v)]
    o.append(torno([(0.001, 0.009), (r * 0.755, 0.009), (r * 0.90, alto * 0.82), (0.001, alto * 0.82)], mat(color, 0.15, coat=.6)))
    if hielo:
        for i, (x, y, g) in enumerate([(-0.011, 0.006, 0.4), (0.013, -0.006, 1.1)]): o.append(caja((x, y, alto * 0.83), (0.019, 0.019, 0.016), mat("#F2FAFF", 0.1, coat=.6), 0.004, (0.25, 0.2, g)))
    return o

def asador():
    h = mat("#25282A", 0.45, metal=0.5, bump=0.1, escala=80); L, W = 0.62, 0.30; o = []
    o.append(caja((0, 0, 0.018), (L, W, 0.02), h, 0.006))
    for s in (-1, 1):
        o.append(caja((0, s * W / 2, 0.055), (L, 0.016, 0.09), h, 0.006)); o.append(caja((s * L / 2, 0, 0.055), (0.016, W, 0.09), h, 0.006))
        o.append(tubo([(s * (L / 2), -0.06, 0.07), (s * (L / 2 + 0.05), -0.05, 0.075), (s * (L / 2 + 0.05), 0.05, 0.075), (s * (L / 2), 0.06, 0.07)], 0.01, mat("#B98A52", 0.5)))
    rnd = random.Random(3)
    for i in range(110):
        x, y = rnd.uniform(-L / 2 + .03, L / 2 - .03), rnd.uniform(-W / 2 + .03, W / 2 - .03)
        viva = rnd.random() < 0.55
        o.append(bola((x, y, 0.036 + rnd.uniform(0, .012)), rnd.uniform(0.013, 0.022), mat(rnd.choice(["#FF6A1A", "#FF3D0A", "#FF8A2B"]), 0.8, emite=rnd.choice([2.5, 4.5, 7])) if viva else mat("#2A211D", 0.95, bump=.6), (1, 1.1, .8), (rnd.random(), rnd.random(), rnd.random()), 12))
    rej = mat("#9A9C9C", 0.3, metal=0.9)
    for i in range(23): x = -L / 2 + 0.02 + i * (L - 0.04) / 22; o.append(tubo([(x, -W / 2 + .004, 0.094), (x, W / 2 - .004, 0.094)], 0.0032, rej, suave=False))
    for p, g, e, s in [((-0.2, 0.03, 0.095), 0.25, 1.5, 1), ((-0.03, -0.035, 0.095), -0.5, 1.5, 2), ((0.16, 0.045, 0.095), 0.15, 1.45, 3)]:
        c = carne(e, s); c[0].location = p; c[0].rotation_euler = (0, 0, g); o.append(c[0])
    for i in range(5):  # cebollitas
        x = -0.26 + i * 0.022; o += [bola((0.22 + i * 0.012, -0.10 + i * 0.012, 0.103), 0.014, mat("#F7F3E4", 0.3, coat=.3)), tubo([(0.22 + i * 0.012, -0.10 + i * 0.012, 0.103), (0.15 + i * 0.012, -0.118 + i * 0.011, 0.103), (0.09 + i * 0.015, -0.112 + i * 0.01, 0.104)], 0.0055, mat("#5E9A3A", 0.5))]
    for i in range(2): o.append(elote((-0.22 + i * 0.1, -0.095 + i * .012, 0.115), 0.15 - i * .1))
    g = grupo([x for x in o]); return [g] + o

def elote(p, giro):
    o = []; a, b = mat("#F2C23E", 0.4, coat=.2), mat("#D9962A", 0.5)
    for i in range(13):
        x = -0.06 + i * 0.01; r = 0.0195 * math.sqrt(max(0.05, 1 - (abs(x) / 0.072) ** 3))
        for j in range(10): q = j * TAU / 10 + (i % 2) * .3; o.append(bola((x, r * math.cos(q), r * math.sin(q)), 0.0063, a if (i * 3 + j) % 7 else b, seg=10))
    o.append(bola((0, 0, 0), 0.0185, b, (3.5, 1, 1)))
    return grupo(o, p, giro)

def molcajete():
    m = mat("#3B3D3D", 0.95, bump=1.0, escala=120)
    o = [torno([(0.001, 0.015), (0.05, 0.016), (0.075, 0.04), (0.085, 0.075), (0.078, 0.077), (0.066, 0.05), (0.001, 0.04)], m), torno([(0.001, 0.06), (0.04, 0.0615), (0.0715, 0.058)], mat("#B3231A", 0.25, bump=0.8, escala=90, coat=.4))]
    r = random.Random(5)
    for i in range(16): a, q = r.uniform(0, TAU), r.uniform(0, 0.055); o.append(bola((q * math.cos(a), q * math.sin(a), 0.062), r.uniform(.003, .006), mat(r.choice(["#4E9A3A", "#F3ECDC", "#F3ECDC"]), .4), (1.4, .8, .5), (0, 0, a)))
    return o

def pastel():
    o = []; crema, rosa = mat("#FFF3E2", 0.55, sss=.1), mat("#EE7FA4", 0.5, sss=.1)
    o.append(torno([(0.001, 0.0), (0.2, 0.0), (0.205, 0.008), (0.2, 0.012), (0.001, 0.012)], mat("#FFFFFF", .15, coat=.5)))
    o.append(torno([(0.001, 0.012), (0.165, 0.012), (0.17, 0.02), (0.17, 0.10), (0.16, 0.112), (0.001, 0.112)], rosa))
    o.append(torno([(0.001, 0.112), (0.105, 0.112), (0.11, 0.118), (0.11, 0.185), (0.10, 0.197), (0.001, 0.197)], crema))
    for n, r, z, g, m in [(26, 0.17, 0.02, .015, crema), (24, 0.158, 0.114, .0135, crema), (18, 0.11, 0.12, .012, rosa), (16, 0.097, 0.199, .012, rosa)]:
        for i in range(n): a = i * TAU / n; o.append(bola((r * math.cos(a), r * math.sin(a), z), g, m, (1, 1, .9), seg=16))
    for i in range(7): a = i * TAU / 7; o += [bola((0.135 * math.cos(a), 0.135 * math.sin(a), 0.124), 0.017, mat("#B5122B", 0.2, coat=.6)), tubo([(0.135 * math.cos(a), 0.135 * math.sin(a), 0.138), (0.145 * math.cos(a), 0.145 * math.sin(a), 0.16)], 0.0016, mat("#4C6B2A", .6))]
    for i in range(6):
        a = i * TAU / 6 + .3; x, y = 0.055 * math.cos(a), 0.055 * math.sin(a)
        o += [tubo([(x, y, 0.197), (x, y, 0.262)], 0.0055, mat(["#2F7FD1", "#FFC42E", "#FFFFFF"][i % 3], .4)), bola((x, y, 0.28), 0.0085, mat("#FFC25A", .5, emite=26), (1, 1, 2.1), seg=16)]
    return o

def rebanada():
    o = []
    for z, m in [(0.0, mat("#EE7FA4", .5)), (0.016, mat("#FFF3E2", .6)), (0.032, mat("#F3C98B", .8)), (0.048, mat("#EE7FA4", .5))]:
        bm = bmesh.new(); v = [bm.verts.new(p) for p in [(-0.05, -0.028, z), (-0.05, 0.028, z), (0.055, 0, z)]]; f = bm.faces.new(v); e = bmesh.ops.extrude_face_region(bm, geom=[f]); bmesh.ops.translate(bm, verts=[x for x in e["geom"] if isinstance(x, bmesh.types.BMVert)], vec=(0, 0, 0.0155)); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        o.append(obj(bm, "reb", m, False))
    o.append(bola((-0.03, 0, 0.074), 0.014, mat("#B5122B", .2, coat=.6)))
    g = grupo(o, (0, 0, 0.01), 0.5, 1.15); return [g] + o

def totopos(r=0.12):
    o = [torno([(0.001, 0.004), (r * .7, 0.004), (r, 0.05), (r * .96, 0.052), (r * .66, 0.012), (0.001, 0.012)], mat("#A86A33", .6, bump=.6, escala=90))]
    rnd = random.Random(2)
    for i in range(42):
        bm = bmesh.new(); v = [bm.verts.new((0.04 * math.cos(a), 0.04 * math.sin(a), 0.006 * math.sin(3 * a))) for a in (0, TAU / 3, 2 * TAU / 3)]; bm.faces.new(v)
        x = obj(bm, "t", mat(rnd.choice(["#F0B945", "#E5A233", "#F6C75C"]), .6, bump=.3)); a, q = rnd.uniform(0, TAU), rnd.uniform(0, r * .78); x.location = (q * math.cos(a), q * math.sin(a), 0.03 + (r * .78 - q) * .35); x.rotation_euler = (rnd.uniform(-.6, .6), rnd.uniform(-.6, .6), rnd.uniform(0, TAU))
        m = x.modifiers.new("s", "SOLIDIFY"); m.thickness = 0.004; o.append(x)
    return o

def taco():
    o = [torno([(0.001, 0.0), (0.066, 0.0), (0.068, 0.003), (0.001, 0.005)], mat("#EFCF8E", .75, bump=.5, escala=60))]; r = random.Random(4)
    for i in range(26): o.append(bola((r.uniform(-.04, .04), r.uniform(-.018, .018), 0.011 + r.uniform(0, .008)), r.uniform(.006, .011), mat(r.choice(["#6B2C18", "#7C3820", "#52200F"]), .5, coat=.2), (1.3, 1, .8), (0, 0, r.random() * 3), 12))
    for i in range(14): o.append(bola((r.uniform(-.04, .04), r.uniform(-.016, .016), 0.025), r.uniform(.003, .005), mat(r.choice(["#F7F3E6", "#4E9A3A"]), .4), (1.3, 1, .6), seg=8))
    return o

def jarra():
    """Jarra de agua de jamaica, para las fiestas de dia que no son carne asada."""
    v = vidrio("#EAF4F7", .10); r = random.Random(7)
    o = [torno([(0.001, 0.0), (.07, 0.0), (.092, .05), (.086, .13), (.066, .19), (.076, .235), (.070, .235), (.060, .19), (.080, .13), (.086, .05), (.064, .010), (0.001, .010)], v)]
    o.append(torno([(0.001, .012), (.063, .012), (.085, .05), (.079, .13), (.066, .172), (0.001, .172)], mat("#A3123F", .12, coat=.8)))
    o.append(tubo([(.072, 0, .205), (.135, 0, .20), (.15, 0, .13), (.088, 0, .07)], .010, v))
    for i in range(7): a = r.uniform(0, TAU); o.append(caja((.036 * math.cos(a), .036 * math.sin(a), .172), (.026, .026, .02), mat("#F2FAFF", .1, coat=.6), .005, (.25, .2, a)))
    return o

def tabla_tacos():
    """Tabla larga con tacos, limones y guacamole."""
    m = mat("#B57A43", .6, bump=.4, escala=40); r = random.Random(11)
    o = [caja((0, 0, .014), (.30, .74, .022), m, .012)]
    for i in range(5):
        for j, x in enumerate((-.072, .072)): o.append(grupo(taco(), (x, -.29 + i * .118 + (.03 if j else 0), .027), r.uniform(-.5, .5), .98))
    for x, y in ((0, -.31), (.0, -.19), (0, .31), (.11, .33)): o.append(grupo(limon(), (x, y, .026), r.random() * 6, .9))
    return o

def guacamole():
    o = [torno([(0.001, 0.002), (.05, .002), (.088, .05), (.084, .052), (.046, .01), (0.001, .01)], mat("#2F6F73", .35, bump=.2, coat=.5))]; r = random.Random(13)
    o.append(masa([(.05 * math.cos(a), .05 * math.sin(a), .036, .03, 1, 1, .5) for a in (0, 1.05, 2.1, 3.14, 4.2, 5.25)] + [(0, 0, .042, .036, 1, 1, .5)], mat("#8FB03E", .55, bump=.6, escala=70), .005, 2))
    for i in range(12): a, q = r.uniform(0, TAU), r.uniform(0, .055); o.append(bola((q * math.cos(a), q * math.sin(a), .056), r.uniform(.004, .007), mat(r.choice(["#C8321F", "#F3ECDC", "#4E7F2A"]), .4), (1.4, .8, .5), (0, 0, a), 10))
    return o

def vela_larga():
    o = [torno([(0.001, 0), (0.035, 0), (0.037, 0.005), (0.014, 0.014), (0.010, 0.04), (0.017, 0.055), (0.001, 0.055)], mat("#C79A4B", .25, metal=.9)), tubo([(0, 0, 0.05), (0, 0, 0.27)], 0.0105, mat("#F8F1E2", .5, sss=.3))]
    o.append(bola((0, 0, 0.293), 0.0105, mat("#FFC870", .5, emite=30), (1, 1, 2.2), seg=16)); return o

def copa_vino():
    v = vidrio("#FFF6EA", .34)
    return [torno([(0.001, 0.002), (0.034, 0.0), (0.034, 0.003), (0.005, 0.008), (0.0038, 0.07), (0.012, 0.082), (0.034, 0.115), (0.036, 0.14), (0.029, 0.18), (0.0275, 0.18), (0.0345, 0.14), (0.0325, 0.116), (0.001, 0.086)], v), torno([(0.001, 0.087), (0.0315, 0.117), (0.0335, 0.128), (0.001, 0.128)], mat("#8E1530", .1, coat=.8))]

def cubiertos():
    m = mat("#D8B066", .22, metal=.95)
    return [tubo([(-0.175, -0.08, 0.004), (-0.175, 0.03, 0.006), (-0.175, 0.08, 0.005)], 0.0042, m), bola((-0.175, 0.085, 0.006), 0.013, m, (.8, 1.9, .25)), tubo([(0.175, -0.08, 0.004), (0.175, 0.02, 0.005)], 0.0046, m), bola((0.175, 0.06, 0.005), 0.012, m, (.55, 4.2, .22))]

def guirnalda(largo, semilla=1):
    r = random.Random(semilla); o = []; n = int(largo / 0.014); ms = [mat(c, .6) for c in ("#5F7F63", "#7B9A7A", "#4A6A52", "#93AB8C")]
    for i in range(n):
        y = -largo / 2 + i * largo / n; a = r.uniform(0, TAU)
        o.append(bola((r.uniform(-.055, .055), y, r.uniform(.008, .04)), .028, r.choice(ms), (1, .5, .12), (r.uniform(-.5, .5), r.uniform(-.5, .5), a), 12))
    return o

def flor(color="#F4E3D3", r=0.05):
    o = []; m = mat(color, .7, sss=.15)
    for k, (n, q, z, t, inc) in enumerate([(7, .9, .012, .5, .35), (6, .62, .024, .42, .7), (5, .34, .033, .34, 1.05)]):
        for i in range(n): a = i * TAU / n + k * .4; o.append(bola((r * q * math.cos(a), r * q * math.sin(a), z), r * t, m, (1, .95, .22), (0, -inc, a), 16))
    o.append(bola((0, 0, .04), r * .2, m)); return o

def foco():
    return [bola((0, 0, 0), .035, mat("#FFD58A", .3, emite=18), (1, 1, 1.15)), torno([(0.001, .07), (.014, .07), (.014, .035), (.001, .035)], mat("#20201F", .5))]


def ponche():
    """Olla de barro con ponche y fruta, para las fiestas que no son cumpleanos."""
    b = mat("#A8512E", .55, bump=.35, escala=50); r = random.Random(6)
    o = [torno([(0.001, 0), (.11, 0), (.165, .05), (.175, .10), (.155, .15), (.17, .17), (.16, .175), (.142, .15), (.142, .12), (0.001, .12)], b), torno([(0.001, .148), (.146, .148), (.146, .14)], mat("#8E2A1C", .08, coat=1))]
    for s in (-1, 1): o.append(tubo([(s * .165, -.04, .12), (s * .215, -.03, .13), (s * .215, .03, .13), (s * .165, .04, .12)], .014, b))
    for i in range(22):
        a, q = r.uniform(0, TAU), .125 * math.sqrt(r.random())
        o.append(bola((q * math.cos(a), q * math.sin(a), .149), r.uniform(.012, .021), mat(r.choice(["#F0A43A", "#E9C46A", "#C8442E", "#F3D9A0", "#D97A2B"]), .3, coat=.5), (1, 1, .5), (0, 0, a), 14))
    o.append(tubo([(.03, .02, .15), (.12, .09, .2), (.2, .15, .25)], .008, mat("#7A4A28", .6)))
    return o


# ---------- la peda en la cochera ----------
def lamina(ancho=1.45, alto=2.0, color="#D8D2C4"):
    """Hoja de porton de lamina acanalada con su marco. Va de x=0 a x=ancho, de frente hacia -Y."""
    bm = bmesh.new(); n = int(ancho / 0.008); filas = []
    for k in range(2):
        z = 0.04 + k * (alto - 0.08); fila = []
        for i in range(n + 1):
            x = i * ancho / n; s = math.sin(x * TAU / 0.076); y = 0.011 * max(-1, min(1, s * 1.6))
            fila.append(bm.verts.new((x, y, z)))
        filas.append(fila)
    for i in range(n): bm.faces.new((filas[0][i], filas[0][i + 1], filas[1][i + 1], filas[1][i]))
    m = mat(color, 0.45, bump=0.25, escala=25, metal=0.35); o = [obj(bm, "lamina", m, True)]
    marco = mat("#3B3E40", 0.5, metal=0.5)
    for p, d in (((ancho / 2, 0, 0.02), (ancho, 0.04, 0.04)), ((ancho / 2, 0, alto - 0.02), (ancho, 0.04, 0.04)), ((0.02, 0, alto / 2), (0.04, 0.04, alto)), ((ancho - 0.02, 0, alto / 2), (0.04, 0.04, alto)), ((ancho / 2, 0, alto * 0.48), (ancho, 0.035, 0.035))):
        o.append(caja(p, d, marco, 0.004))
    o.append(caja((ancho - 0.09, -0.03, alto * 0.48), (0.03, 0.05, 0.16), mat("#9A9C9C", 0.3, metal=0.9), 0.004))   # pasador
    return o

def hielera(color="#2A5FCC", tapa="#3576E6", asa="#F2EEE6", semilla=5, tapa_en=None):
    """Hielera grande y abierta, con hielo y cheves sin etiqueta. Frente hacia -Y; la tapa queda parada atras,
    o, con tapa_en=(x, y, giro), tirada en el piso boca arriba en ese punto (relativo a la hielera)."""
    L, W, H = 0.74, 0.48, 0.42; c = mat(color, 0.35, coat=0.35); t = mat(tapa, 0.4, coat=0.3); b = mat(asa, 0.4, coat=0.3)
    forro = mat("#A9B8C2", 0.55, bump=0.15, escala=40); r = random.Random(semilla); g = 0.035
    o = [caja((0, 0, (H - 0.05) / 2), (L, W, H - 0.05), c, 0.035)]
    for p, d in (((0, -W / 2 + g / 2, H - 0.03), (L, g, 0.06)), ((0, W / 2 - g / 2, H - 0.03), (L, g, 0.06)), ((-L / 2 + g / 2, 0, H - 0.03), (g, W, 0.06)), ((L / 2 - g / 2, 0, H - 0.03), (g, W, 0.06))):
        o.append(caja(p, d, b, 0.01))   # orilla blanca de la boca
    o.append(caja((0, 0, H - 0.07), (L - 2 * g, W - 2 * g, 0.01), forro, 0))
    o.append(caja((0, -W / 2 - 0.004, H * 0.40), (L * 0.84, 0.01, 0.022), b, 0.004))   # raya blanca al frente
    for s in (-1, 1): o.append(caja((s * (L / 2 + 0.014), 0, H * 0.66), (0.04, W * 0.5, 0.05), b, 0.012))   # asas
    # la tapa, abierta y recargada hacia atras, con costillas para que se lea como tapa
    adentro = mat("#1F4796", 0.5, coat=0.2)   # el forro de la tapa, azul oscuro: claro y liso parecia una pantalla
    tp = [caja((0, -(W + 0.02) / 2, 0.03), (L + 0.02, W + 0.02, 0.06), t, 0.025), caja((0, -(W + 0.02) / 2, -0.002), (L - 0.08, W - 0.08, 0.008), adentro, 0.003)]
    for yy in (-0.13, -0.25, -0.37): tp.append(caja((0, yy, -0.009), (L - 0.16, 0.026, 0.012), t, 0.005))   # costillas
    tp.append(tubo([(-0.14, -(W + 0.02) / 2, 0.062), (0, -(W + 0.02) / 2, 0.085), (0.14, -(W + 0.02) / 2, 0.062)], 0.012, b))
    if tapa_en: tg = grupo(tp, (tapa_en[0], tapa_en[1], 0.006), tapa_en[2])
    else: tg = grupo(tp, (0, W / 2 + 0.01, H)); tg.rotation_euler = (-math.radians(97), 0, 0)
    o.append(tg)
    hielo = mat("#E4F3FA", 0.12, coat=0.7)
    for i in range(260):
        x, y = r.uniform(-L / 2 + 0.05, L / 2 - 0.05), r.uniform(-W / 2 + 0.05, W / 2 - 0.05)
        o.append(caja((x, y, H - 0.05 + r.uniform(0, 0.04)), (0.026, 0.024, 0.02), hielo, 0.006, (r.uniform(-.5, .5), r.uniform(-.5, .5), r.uniform(0, 6))))
    for i, (x, y) in enumerate([(-0.25, -0.1), (-0.12, 0.08), (0.0, -0.09), (0.13, 0.07), (0.26, -0.07), (-0.24, 0.12), (0.06, 0.13), (0.2, 0.14), (-0.06, -0.14), (0.27, 0.12), (-0.1, 0.0)]):
        e = grupo(cheve(tapa=r.choice(["#D9B44A", "#C9CDD1", "#D9B44A"])), (x, y, H - 0.15 + r.uniform(0, 0.04)))
        a = r.uniform(0, 6); e.rotation_euler = (0.38 * math.sin(a), 0.38 * math.cos(a), r.random() * 6); o.append(e)
    return o

def bocina(color="#1C1D20"):
    """Bocina de fiesta, de pie. Frente hacia -Y."""
    W, D, H = 0.38, 0.30, 0.62; c = mat(color, 0.55, bump=0.2, escala=120); o = [caja((0, 0, H / 2), (W, D, H), c, 0.03)]
    cono = mat("#2B2D31", 0.7, bump=0.3, escala=200)
    for z, r in ((0.22, 0.15), (0.49, 0.06)):
        aro = mat("#F29A2E", 0.35, emite=1.5) if r > .1 else mat("#55585E", 0.4, metal=.6)
        d = torno([(0.001, 0.012), (r * 0.25, 0.008), (r * 0.9, 0.0), (r, 0.0), (r, -0.004), (0.001, -0.004)], cono); d.rotation_euler = (math.pi / 2, 0, 0); d.location = (0, -D / 2 - 0.002, z); o.append(d)
        o.append(tubo([(r * 1.02 * math.cos(a), -D / 2 - 0.006, z + r * 1.02 * math.sin(a)) for a in [i * TAU / 24 for i in range(24)]], 0.008, aro, True))
    o.append(caja((0, 0, H + 0.012), (0.2, 0.05, 0.025), mat("#3A3C40", 0.5), 0.008))   # asa
    return o

def cheve(alto=0.23, tapa="#D9B44A"):
    """Botella de cerveza sin etiqueta, ambar."""
    v = mat("#9A5A0C", 0.05, coat=1.0, trans=0.7)
    o = [torno([(0.001, 0), (0.029, 0), (0.031, 0.006), (0.031, alto * 0.55), (0.024, alto * 0.66), (0.0125, alto * 0.75), (0.012, alto * 0.95), (0.0135, alto * 0.965), (0.001, alto * 0.965)], v, 32)]
    o.append(torno([(0.001, alto * 0.965), (0.0145, alto * 0.962), (0.0148, alto * 0.985), (0.012, alto), (0.001, alto)], mat(tapa, 0.3, metal=0.85), 24))
    return o

def cacahuates(r=0.085, semilla=9):
    o = [torno([(0.001, 0.002), (r * .6, 0.002), (r, 0.042), (r * .96, 0.044), (r * .58, 0.01), (0.001, 0.01)], mat("#B5502E", .55, bump=.3, escala=60, coat=.3))]
    rnd = random.Random(semilla)
    for i in range(46):
        a, q = rnd.uniform(0, TAU), rnd.uniform(0, r * .75)
        o.append(bola((q * math.cos(a), q * math.sin(a), 0.028 + (r * .75 - q) * .3), 0.0085, mat(rnd.choice(["#C98E4E", "#B8743A", "#8E3B22", "#D9A766"]), .5, bump=.3), (1.45, 1, .85), (0, 0, a), 10))
    return o

def vaso_chile(color="#C46A1C"):
    """Vaso con escarchado de chile en la orilla."""
    o = vaso(color, 0.11); r = 0.0405; chile = mat("#B3261E", 0.85, bump=0.8, escala=400)
    o.append(tubo([(r * math.cos(a), r * math.sin(a), 0.104) for a in [i * TAU / 24 for i in range(24)]], 0.0065, chile, True))
    o.append(grupo(limon(), (0.03, 0.022, 0.095), 0.6, 0.75))
    return o

def botana(semilla=0):
    """Totopos y cacahuates sueltos para el plato."""
    rnd = random.Random(semilla); o = []
    for i in range(6):
        bm = bmesh.new(); v = [bm.verts.new((0.032 * math.cos(a), 0.032 * math.sin(a), 0.003 * math.sin(3 * a))) for a in (0, TAU / 3, 2 * TAU / 3)]; bm.faces.new(v)
        x = obj(bm, "t", mat(rnd.choice(["#F0B945", "#E5A233", "#F6C75C"]), .6, bump=.3)); a, q = rnd.uniform(0, TAU), rnd.uniform(0, .05); x.location = (q * math.cos(a) - 0.015, q * math.sin(a), 0.014 + i * 0.003); x.rotation_euler = (rnd.uniform(-.3, .3), rnd.uniform(-.3, .3), rnd.uniform(0, TAU))
        m = x.modifiers.new("s", "SOLIDIFY"); m.thickness = 0.004; o.append(x)
    for i in range(10):
        a, q = rnd.uniform(0, TAU), rnd.uniform(0, .03); o.append(bola((0.045 + q * math.cos(a), -0.03 + q * math.sin(a), 0.016), 0.0085, mat(rnd.choice(["#C98E4E", "#8E3B22", "#D9A766"]), .5, bump=.3), (1.45, 1, .85), (0, 0, a), 10))
    return o

def foco_pelon(cable=1.4):
    """Foco sin pantalla colgado de su cable."""
    return [bola((0, 0, 0), .04, mat("#FFD58A", .2, emite=9), (1, 1, 1.2)), torno([(0.001, .085), (.018, .085), (.02, .05), (.015, .045), (.001, .045)], mat("#2A2A2A", .5)), tubo([(0, 0, .085), (0, 0, .085 + cable)], .005, mat("#1A1A1A", .6))]

def corcholata(color="#D9B44A", rug=0.3):
    """Corcholata ancha y plana, con 21 picos en la orilla y un poco ladeada."""
    o = torno([(0.001, 0.004), (0.0135, 0.004), (0.016, 0.0025), (0.016, 0), (0.0145, 0), (0.0145, 0.0025), (0.001, 0.0025)], mat(color, rug, metal=0.85), 84)
    for v in o.data.vertices:
        r = math.hypot(v.co.x, v.co.y)
        if r > 0.014: f = 1 + 0.09 * math.cos(21 * math.atan2(v.co.y, v.co.x)); v.co.x *= f; v.co.y *= f
    o.location = (0, 0, 0.0015); o.rotation_euler = (0.14, 0.05, 0)
    return [o]
