"""Camara, luz y armado. Uso: blender -b --factory-startup -P escena.py -- <modo> <ambiente> [muestras]"""
import bpy, sys, os, math, random, json
AQUI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, AQUI)
from mathutils import Vector, Matrix
import piezas as P
from piezas import mat, grupo

args = sys.argv[sys.argv.index("--") + 1:]
MODO, AMB = args[0], args[1]; MUESTRAS = int(args[2]) if len(args) > 2 else 48
MODO, _, OTRA = MODO.partition("-")   # la otra comida: "posada" es la noche sin pastel y "tacos", el dia sin asador
VAR = "-" + OTRA if OTRA else ""
SAL = os.path.join(AQUI, "sal", AMB); os.makedirs(SAL, exist_ok=True)

ELEV, GIRO = (math.radians(14), 0.0) if MODO == "bustos" else (math.radians(52), math.radians(5))   # altura de la camara y giro de la mesa en pantalla
PXM = 480 if MODO == "bustos" else 400                                        # pixeles por metro (a 2.35x)
ANCHO, ALTO_MESA, PASO = 0.94, 0.74, 0.60        # mesa y distancia entre lugares
XSILLA = 0.70

sc = bpy.context.scene
def limpiar():
    for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
limpiar()

# ---------- motor ----------
sc.render.engine = "CYCLES"; cy = sc.cycles
pref = bpy.context.preferences.addons["cycles"].preferences
for tipo in ("HIP", "OPTIX", "CUDA", "ONEAPI"):
    try:
        pref.compute_device_type = tipo; pref.get_devices()
        if any(d.type == tipo for d in pref.devices):
            for d in pref.devices: d.use = d.type == tipo
            cy.device = "GPU"; print("MOTOR", tipo); break
    except Exception as e: pass
cy.samples = MUESTRAS; cy.use_denoising = True; cy.use_adaptive_sampling = True; cy.max_bounces = 8; cy.transparent_max_bounces = 12; cy.caustics_refractive = False; cy.caustics_reflective = False
sc.render.film_transparent = True
sc.view_settings.view_transform = "Khronos PBR Neutral" if "Khronos PBR Neutral" in [i.name for i in sc.view_settings.bl_rna.properties["view_transform"].enum_items] else "Standard"
sc.render.image_settings.file_format = "PNG"; sc.render.image_settings.color_mode = "RGBA"; sc.render.resolution_percentage = 100

# ---------- camara ortografica ----------
cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam")); sc.collection.objects.link(cam); sc.camera = cam
cam.data.type = "ORTHO"; cam.data.clip_end = 60
# derecha, arriba y hacia la camara; GIRO inclina la mesa en la pantalla
der = Vector((math.cos(GIRO), math.sin(GIRO), 0)); frente = Vector((math.sin(GIRO), -math.cos(GIRO), 0))
hacia = (frente * math.cos(ELEV) + Vector((0, 0, math.sin(ELEV)))).normalized(); arriba = hacia.cross(der).normalized()
def pantalla(p):
    """Metros en la pantalla (x a la derecha, y hacia arriba) de un punto del mundo."""
    p = Vector(p); return p.dot(der), p.dot(arriba)
def encuadrar(cx, cy_, w, h):
    """Centro en metros de pantalla, tamaño en metros."""
    cam.matrix_world = Matrix.Translation(der * cx + arriba * cy_ + hacia * 20) @ Matrix((der, arriba, hacia)).transposed().to_4x4()
    sc.render.resolution_x, sc.render.resolution_y = round(w * PXM), round(h * PXM)
    cam.data.ortho_scale = max(w, h); cam.data.sensor_fit = "AUTO"
def foto(nombre, cx, cy_, w, h):
    encuadrar(cx, cy_, w, h); sc.render.filepath = os.path.join(SAL, nombre + ".png"); bpy.ops.render.render(write_still=True)

# ---------- luz ----------
def luz(tipo, p, fuerza, color, tam=0.1, hacia_=None):
    d = bpy.data.lights.new("l", tipo); d.energy = fuerza; d.color = P.srgb(color)[:3]
    if tipo == "SUN": d.angle = tam
    elif tipo == "AREA": d.size = tam
    else: d.shadow_soft_size = tam
    o = bpy.data.objects.new("luz", d); sc.collection.objects.link(o); o.location = p
    if hacia_ is not None: o.rotation_euler = (Vector(hacia_) - Vector(p)).to_track_quat("-Z", "Y").to_euler()
    return o
def cielo(color, fuerza):
    w = sc.world or bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True
    b = w.node_tree.nodes["Background"]; b.inputs[0].default_value = P.srgb(color); b.inputs[1].default_value = fuerza
def iluminar():
    if AMB == "dia":
        cielo("#BFD3F2", 0.62); luz("SUN", (-3, 2.2, 3.0), 4.6, "#FFD9A0", 0.035, (0, 0, 0)); luz("AREA", (2.5, -3, 3), 40, "#FFC79A", 3, (0, 1, .7))
    elif AMB == "noche":
        cielo("#4A479C", 0.55)
        for i in range(7): luz("POINT", (-0.95 + 1.9 * (i % 2), -0.5 + i * 0.62, 1.95), 15, "#FFB45E", 0.06)
        luz("POINT", (0, 1.25, 1.12), 4.2, "#FF9A3D", 0.05); luz("AREA", (-3, 4, 4), 55, "#7C7BFF", 3, (0, 1, .7))
    else:
        cielo("#A8958F", 0.62); luz("AREA", (-3.0, 0.6, 2.8), 210, "#FFD9AE", 1.1, (0, 1.2, .7))
        for y in (0.35, 1.0, 1.65, 2.3): luz("POINT", (0.0, y, ALTO_MESA + 0.42), 4.2, "#FFB060", 0.03)
if MODO != "bustos": iluminar()

# ---------- escenario ----------
def piso(atrapa=False, lado=14):
    bpy.ops.mesh.primitive_plane_add(size=lado, location=(0, 1, 0)); o = bpy.context.object
    if atrapa: o.is_shadow_catcher = True; return o
    m = bpy.data.materials.new("piso"); m.use_nodes = True; nt = m.node_tree; b = nt.nodes["Principled BSDF"]; L = nt.links.new
    tc = nt.nodes.new("ShaderNodeTexCoord"); mp = nt.nodes.new("ShaderNodeMapping"); L(tc.outputs["Object"], mp.inputs[0])
    t = nt.nodes.new("ShaderNodeTexBrick"); L(mp.outputs[0], t.inputs["Vector"])
    c = {"dia": ("#C4704C", "#AE5C3C", "#7E4630", .46, .46, 0, .018), "noche": ("#54506F", "#474361", "#2C2944", .5, .5, .5, .016), "gala": ("#5A3A28", "#46291B", "#2B170E", 1.15, .125, .37, .004)}[AMB]
    t.inputs["Color1"].default_value, t.inputs["Color2"].default_value, t.inputs["Mortar"].default_value = (P.srgb(x) for x in c[:3])
    t.inputs["Scale"].default_value = 1; t.inputs["Brick Width"].default_value = c[3]; t.inputs["Row Height"].default_value = c[4]; t.offset = c[5]; t.inputs["Mortar Size"].default_value = c[6] / 2; t.inputs["Mortar Smooth"].default_value = .4; t.inputs["Bias"].default_value = 0
    n = nt.nodes.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = 3.2 if AMB != "gala" else 7; n.inputs["Detail"].default_value = 9; L(tc.outputs["Object"], n.inputs["Vector"])
    mx = nt.nodes.new("ShaderNodeMix"); mx.data_type = "RGBA"; mx.blend_type = "OVERLAY"; mx.inputs[0].default_value = .55; L(t.outputs["Color"], mx.inputs[6]); L(n.outputs["Fac"], mx.inputs[7]); L(mx.outputs[2], b.inputs["Base Color"])
    bp = nt.nodes.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = .5; bp.inputs["Distance"].default_value = .012; bp.invert = True; L(t.outputs["Fac"], bp.inputs["Height"])
    b2 = nt.nodes.new("ShaderNodeBump"); b2.inputs["Strength"].default_value = .12; b2.inputs["Distance"].default_value = .01; n2 = nt.nodes.new("ShaderNodeTexNoise"); n2.inputs["Scale"].default_value = 60; L(n2.outputs["Fac"], b2.inputs["Height"]); L(bp.outputs[0], b2.inputs["Normal"]); L(b2.outputs[0], b.inputs["Normal"])
    b.inputs["Roughness"].default_value = {"dia": .8, "noche": .55, "gala": .35}[AMB]
    o.data.materials.append(m); return o

LARGO = 3.3
def mesa(material):
    """Mesa con mantel que cae y hace ondas. El extremo de abajo esta en y = 0."""
    import bmesh
    bm = bmesh.new(); hw = ANCHO / 2; per = []; n = 360; R = 0.035
    # contorno con esquinas redondas
    w, l = hw - R, LARGO / 2 - R; lados = [((-w, -l - R), (w, -l - R)), ((w + R, -l), (w + R, l)), ((w, l + R), (-w, l + R)), ((-w - R, l), (-w - R, -l))]
    def punto(t):
        tramos = [2 * w, math.pi / 2 * R, 2 * l, math.pi / 2 * R] * 2; tot = sum(tramos); d = t * tot
        esq = [((w, -l), -math.pi / 2), None, None, None]
        pos = [(-w, -l - R), None]; i = 0
        while d > tramos[i]: d -= tramos[i]; i += 1
        u = d / tramos[i]
        if i == 0: return (-w + 2 * w * u, -l - R), (0, -1)
        if i == 2: return (w + R, -l + 2 * l * u), (1, 0)
        if i == 4: return (w - 2 * w * u, l + R), (0, 1)
        if i == 6: return (-w - R, l - 2 * l * u), (-1, 0)
        cx, cy_, a0 = {1: (w, -l, -math.pi / 2), 3: (w, l, 0), 5: (-w, l, math.pi / 2), 7: (-w, -l, math.pi)}[i]; a = a0 + u * math.pi / 2
        return (cx + R * math.cos(a), cy_ + R * math.sin(a)), (math.cos(a), math.sin(a))
    anillos = []; caida = 0.25 if AMB != "gala" else 0.5
    for k in range(13):
        v = k / 12; an = []
        for i in range(n):
            (x, y), (nx, ny) = punto(i / n); s = i / n * 2 * math.pi
            onda = (math.sin(s * 23) * .55 + math.sin(s * 37 + 1.3) * .45) * 0.026 * v ** 1.2; f = 0.004 * (1 - (1 - v) ** 2) + 0.03 * v + onda
            an.append(bm.verts.new((x + nx * f, y + ny * f + LARGO / 2, ALTO_MESA - caida * v - 0.008 * min(1, v * 4))))
        anillos.append(an)
    bm.faces.new(anillos[0])
    for a, b in zip(anillos, anillos[1:]):
        for i in range(n): j = (i + 1) % n; bm.faces.new((a[i], a[j], b[j], b[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    o = P.obj(bm, "mantel", material); o.data.polygons[0].use_smooth = False
    m = o.modifiers.new("b", "BEVEL"); m.width = .006; m.segments = 3; m.limit_method = "ANGLE"; m.angle_limit = .9
    return o

def tela_mantel():
    """Cuadros dentro de la tela, mas una cenefa clara en la orilla."""
    a, b, cen = {"dia": ("#B3261E", "#9C1B17", "#FFF1DA"), "noche": ("#5A2E9E", "#4B2489", "#FFC145"), "gala": ("#EFE5D3", "#E9DECA", "#C79A4B")}[AMB]
    m = mat(a, MANTEL[1], coat=MANTEL[2]).copy(); nt = m.node_tree; bs = nt.nodes["Principled BSDF"]; L = nt.links.new
    tc = nt.nodes.new("ShaderNodeTexCoord"); sp = nt.nodes.new("ShaderNodeSeparateXYZ"); L(tc.outputs["Object"], sp.inputs[0])
    def mate(op, x, y):
        n = nt.nodes.new("ShaderNodeMath"); n.operation = op
        for i, v in enumerate((x, y)):
            if isinstance(v, (int, float)): n.inputs[i].default_value = v
            elif v is not None: L(v, n.inputs[i])
        return n.outputs[0]
    def mezcla(f, c1, c2):
        n = nt.nodes.new("ShaderNodeMix"); n.data_type = "RGBA"; L(f, n.inputs[0])
        for i, c in ((6, c1), (7, c2)):
            if isinstance(c, str): n.inputs[i].default_value = P.srgb(c)
            else: L(c, n.inputs[i])
        return n.outputs[2]
    if AMB == "gala": col = mezcla(mate("MULTIPLY", 0.0, 0.0), a, b)
    elif AMB == "dia":
        fx = mate("LESS_THAN", mate("PINGPONG", mate("ADD", sp.outputs["X"], 5.0), 0.06), 0.03); fy = mate("LESS_THAN", mate("PINGPONG", mate("ADD", sp.outputs["Y"], 5.0), 0.06), 0.03)
        col = mezcla(mate("MULTIPLY", mate("ADD", fx, fy), 0.5), "#C8382D", b)
    else:
        v = nt.nodes.new("ShaderNodeTexVoronoi"); v.inputs["Scale"].default_value = 9; v.inputs["Randomness"].default_value = .35; L(tc.outputs["Object"], v.inputs["Vector"])
        col = mezcla(mate("LESS_THAN", v.outputs["Distance"], .16), a, "#8A5BD6")
    # cenefa: dos lineas en la tela que cae
    z = sp.outputs["Z"]; caida = .25 if AMB != "gala" else .5
    f = mate("MULTIPLY", mate("LESS_THAN", z, ALTO_MESA - caida + .05), mate("GREATER_THAN", z, ALTO_MESA - caida + .018))
    L(mezcla(f, col, cen), bs.inputs["Base Color"]); return m

def sitio(lado, i):
    y = 0.42 + i * PASO
    return {"izq": ((-XSILLA, y, 0), -math.pi / 2), "der": ((XSILLA, y + .0, 0), math.pi / 2), "tu": ((0, -0.30, 0), 0), "libre": ((0.10, -0.56, 0), -0.30)}[lado]

ROPA = {"dia": ["#2F5FA8", "#C8552D", "#E8A33A", "#2E7D6B", "#B4304C", "#E9D9BD", "#5B7F3A", "#7A4B8C", "#F3EEE2", "#37527A", "#A63D2F", "#4C8E9E", "#D97B8E"],
        "noche": ["#E0457B", "#F2B233", "#2BA6A0", "#6C4BC4", "#F26B3A", "#3F6FE0", "#F5E9D6", "#B23AA8", "#37B27C", "#E8485A", "#4A3FA0", "#F08CB0", "#2F8FC4"],
        "gala": ["#1F2A3C", "#5A1F2E", "#24483E", "#22242C", "#C9A98A", "#31404F", "#6B3A45", "#26303A", "#8A7A5C", "#1E3A3A", "#3A2A44", "#2B2F38", "#7A2F3A"]}[AMB]
ORDEN = ["largo", "gorra", "chongo", "chino", "castano", "sombrero", "colitas", "calvo", "afro", "corto", "canas", "nino", "trenza"]
def mirada(k, lado):
    if lado == "tu": return (0.5, -0.05)
    a = (0.95, 0.75, 1.1, 0.85, 1.0)[k % 5]; return ((-a if lado == "izq" else a), 0.30)
def sentado(k, con_silla=True, lado="izq"):
    v = ORDEN[k]
    if AMB == "gala" and v in ("gorra", "sombrero"): v = {"gorra": "corto", "sombrero": "canas"}[v]
    ray = ("#F5EBD8", 9) if k in (3, 9) and AMB != "gala" else None
    p = P.persona(v, ROPA[k], ray, traje=AMB == "gala", mira=mirada(k, lado)); o = [p[0]]
    if con_silla: o += silla()
    return grupo(o)
def silla(): return P.silla_tiffany() if AMB == "gala" else P.silla_plastico("#F7F1E6" if AMB == "dia" else "#F3ECE6")

def en_mesa(o, x, y, giro=0, esc=1): return grupo(o, (x, y, ALTO_MESA), giro, esc)
def servir(x, y, giro, i, vacio=False):
    """Plato y vaso de un lugar. `giro`: hacia donde mira la persona."""
    cosas = P.plato(filo="#C79A4B") if AMB == "gala" else P.plato()
    if not vacio:
        if AMB == "dia":
            if i % 2 and not OTRA: c = P.carne(1.15, i); c[0].location = (-.015, .015, .012); c[0].rotation_euler = (0, 0, .5); cosas.append(c[0]); cosas.append(grupo(P.limon(), (.06, -.045, .016), 0, .9)); cosas.append(grupo([P.elote((0, 0, .03), .4)], (-.02, -.06, 0), 0, .75))
            else: cosas += [grupo(P.taco(), (-.035, .03, .014), .5, .85), grupo(P.taco(), (.04, -.03, .016), -.5, .85)]
        elif AMB == "noche" and not OTRA: cosas.append(P.rebanada()[0])
        elif AMB == "noche": cosas += [grupo(P.taco(), (-.035, .03, .014), .5, .85), grupo(P.taco(), (.04, -.03, .016), -.5, .85)]
        else:   # filete con salsa y verduras: de color fuerte, para distinguirse del plato vacio sobre el mantel claro
            f = P.carne(1.1, i); f[0].location = (-.02, .012, .012); f[0].rotation_euler = (0, 0, .5); cosas.append(f[0])
            for vx, vy in ((.055, .045), (.072, .012), (.06, -.022)): cosas.append(grupo(P.limon(), (vx, vy, .016), vx * 40, .72))
            cosas.append(grupo(P.flor("#B3122F", .022), (-.005, -.065, .018)))
    if AMB == "gala": cosas += P.cubiertos()
    return en_mesa(cosas, x, y, giro)
BEBIDA = {"dia": ["#A3123F", "#E9C88A", "#C86A1E"], "noche": ["#F0527D", "#37B7C9", "#F6C343"], "gala": ["#5A0C1E"] * 3}[AMB]
def bebida(i): return P.copa_vino() if AMB == "gala" else P.vaso(BEBIDA[i % 3])

def centro():
    o = []; r = random.Random(8)
    if AMB == "dia" and OTRA:
        o.append(en_mesa(P.tabla_tacos(), 0.0, 1.30)); o.append(en_mesa(P.jarra(), 0.03, .76, -.5)); o.append(en_mesa(P.totopos(), -0.02, 1.90)); o.append(en_mesa(P.guacamole(), .03, 2.2)); o.append(en_mesa(P.jarra(), -.02, 2.5, 2))
        for x, y in ((-.13, .9), (.15, .9), (.14, 2.02)): o.append(en_mesa(P.limon(r.random() > .3), x, y, r.random() * 6, 1.1))
    elif AMB == "dia":
        a = P.asador(); a[0].location = (0.0, 1.32, ALTO_MESA); a[0].rotation_euler = (0, 0, math.pi / 2); o.append(a[0])
        o.append(en_mesa(P.molcajete(), 0.02, 0.80)); o.append(en_mesa(P.totopos(), -0.02, 1.92)); o.append(en_mesa(P.molcajete(), 0.03, 2.35))
        for x, y in ((.12, .68), (-.11, .9), (.13, .93), (-.13, 1.74), (.15, 1.76), (-.12, 2.15), (.14, 2.2)): o.append(en_mesa(P.limon(r.random() > .3), x, y, r.random() * 6, 1.1))
    elif AMB == "noche":
        o.append(en_mesa(P.ponche() if OTRA else P.pastel(), 0.0, 1.25, .4, 1.18)); o.append(en_mesa(P.totopos(.1), 0.02, .74)); o.append(en_mesa(P.totopos(.1), 0.0, 1.82))
        for i in range(120): c = r.choice(["#FFC42E", "#EE4B7F", "#37B7C9", "#FFFFFF", "#7B5BE0"]); o.append(P.caja((r.uniform(-.42, .42), r.uniform(.08, 3), ALTO_MESA + .004), (.014, .014, .002), mat(c, .5), 0, (0, 0, r.random() * 3)))
    else:
        o.append(en_mesa(P.guirnalda(LARGO - .5), 0, LARGO / 2))
        for i in range(11): o.append(en_mesa(P.flor(["#F4E3D3", "#D98C7E", "#FBF3E6", "#8C2F3A"][i % 4], .05 + .012 * (i % 3)), r.uniform(-.045, .045), .42 + i * .25, r.random(), 1))
        for i in range(6): o.append(en_mesa(P.vela_larga(), .1 * (-1) ** i, .30 + i * .48))
    return o

MANTEL = {"dia": ("#B3261E", .3, .5), "noche": ("#4B2A8A", .45, .2), "gala": ("#EFE5D3", .9, 0)}[AMB]

if MODO == "todo":   # vista completa para juzgar el aspecto
    piso(); mesa(tela_mantel()); centro()
    for i in range(10):
        lado = "izq" if i % 2 == 0 else "der"; p, g = sitio(lado, i // 2); s = sentado(i, lado=lado); s.location = p; s.rotation_euler = (0, 0, g)
        sx = -1 if lado == "izq" else 1; servir(sx * .285, p[1], g, i); en_mesa(bebida(i), sx * .20, p[1] + .2)
    s = grupo(silla()); p, g = sitio("libre", 0); s.location = p; s.rotation_euler = (0, 0, g); servir(0, .2, 0, 0, True)
    foto("todo", 0.10, 1.12, 2.24, 3.5)

# ---------- foto del enlace cuando se comparte: sentado a la mesa, con todos enfrente ----------
if MODO == "vista":
    piso(lado=60); mesa(tela_mantel()); centro()
    gente = [(0, "izq", 0), (3, "izq", 1), (1, "izq", 2), (5, "izq", 3), (4, "der", 0), (9, "der", 1), (12, "der", 2), (10, "der", 3)]
    for k, lado, i in gente:
        p, g = sitio(lado, i); s = sentado(k, lado=lado); s.location = p; s.rotation_euler = (0, 0, g)
        sx = -1 if lado == "izq" else 1; servir(sx * .285, p[1], g, i + (lado == "der")); en_mesa(bebida(i), sx * .20, p[1] + .2)
    servir(0, .2, 0, 0, True)
    desde, a = Vector((0.0, -1.95, 2.28)), Vector((0, 1.12, 0.82)); cam.data.type = "PERSP"; cam.data.lens = 36.5
    cam.matrix_world = Matrix.Translation(desde) @ (a - desde).to_track_quat("-Z", "Y").to_matrix().to_4x4()
    cam.data.dof.use_dof = True; cam.data.dof.focus_distance = (a - desde).length; cam.data.dof.aperture_fstop = 4
    sc.render.resolution_x, sc.render.resolution_y = 1200, 630; sc.render.film_transparent = False
    sc.render.filepath = os.path.join(SAL, "vista" + VAR + ".png"); bpy.ops.render.render(write_still=True)

# ---------- piezas sueltas para la pagina ----------
datos = {"pxm": PXM, "sitios": {}, "piezas": {}}
def nuevo(f):
    """Construye algo y devuelve solo sus objetos, para poder borrarlos despues."""
    antes = set(bpy.data.objects); x = f(); return x, [o for o in bpy.data.objects if o not in antes]
def borrar(os_):
    for o in os_: bpy.data.objects.remove(o, do_unlink=True)
def pieza(nombre, ancla, w, h, sube=0.0):
    x, y = pantalla(ancla); foto(nombre, x, y + sube, w, h); datos["piezas"][nombre] = [w, h, sube]
def atrapar(o): o.is_shadow_catcher = True; o.visible_shadow = False; o.visible_diffuse = False; o.visible_glossy = False; return o

if MODO == "fondo":
    piso(); mesa(tela_mantel()); centro()
    x, y = pantalla((0, 1.12, 0)); foto("fondo" + VAR, 0.10, 1.12, 5.2, 4.7)
    for l in ("izq", "der"): datos["sitios"][l] = [pantalla(sitio(l, i)[0]) for i in range(6)]
    datos["platos"] = {l: [pantalla((s * .285, sitio(l, i)[0][1], ALTO_MESA)) for i in range(6)] for l, s in (("izq", -1), ("der", 1))}
    datos["libre"] = pantalla(sitio("libre", 0)[0]); datos["tu"] = pantalla(sitio("tu", 0)[0]); datos["plato_tu"] = pantalla((0, .2, ALTO_MESA))
    datos["centro"] = pantalla((0, 1.3, ALTO_MESA + .1)); datos["cam"] = [0.10, 1.12, 5.2, 4.7]
    json.dump(datos, open(os.path.join(SAL, "datos.json"), "w"), indent=1)

if MODO in ("gente", "prueba"):
    atrapar(piso(True)); atrapar(mesa(None))
    lista = [(k, l) for k in range(13) for l in ("izq", "der")] if MODO == "gente" else [(5, "der"), (1, "izq")]
    for k, l in lista:
        pos, g = sitio(l, 1)
        def f():
            s = sentado(k, lado=l); s.location = pos; s.rotation_euler = (0, 0, g)
        _, os_ = nuevo(f); pieza(f"p-{ORDEN[k]}-{l}", pos, 1.5, 1.6, 0.42); borrar(os_)
if MODO == "vacios":   # en el panel: quien lo dijo en el chat y todavia no confirma
    atrapar(piso(True)); atrapar(mesa(None))
    for i, l in enumerate(("izq", "der")):
        pos, g = sitio(l, 1); sx = -1 if l == "izq" else 1
        def f(): servir(sx * .285, pos[1], g, i, True); en_mesa(bebida(i), sx * .20, pos[1] + .2)
        _, os_ = nuevo(f); pieza(f"plato-vacio-{l}", (sx * .285, pos[1], ALTO_MESA), .7, .7); borrar(os_)
    json.dump(datos["piezas"], open(os.path.join(SAL, "vacios.json"), "w"))
if MODO == "cosas":
    atrapar(piso(True)); atrapar(mesa(None))
    for i, l in enumerate(("izq", "der")):
        pos, g = sitio(l, 1); sx = -1 if l == "izq" else 1
        def f(): servir(sx * .285, pos[1], g, i); en_mesa(bebida(i), sx * .20, pos[1] + .2)
        _, os_ = nuevo(f); pieza(f"plato-{l}" + VAR, (sx * .285, pos[1], ALTO_MESA), .7, .7); borrar(os_)
    for nom, vacio in (("plato-tu" + VAR, False),) if OTRA else (("plato-tu-vacio", True), ("plato-tu", False)):
        _, os_ = nuevo(lambda: (servir(0, .2, 0, 1, vacio), None if vacio else en_mesa(bebida(0), .2, .3))); pieza(nom, (0, .2, ALTO_MESA), .7, .7); borrar(os_)
    if OTRA: json.dump(datos["piezas"], open(os.path.join(SAL, OTRA + ".json"), "w")); sys.exit()
    a, ga = sitio("libre", 0); b, gb = sitio("tu", 0); N = 12
    for j in range(N):
        t = j / (N - 1); e = t * t * (3 - 2 * t)
        def f():
            s = grupo(silla()); s.location = Vector(a).lerp(Vector(b), e); s.rotation_euler = (0, 0, ga + (gb - ga) * min(1, e * 1.25))
        _, os_ = nuevo(f); pieza(f"silla-{j:02d}", b, 1.5, 1.7, .22); borrar(os_)
    def f():
        s = sentado(9 if AMB != "gala" else 4, lado="tu"); s.location = b
    _, os_ = nuevo(f); pieza("tu", b, 1.5, 1.7, .22); borrar(os_)
    if AMB == "noche":
        for o in list(bpy.data.objects):
            if o.type == "MESH": bpy.data.objects.remove(o, do_unlink=True)
        _, os_ = nuevo(lambda: grupo(P.foco(), (0, 0, 2))); pieza("foco", (0, 0, 2), .3, .3)
if MODO in ("gente", "cosas", "prueba"): json.dump(datos["piezas"], open(os.path.join(SAL, MODO + ".json"), "w"))

# ---------- bustos para el recordatorio del panel: de frente, asomados sobre el mensaje ----------
if MODO == "bustos":
    ambiente, sol, rebote = {"dia": (("#F3E6DA", .5), ("#FFDDB0", 2.7), ("#FFC79A", 12)), "noche": (("#B9A8F2", .42), ("#FFE0B8", 2.0), ("#B98CFF", 18)), "gala": (("#F2D9BC", .42), ("#FFD29A", 2.4), ("#FFB36B", 14))}[AMB]
    cielo(*ambiente); luz("SUN", (-2.2, -2.6, 3.2), sol[1], sol[0], 0.06, (0, 0, 0)); luz("AREA", (2.4, -1.5, 1.6), rebote[1], rebote[0], 2, (0, 0, 1.1))
    for k in range(13):
        v = ORDEN[k]; ray = ("#F5EBD8", 9) if k in (3, 9) and AMB != "gala" else None
        def f():
            o = P.persona(v, ROPA[k], ray, traje=AMB == "gala", mira=((.26, -.2, .12, -.28)[k % 4], .04)); s = grupo([o[0]]); s.rotation_euler = (0, 0, math.pi)
        _, os_ = nuevo(f); x, y = pantalla((0, 0, 1.13)); foto("c-" + v, x, y, .64, .68); borrar(os_)
