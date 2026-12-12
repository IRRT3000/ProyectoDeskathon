"""El partido: la reta de la tarde en la cancha del barrio, sin mesa. Misma camara y mismo recorte que las mesas.
Uso: blender -b --factory-startup -P partido.py -- <modo> [muestras]
Modos: fondo (la cancha y datos.json), gente (13 personas en cada uno de los 10 lugares), cosas (el balon que
rueda hacia ti y tu), vista (la foto del enlace), todo (todo junto, para revisar el acomodo)."""
import bpy, sys, os, math, random, json
AQUI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, AQUI)
from mathutils import Vector, Matrix
import piezas as P
from piezas import mat, grupo, masa, tramo, bola, caja, tubo, torno

args = sys.argv[sys.argv.index("--") + 1:]
MODO = args[0]; MUESTRAS = int(args[1]) if len(args) > 1 else 64
SAL = os.path.join(AQUI, "sal", "partido"); os.makedirs(SAL, exist_ok=True)
ELEV, GIRO = math.radians(52), math.radians(5)   # la misma camara de las mesas
PXM = 400   # pixeles por metro, como escena.py

sc = bpy.context.scene
for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)

# ---------- motor ----------
sc.render.engine = "CYCLES"; cy = sc.cycles
pref = bpy.context.preferences.addons["cycles"].preferences
for tipo in ("OPTIX", "CUDA", "HIP", "ONEAPI"):
    try:
        pref.compute_device_type = tipo; pref.get_devices()
        if any(d.type == tipo for d in pref.devices):
            for d in pref.devices: d.use = d.type == tipo
            cy.device = "GPU"; print("MOTOR", tipo); break
    except Exception: pass
cy.samples = MUESTRAS; cy.use_denoising = True; cy.use_adaptive_sampling = True; cy.max_bounces = 8
cy.caustics_refractive = False; cy.caustics_reflective = False
sc.view_settings.view_transform = "Khronos PBR Neutral" if "Khronos PBR Neutral" in [i.name for i in sc.view_settings.bl_rna.properties["view_transform"].enum_items] else "Standard"
cy.transparent_max_bounces = 12
sc.render.image_settings.file_format = "PNG"; sc.render.image_settings.color_mode = "RGBA"; sc.render.resolution_percentage = 100

cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam")); sc.collection.objects.link(cam); sc.camera = cam
cam.data.type = "ORTHO"; cam.data.clip_end = 80
der = Vector((math.cos(GIRO), math.sin(GIRO), 0)); frente = Vector((math.sin(GIRO), -math.cos(GIRO), 0))
hacia = (frente * math.cos(ELEV) + Vector((0, 0, math.sin(ELEV)))).normalized(); arriba = hacia.cross(der).normalized()
def pantalla(p): p = Vector(p); return p.dot(der), p.dot(arriba)
def suelo(sx, sy):
    """El punto del pasto que se ve en (sx, sy) metros de pantalla."""
    a, b, c, d = der.x, der.y, arriba.x, arriba.y; det = a * d - b * c
    return Vector(((d * sx - b * sy) / det, (-c * sx + a * sy) / det, 0))
def foto(nombre, cx, cy_, w, h):
    cam.matrix_world = Matrix.Translation(der * cx + arriba * cy_ + hacia * 30) @ Matrix((der, arriba, hacia)).transposed().to_4x4()
    sc.render.resolution_x, sc.render.resolution_y = round(w * PXM), round(h * PXM)
    cam.data.ortho_scale = max(w, h); cam.data.sensor_fit = "AUTO"
    sc.render.filepath = os.path.join(SAL, nombre + ".png"); bpy.ops.render.render(write_still=True)

# ---------- luz: la hora dorada, con los reflectores recien prendidos ----------
def luz(tipo, p, fuerza, color, tam=0.1, hacia_=None):
    d = bpy.data.lights.new("l", tipo); d.energy = fuerza; d.color = P.srgb(color)[:3]
    if tipo == "SUN": d.angle = tam
    elif tipo == "AREA": d.size = tam
    else: d.shadow_soft_size = tam
    o = bpy.data.objects.new("luz", d); sc.collection.objects.link(o); o.location = p
    if hacia_ is not None: o.rotation_euler = (Vector(hacia_) - Vector(p)).to_track_quat("-Z", "Y").to_euler()
    return o
w = sc.world or bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True
w.node_tree.nodes["Background"].inputs[0].default_value = P.srgb("#9DB4E0"); w.node_tree.nodes["Background"].inputs[1].default_value = 0.55
luz("SUN", (-6, 9, 15.4), 4.0, "#FFB25E", 0.03, (0, 0, 0))         # sol de tarde, alto para que la sombra quepa en cada recorte
luz("AREA", (4, -4, 4), 60, "#B9C8FF", 5, (0, 1.2, 0))                   # el cielo azul que rellena las sombras

# ---------- cancha ----------
def nodo(nt, t, **v):
    n = nt.nodes.new(t)
    for k, x in v.items(): n.inputs[k].default_value = x
    return n
def pasto():
    """Pasto ralo de cancha de barrio, con tierra donde mas se juega."""
    m = bpy.data.materials.new("pasto"); m.use_nodes = True; nt = m.node_tree; b = nt.nodes["Principled BSDF"]; L = nt.links.new
    tc = nt.nodes.new("ShaderNodeTexCoord")
    n1 = nodo(nt, "ShaderNodeTexNoise", Scale=0.55, Detail=6.0, Roughness=0.6); L(tc.outputs["Object"], n1.inputs["Vector"])
    n2 = nodo(nt, "ShaderNodeTexNoise", Scale=9.0, Detail=10.0); L(tc.outputs["Object"], n2.inputs["Vector"])
    # gastado: tierra en el centro de la cancha y frente a la porteria
    sep = nt.nodes.new("ShaderNodeSeparateXYZ"); L(tc.outputs["Object"], sep.inputs[0])
    def m_(op, a, b_=None):
        n = nt.nodes.new("ShaderNodeMath"); n.operation = op
        for i, v in enumerate((a, b_)):
            if v is None: continue
            if isinstance(v, (int, float)): n.inputs[i].default_value = v
            else: L(v, n.inputs[i])
        return n.outputs[0]
    dx = m_("ABSOLUTE", m_("SUBTRACT", sep.outputs["X"], PORTERIA.x))
    gasto = m_("MAXIMUM", m_("SUBTRACT", 1.0, m_("MULTIPLY", m_("ADD", m_("MULTIPLY", dx, dx), m_("MULTIPLY", m_("SUBTRACT", sep.outputs["Y"], PORTERIA.y - 0.6), m_("SUBTRACT", sep.outputs["Y"], PORTERIA.y - 0.6))), 0.2)),
                   m_("SUBTRACT", 1.0, m_("MULTIPLY", m_("ADD", m_("MULTIPLY", dx, dx), m_("MULTIPLY", m_("SUBTRACT", sep.outputs["Y"], BALON.y), m_("SUBTRACT", sep.outputs["Y"], BALON.y))), 0.9)))
    f = m_("ADD", m_("MULTIPLY", gasto, 0.42), m_("MULTIPLY", n1.outputs["Fac"], 0.95))
    r = nt.nodes.new("ShaderNodeValToRGB"); L(f, r.inputs["Fac"]); e = r.color_ramp.elements
    e[0].position, e[0].color = 0.42, P.srgb("#4F7A2E"); e[1].position, e[1].color = 0.78, P.srgb("#B98652")
    e.new(0.58).color = P.srgb("#7E8F3C"); e.new(0.66).color = P.srgb("#A58A4E")
    mx = nt.nodes.new("ShaderNodeMix"); mx.data_type = "RGBA"; mx.blend_type = "OVERLAY"; mx.inputs[0].default_value = 0.45
    L(r.outputs["Color"], mx.inputs[6]); L(n2.outputs["Fac"], mx.inputs[7])
    # las rayas de cal, pintadas en el pasto y gastadas donde se pisa
    X, Y = sep.outputs["X"], sep.outputs["Y"]; A = 0.035
    def entre(v, a, b_): return m_("MULTIPLY", m_("GREATER_THAN", v, a), m_("LESS_THAN", v, b_))
    def cerca(v, c): return m_("LESS_THAN", m_("ABSOLUTE", m_("SUBTRACT", v, c)), A)
    rayas_ = [m_("MULTIPLY", cerca(X, x0), entre(Y, y0 - A, y1 + A)) for x0, y0, y1 in RAYAS_V] + [m_("MULTIPLY", cerca(Y, y0), entre(X, x0 - A, x1 + A)) for y0, x0, x1 in RAYAS_H]
    cx, cy_, rr = ARCO; dxa, dya = m_("SUBTRACT", X, cx), m_("SUBTRACT", Y, cy_)
    rayas_.append(m_("MULTIPLY", cerca(m_("SQRT", m_("ADD", m_("MULTIPLY", dxa, dxa), m_("MULTIPLY", dya, dya))), rr), m_("GREATER_THAN", Y, cy_)))
    linea = rayas_[0]
    for x in rayas_[1:]: linea = m_("MAXIMUM", linea, x)
    n4 = nodo(nt, "ShaderNodeTexNoise", Scale=26.0, Detail=5.0); L(tc.outputs["Object"], n4.inputs["Vector"])
    gast = m_("MULTIPLY", linea, m_("MINIMUM", 1.0, m_("MULTIPLY", m_("SUBTRACT", n4.outputs["Fac"], 0.3), 4.0)))
    cal = nt.nodes.new("ShaderNodeMix"); cal.data_type = "RGBA"; L(m_("MAXIMUM", 0.0, m_("MULTIPLY", gast, 0.88)), cal.inputs[0]); L(mx.outputs[2], cal.inputs[6]); cal.inputs[7].default_value = P.srgb("#EAE6D7")
    L(cal.outputs[2], b.inputs["Base Color"])
    bp = nodo(nt, "ShaderNodeBump", Strength=0.35, Distance=0.02); n3 = nodo(nt, "ShaderNodeTexNoise", Scale=140.0, Detail=4.0); L(tc.outputs["Object"], n3.inputs["Vector"]); L(n3.outputs["Fac"], bp.inputs["Height"]); L(bp.outputs[0], b.inputs["Normal"])
    b.inputs["Roughness"].default_value = 0.92
    return m
def piso(atrapa=False):
    bpy.ops.mesh.primitive_plane_add(size=70, location=(0, 0, 0)); o = bpy.context.object
    if atrapa: o.is_shadow_catcher = True; o.visible_diffuse = False; o.visible_glossy = False; return o
    o.data.materials.append(pasto()); return o

# ---------- el acomodo, en metros de pantalla (los mismos de la pagina) ----------
# Lo que siempre se ve: x de -1.0 a 1.2 e y de 0.02 a 2.66 (3.12 con 9 o 10). Abajo, de -0.31 a 0.02, solo el balon que te espera y tu.
# Los nombres van en cinco franjas, dos por franja y a 0.75 m o mas entre si, para que nunca se enciman.
PORTERIA = suelo(0.35, 2.0)                 # centro de la linea de meta; los postes quedan en x -0.17 y 0.87
ANCHO_P, ALTO_P, FONDO_P = 1.05, 0.75, 0.55   # porteria chica de fut rapido
# (pies, pose, a donde ve, inclinacion, voltea a verte) en orden de llegada: izq f es el 2f-esimo y der f, el 2f+1-esimo
LUGARES = {
    "izq": [((-0.18, 0.66), "patea", "porteria", 0.12, False),   # 1.o: patea el balon del centro
            ((-0.72, 1.12), "corre", "balon", 0.2, False),       # 3.o: corre hacia el balon
            ((-0.50, 1.60), "espera", "balon", 0.05, False),     # 5.o: pide el pase junto al poste
            ((-0.45, 0.16), "corre2", "camara", 0.12, True),     # 7.o: regresa trotando y te ve llegar
            ((-0.78, 2.00), "espera", "balon", 0.0, False)],     # 9.o: espera su reta en la linea de meta
    "der": [((0.35, 1.62), "portero", "balon", 0.0, False),      # 2.o: el portero
            ((0.65, 0.70), "corre2", "balon", 0.18, False),      # 4.o: va a quitarle el balon
            ((0.30, 1.16), "espera", "balon", 0.06, False),      # 6.o: marca
            ((0.55, 0.22), "corre", "camara", 0.12, True),       # 8.o: te ve llegar
            ((1.02, 2.00), "espera", "balon", 0.0, False)],      # 10.o
}
# Sobre el pecho, no en la cara: a quien ve hacia ti se le pone mas abajo.
# Fichas del panel en cuadrícula de 2 x 5: con k = 68 px/m miden hasta 1.28 x 0.47 m y no se enciman.
FICHAS = {"izq": [(-0.44, 0.98), (-0.65, 1.46), (-0.65, 1.94), (-0.59, 0.5), (-0.65, 2.42)],
          "der": [(0.64, 1.94), (0.85, 0.98), (0.64, 1.46), (0.7, 0.5), (0.85, 2.42)]}
TU_P = (-0.02, -0.25)                        # tus pies
ESPERA = (0.40, -0.19)                       # el balon que te espera, en la orilla
PIE = (0.16, -0.255)                         # y donde se queda, a tu pie derecho
FICHA_ESPERA = (0.22, -0.02)                 # «Tu lugar» y «Tal vez»: orilla izquierda, encima del balon
BANCA_P = (0.85, 2.72)                       # la banca, atras de la meta; «y N mas en la banca» va junto
FICHA_BANCA = (0.45, 2.9)
def ver(s):
    """Hacia donde voltea el cuerpo de alguien en s (pies en pantalla)."""
    p = suelo(*s[0])
    if s[2] == "camara": return math.atan2(-frente.x, frente.y)
    q = PORTERIA if s[2] == "porteria" else BALON
    return math.atan2(-(q.x - p.x), q.y - p.y)
_k = suelo(*LUGARES["izq"][0][0]); _a = math.atan2(-(PORTERIA.x - _k.x), PORTERIA.y - _k.y)
BALON = _k + Vector((-math.sin(_a), math.cos(_a), 0)) * 0.24 + Vector((math.cos(_a), math.sin(_a), 0)) * 0.2   # frente al pie derecho de quien patea
RAYAS_V = [(-1.9, -3.0, PORTERIA.y), (2.4, -3.0, PORTERIA.y), (PORTERIA.x - 1.0, PORTERIA.y - 0.85, PORTERIA.y), (PORTERIA.x + 1.0, PORTERIA.y - 0.85, PORTERIA.y)]   # x, de y, a y
RAYAS_H = [(PORTERIA.y, -1.9, 2.4), (PORTERIA.y - 0.85, PORTERIA.x - 1.0, PORTERIA.x + 1.0), (-0.5, -1.9, 2.4)]                                                     # y, de x, a x
ARCO = (PORTERIA.x - 0.2, -0.5, 0.95)
CAL = mat("#E6E2D3", 0.95, bump=0.6, escala=120)
def raya(a, b, ancho=0.07):
    a, b = Vector(a), Vector(b); d = b - a; c = (a + b) / 2
    return caja((c.x, c.y, 0.0015), (d.length + ancho * 0.15, ancho, 0.002), CAL, 0, (0, 0, math.atan2(d.y, d.x)))
def arco(cx, cy_, r, a0, a1, ancho=0.07, n=40):
    pts = [(cx + r * math.cos(a0 + (a1 - a0) * i / n), cy_ + r * math.sin(a0 + (a1 - a0) * i / n)) for i in range(n + 1)]
    return [raya((*p, 0), (*q, 0), ancho) for p, q in zip(pts, pts[1:])]
def rayas():
    o = []
    o.append(raya((-1.8, -2.5, 0), (-1.8, 6.3, 0)))     # banda izquierda
    o.append(raya((2.3, -2.5, 0), (2.3, 6.3, 0)))       # banda derecha
    o.append(raya((-1.8, 6.3, 0), (2.3, 6.3, 0)))       # linea de meta
    o += [raya((-0.9, 6.3, 0), (-0.9, 5.0, 0)), raya((1.3, 6.3, 0), (1.3, 5.0, 0)), raya((-0.9, 5.0, 0), (1.3, 5.0, 0))]   # area
    o += arco(0.2, 0.2, 1.0, 0, math.pi)                   # media luna del centro
    o.append(raya((-1.8, 0.2, 0), (2.3, 0.2, 0)))       # medio campo
    return o

PINTURA = mat("#F4F0E6", 0.38, coat=0.3)
def porteria(x0=0.2, y0=6.3, ancho=2.2, alto=1.45, fondo=0.75):
    o = []; a, b = x0 - ancho / 2, x0 + ancho / 2
    o.append(tubo([(a, y0, 0), (a, y0, alto), (b, y0, alto), (b, y0, 0)], 0.045, PINTURA, suave=False))
    o.append(tubo([(a, y0, alto), (a, y0 + fondo, 0.15), (a, y0 + fondo, 0)], 0.022, PINTURA, suave=False))
    o.append(tubo([(b, y0, alto), (b, y0 + fondo, 0.15), (b, y0 + fondo, 0)], 0.022, PINTURA, suave=False))
    o.append(tubo([(a, y0 + fondo, 0.02), (b, y0 + fondo, 0.02)], 0.02, PINTURA, suave=False))
    return o + [red_curvas(a, b, y0, ancho, alto, fondo, mat("#EDE8DC", 0.8))]
def red_curvas(a, b, y0, ancho, alto, fondo, material):
    c = bpy.data.curves.new("red", "CURVE"); c.dimensions = "3D"; c.bevel_depth = 0.0075; c.bevel_resolution = 1
    def linea(pts):
        s = c.splines.new("POLY"); s.points.add(len(pts) - 1)
        for i, p in enumerate(pts): s.points[i].co = (*p, 1)
    nx = 18
    for i in range(nx + 1):
        x = a + ancho * i / nx; u = math.sin(math.pi * i / nx)
        linea([(x, y0 + fondo * (k / 12) ** 0.8 + 0.05 * u * math.sin(math.pi * k / 12), alto * (1 - k / 12) + 0.02 - 0.08 * u * math.sin(math.pi * k / 12)) for k in range(13)])
    for k in range(1, 13):
        t = k / 12; linea([(a + ancho * i / nx, y0 + fondo * t ** 0.8 + 0.05 * math.sin(math.pi * i / nx) * math.sin(math.pi * t), alto * (1 - t) + 0.02 - 0.08 * math.sin(math.pi * i / nx) * math.sin(math.pi * t)) for i in range(nx + 1)])
    for xs in (a, b):
        for k in range(1, 11):
            zt = alto * k / 11; linea([(xs, y0, zt), (xs, y0 + fondo * (1 - zt / alto) ** 0.8, zt)])
        for k in range(1, 6):
            yy = y0 + fondo * k / 6; linea([(xs, yy, 0.02), (xs, yy, alto * (1 - (k / 6) ** 1.25))])
    o = bpy.data.objects.new("red", c); sc.collection.objects.link(o); c.materials.append(material); return o

def malla(a, b, fijo, eje="y", alto=2.1):
    """Malla ciclonica de a a b a lo largo de x (eje "x", al fondo) o de y (eje "y", a un lado): rombos de alambre en el material."""
    m = bpy.data.materials.new("malla"); m.use_nodes = True; nt = m.node_tree; L = nt.links.new; bs = nt.nodes["Principled BSDF"]
    bs.inputs["Base Color"].default_value = P.srgb("#9FA4A6"); bs.inputs["Metallic"].default_value = 0.85; bs.inputs["Roughness"].default_value = 0.45
    tc = nt.nodes.new("ShaderNodeTexCoord"); sep = nt.nodes.new("ShaderNodeSeparateXYZ"); L(tc.outputs["Object"], sep.inputs[0])
    largo = sep.outputs["X" if eje == "x" else "Y"]
    def onda(sgn):
        mm = nt.nodes.new("ShaderNodeMath"); mm.operation = "ADD"
        k = nt.nodes.new("ShaderNodeMath"); k.operation = "MULTIPLY"; k.inputs[1].default_value = sgn; L(sep.outputs["Z"], k.inputs[0])
        L(largo, mm.inputs[0]); L(k.outputs[0], mm.inputs[1])
        f = nt.nodes.new("ShaderNodeMath"); f.operation = "PINGPONG"; f.inputs[1].default_value = 0.05; L(mm.outputs[0], f.inputs[0])
        t = nt.nodes.new("ShaderNodeMath"); t.operation = "LESS_THAN"; t.inputs[1].default_value = 0.008; L(f.outputs[0], t.inputs[0]); return t.outputs[0]
    mx = nt.nodes.new("ShaderNodeMath"); mx.operation = "MAXIMUM"; L(onda(1), mx.inputs[0]); L(onda(-1), mx.inputs[1])
    tr = nt.nodes.new("ShaderNodeBsdfTransparent"); mix = nt.nodes.new("ShaderNodeMixShader"); out = nt.nodes["Material Output"]
    L(mx.outputs[0], mix.inputs[0]); L(tr.outputs[0], mix.inputs[1]); L(bs.outputs[0], mix.inputs[2]); L(mix.outputs[0], out.inputs[0])
    if eje == "x": p = ((a + b) / 2, fijo, alto / 2); rot = (math.pi / 2, 0, 0); esc = (b - a, alto, 1)
    else: p = (fijo, (a + b) / 2, alto / 2); rot = (0, math.pi / 2, 0); esc = (alto, b - a, 1)
    bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 0, 0)); o = bpy.context.object
    o.scale = esc; o.rotation_euler = rot; bpy.ops.object.transform_apply(location=False, rotation=True, scale=True); o.location = p
    o.data.materials.append(m)
    tub = mat("#8C9295", 0.35, metal=0.9); out_ = [o]; t = a
    def en(t, z): return (t, fijo, z) if eje == "x" else (fijo, t, z)
    while t <= b + 0.01: out_.append(tubo([en(t, 0), en(t, alto + 0.05)], 0.035, tub, suave=False)); t += 2.4
    out_.append(tubo([en(a, alto), en(b, alto)], 0.028, tub, suave=False))
    return out_

def perro(x, y, giro=0.0):
    """Perro callejero color canela, echado y dormido, con la cabeza en las patas."""
    can, claro = mat("#C98B4E", 0.8, bump=0.25, escala=150), mat("#E9C9A0", 0.85, bump=0.2, escala=150)
    o = [masa([(0, 0, 0.12, 0.13, 0.95, 1.9, 0.72), (0, 0.17, 0.125, 0.115, 1, 1, 0.9), (0.02, -0.19, 0.11, 0.12, 1.05, 1, 0.85),
               (0.1, -0.16, 0.07, 0.08, 0.8, 1.4, 0.8), (0.0, 0.33, 0.1, 0.085, 1, 1.05, 0.95),
               (-0.035, 0.3, 0.19, 0.03, 0.7, 0.45, 1.3), (0.075, 0.3, 0.19, 0.03, 0.7, 0.45, 1.3)], can, 0.009, 4)]
    o.append(masa(tramo((-0.07, 0.24, 0.035), (-0.06, 0.47, 0.03), 0.034, 0.03) + tramo((0.07, 0.24, 0.035), (0.05, 0.46, 0.03), 0.034, 0.03), claro, 0.008, 3))
    o.append(masa([(0.0, 0.41, 0.085, 0.045, 1, 1.5, 0.85)], claro, 0.007, 3))       # el hocico, sobre las patas
    o.append(bola((0.0, 0.475, 0.1), 0.017, mat("#2A1C16", 0.3)))                    # la nariz
    for sx in (-1, 1): o.append(bola((sx * 0.032, 0.385, 0.128), 0.011, mat("#2A1C16", 0.4), (1.3, 0.5, 0.35)))   # los ojos, cerrados
    o.append(tubo([(0.1, -0.3, 0.07), (0.16, -0.22, 0.04), (0.17, -0.05, 0.03), (0.12, 0.05, 0.025)], 0.022, can))   # la cola, enroscada
    return grupo(o, (x, y, 0), giro)

def poste(p=(-2.0, 6.9)):
    """Poste con reflector: ya empezo a prender."""
    x, y = p; o = []
    o.append(tubo([(x, y, 0), (x, y, 4.6)], 0.07, mat("#6E7376", 0.5, metal=0.6), suave=False))
    o.append(tubo([(x, y, 4.5), (x + 0.5, y - 0.2, 4.65)], 0.035, mat("#6E7376", 0.5, metal=0.6), suave=False))
    o.append(caja((x + 0.62, y - 0.25, 4.62), (0.42, 0.3, 0.12), mat("#4B4F52", 0.4, metal=0.5), 0.02, (0.35, 0, 0.3)))
    o.append(caja((x + 0.62, y - 0.29, 4.555), (0.36, 0.24, 0.02), mat("#FFE7B8", 0.3, emite=14), 0, (0.35, 0, 0.3)))
    luz("SPOT", (x + 0.62, y - 0.3, 4.5), 650, "#FFE0A8", 0.25, (PORTERIA.x, PORTERIA.y - 1.6, 0)).data.spot_size = 1.6
    return o

def balon(r=0.11):
    o = [bola((0, 0, 0), r, mat("#F7F5EF", 0.35, coat=0.4), seg=40)]
    neg = mat("#1E1E22", 0.4, coat=0.4); fi = (1 + 5 ** 0.5) / 2
    for v in [(0, 1, fi), (0, -1, fi), (0, 1, -fi), (0, -1, -fi), (1, fi, 0), (-1, fi, 0), (1, -fi, 0), (-1, -fi, 0), (fi, 0, 1), (-fi, 0, 1), (fi, 0, -1), (-fi, 0, -1)]:
        n = Vector(v).normalized(); d = bola(n * r * 0.93, r * 0.36, neg, (1, 1, 0.22), seg=20)
        d.rotation_euler = n.to_track_quat("Z", "Y").to_euler(); o.append(d)
    return o

def hielera(x, y, giro=0.3):
    o = [caja((0, 0, 0.19), (0.62, 0.38, 0.36), mat("#C8312A", 0.35, coat=0.5), 0.04), caja((0, 0, 0.395), (0.64, 0.4, 0.07), mat("#F4F0E6", 0.4, coat=0.4), 0.03),
         tubo([(-0.2, 0, 0.44), (-0.2, 0, 0.5), (0.2, 0, 0.5), (0.2, 0, 0.44)], 0.015, mat("#F4F0E6", 0.4), suave=False)]
    return grupo(o, (x, y, 0), giro)
def caguama(x, y, z=0, acostada=False, color="#7A3B10"):
    v = mat(color, 0.12, coat=1.0)
    c = torno([(0.001, 0), (0.042, 0), (0.045, 0.02), (0.045, 0.19), (0.03, 0.24), (0.015, 0.27), (0.015, 0.30), (0.001, 0.30)], v)
    t = torno([(0.001, 0.30), (0.017, 0.30), (0.017, 0.31), (0.001, 0.31)], mat("#D9B44A", 0.3, metal=0.8))
    g = grupo([c, t], (x, y, z));
    if acostada: g.rotation_euler = (math.pi / 2, 0, random.Random(x).random() * 6); g.location.z = 0.045
    return g
def garrafon(x, y):
    a = torno([(0.001, 0), (0.13, 0), (0.14, 0.03), (0.14, 0.3), (0.1, 0.38), (0.035, 0.42), (0.035, 0.47), (0.001, 0.47)], mat("#6FB7E8", 0.08, coat=1.0, trans=0.0))
    t = torno([(0.001, 0.47), (0.04, 0.47), (0.04, 0.5), (0.001, 0.5)], mat("#2F5FA8", 0.4))
    return grupo([a, t], (x, y, 0))
def mochila(x, y, color, giro=0):
    m = masa([(0, 0, 0.13, 0.17, 1.2, 0.75, 1.0), (0, 0.11, 0.09, 0.1, 1.1, 0.6, 0.8)], mat(color, 0.85, bump=0.15, escala=160), 0.012, 4)
    return grupo([m], (x, y, 0), giro)
def banca(x, y, largo=2.2, giro=0.0):
    mad = mat("#9A6B44", 0.7, bump=0.25, escala=40); o = []
    for k in range(3): o.append(caja((k * 0.12 - 0.12, 0, 0.44), (0.11, largo, 0.04), mad, 0.008))
    for s in (-1, 1): o.append(caja((0, s * (largo / 2 - 0.2), 0.21), (0.32, 0.06, 0.42), mat("#5C6164", 0.5, metal=0.6), 0.01))
    return grupo(o, (x, y, 0), giro)
def toalla(x, y, color, giro):
    return grupo([caja((0, 0, 0.012), (0.5, 0.28, 0.02), mat(color, 0.95, bump=0.4, escala=200), 0.008)], (x, y, 0.45), giro)

# ---------- jugadores: la misma gente de las mesas, ahora de pie ----------
def jugador(variante, playera, short="#1F2A44", calceta="#F4F0E6", tenis="#F4F0E6", pose="espera", mira=(0, 0), lean=0.0, peto=None, rayas=None):
    p = P.persona(variante, playera, rayas, mira=mira); g, o = p[0], p[1:]
    piel = o[0].data.materials[0]; tela = o[2].data.materials[0] if peto is None else mat(peto, 0.7, bump=0.15, escala=180)
    for k in (0, 1, 2, 4): bpy.data.objects.remove(o[k], do_unlink=True)
    nuevos = []
    pz = POSES[pose]
    # torso sin los brazos de la mesa, con mangas cortas
    t = [(0, -0.01, 0.60, 0.165, 1.0, 0.82, 0.9), (0, -0.01, 0.74, 0.168, 1.04, 0.8, 1), (0, -0.005, 0.86, 0.15, 1.12, 0.78, 0.8)]
    manos = []
    for s, (c, e, ab) in zip((-1, 1), pz["brazos"]):
        hom = Vector((s * 0.165, 0.0, 0.885)); d1 = Vector((s * math.sin(ab), math.sin(c) * math.cos(ab), -math.cos(c) * math.cos(ab)))
        codo = hom + d1 * 0.2; d2 = Vector((s * math.sin(ab) * 0.6, math.sin(c + e), -math.cos(c + e))).normalized(); mano = codo + d2 * 0.17
        t += tramo(hom, hom.lerp(codo, 0.55), 0.072, 0.064)
        manos.append((hom.lerp(codo, 0.5), codo, mano))
    nuevos.append(masa(t, tela, 0.013, 8))
    for m0, codo, mano in manos:
        nuevos.append(masa(tramo(m0, codo, 0.05, 0.046) + tramo(codo, mano, 0.046, 0.037) + [(*mano, 0.047)], piel, 0.009, 4))
    # cadera, short y piernas
    corto = mat(short, 0.85, bump=0.1, escala=200); sh = [(0, -0.015, 0.545, 0.158, 1.05, 0.82, 0.62)]
    pies = []
    for s, (a, k, ab) in zip((-1, 1), pz["piernas"]):
        cad = Vector((s * 0.088, -0.01, 0.515))
        d1 = Vector((s * math.sin(ab), math.sin(a), -math.cos(a) * math.cos(ab))).normalized(); rod = cad + d1 * 0.25
        d2 = Vector((s * math.sin(ab) * 0.7, math.sin(a - k), -math.cos(a - k))).normalized(); tob = rod + d2 * 0.235
        sh += tramo(cad, cad.lerp(rod, 0.5), 0.088, 0.08)
        pierna = tramo(cad.lerp(rod, 0.4), rod, 0.062, 0.054) + tramo(rod, rod.lerp(tob, 0.55), 0.054, 0.052)
        nuevos.append(masa(pierna, piel, 0.01, 4))
        nuevos.append(masa(tramo(rod.lerp(tob, 0.5), tob, 0.05, 0.043), mat(calceta, 0.9, bump=0.2, escala=260), 0.009, 3))
        pie = bola(tob + Vector((0, 0.04, -0.02)), 0.062, mat(tenis, 0.5, coat=0.2), (0.72, 1.5, 0.56), (-(a - k) * 0.6, 0, 0)); nuevos.append(pie)
        nuevos.append(bola(tob + Vector((0, 0.04, -0.045)), 0.064, mat("#2A2A2E", 0.6), (0.74, 1.52, 0.2), (-(a - k) * 0.6, 0, 0)))
        pies.append(tob.z - 0.062)
    nuevos.append(masa(sh, corto, 0.012, 5))
    for n in nuevos: n.parent = g
    cuerpo = grupo([g]); cuerpo.rotation_euler = (-lean, 0, 0)
    # que pise el pasto
    g.location = (0, 0, -min(pies) * g.scale.z)
    if pz.get("salto"): g.location.z += pz["salto"]
    return cuerpo

POSES = {   # brazos (adelante, codo, abre) y piernas (adelante, rodilla, abre), en radianes
    "corre":   {"brazos": [(-0.55, 1.2, 0.15), (0.7, 1.1, 0.15)], "piernas": [(0.6, 0.45, 0.04), (-0.35, 1.25, 0.04)], "salto": 0.06},
    "corre2":  {"brazos": [(0.7, 1.1, 0.15), (-0.55, 1.2, 0.15)], "piernas": [(-0.35, 1.25, 0.04), (0.6, 0.45, 0.04)], "salto": 0.06},
    "patea":   {"brazos": [(0.2, 0.5, 0.75), (-0.4, 0.6, 0.6)], "piernas": [(-0.12, 0.18, 0.06), (0.95, 0.25, 0.02)]},
    "portero": {"brazos": [(0.55, 0.3, 1.0), (0.55, 0.3, 1.0)], "piernas": [(0.35, 0.75, 0.22), (0.35, 0.75, 0.22)]},
    "espera":  {"brazos": [(0.15, 0.7, 0.22), (0.25, 0.8, 0.22)], "piernas": [(0.2, 0.4, 0.12), (0.1, 0.3, 0.12)]},
    "festeja": {"brazos": [(2.7, 0.2, 0.35), (2.7, 0.2, 0.35)], "piernas": [(0.1, 0.5, 0.06), (-0.2, 0.9, 0.06)], "salto": 0.12},
    "saluda":  {"brazos": [(0.05, 0.2, 0.12), (2.5, 0.4, 0.45)], "piernas": [(0.05, 0.05, 0.07), (-0.05, 0.08, 0.07)]},
}

# De pie, a la escala de las mesas, diez no caben sin amontonarse: un poco mas chicos, con la cara bien visible.
ESC, RB = 0.8, 0.095
PETO = "#FF6A1F"
ORDEN = ["largo", "gorra", "chongo", "chino", "castano", "sombrero", "colitas", "calvo", "afro", "corto", "canas", "nino", "trenza"]
ROPA = ["#2F5FA8", "#C8552D", "#E8A33A", "#2E7D6B", "#B4304C", "#E9D9BD", "#5B7F3A", "#7A4B8C", "#F3EEE2", "#37527A", "#A63D2F", "#4C8E9E", "#D97B8E"]   # las de la mesa de dia
def rayas_de(k): return ("#F5EBD8", 9) if k in (3, 9) else None

def jugando(k, lado, f):
    """La persona k en su lugar: a la izquierda los de peto naranja; a la derecha, cada quien con su playera."""
    pies, pose, _, lean, te_ve = LUGARES[lado][f]; p = suelo(*pies); giro = ver(LUGARES[lado][f])
    camara = math.atan2(-frente.x, frente.y); g = math.remainder(camara - giro, math.tau)
    mira = (0.0, 0.32) if te_ve else (max(-0.55, min(0.55, g * 0.3)), 0.12)   # los de enfrente te ven; los demas, al juego
    peto = PETO if lado == "izq" else None
    j = jugador(ORDEN[k], ROPA[k], short="#1F2A44" if peto else "#F4F0E6", calceta=PETO if peto else "#F4F0E6",
                tenis="#F4F0E6" if peto else "#26262B", pose=pose, mira=mira, lean=lean, peto=peto, rayas=rayas_de(k))
    j.location = p; j.rotation_euler.z = giro; j.scale = (ESC,) * 3
    return j

def tu(con_balon=True):
    """Tu: de espaldas, saludando a la cancha, con la playera de rayas y el balon quieto en tu pie."""
    p = suelo(*TU_P)
    j = jugador("corto", ROPA[9], short="#1F2A44", calceta="#F4F0E6", tenis="#26262B", pose="saluda", mira=(0.25, 0.1), rayas=rayas_de(9))
    j.location = p; j.rotation_euler.z = math.atan2(-(PORTERIA.x - p.x), PORTERIA.y - p.y); j.scale = (ESC,) * 3
    if con_balon: grupo(balon(RB), (*suelo(*PIE)[:2], RB))
    return j

def escenario():
    piso()
    porteria(PORTERIA.x, PORTERIA.y, ANCHO_P, ALTO_P, FONDO_P)
    malla(-3.0, 4.0, PORTERIA.y + 1.45, "x", 2.2)            # al fondo, detras de la meta
    malla(-2.0, PORTERIA.y + 1.45, -2.45, "y", 2.2)            # a la izquierda, por si la pantalla es ancha
    poste((PORTERIA.x - 2.3, PORTERIA.y + 1.2))
    grupo(balon(RB), (BALON.x, BALON.y, RB))                   # el balon del centro: de ahi se aleja la camara
    h = suelo(1.0, 0.33); hielera(h.x, h.y, math.pi / 2 + 0.08)
    for i, (sx, sy) in enumerate(((0.80, 0.10), (0.86, 0.06), (0.74, 0.13), (1.12, 0.66))):
        q = suelo(sx, sy); caguama(q.x, q.y, acostada=i == 3)
    g = suelo(1.1, 0.98); garrafon(g.x, g.y)
    d = suelo(-0.74, 0.56); perro(d.x, d.y, math.pi - 0.35)   # dormido, con la cara hacia ti
    b = suelo(*BANCA_P); banca(b.x, b.y, 1.5, math.pi / 2)
    toalla(b.x - 0.35, b.y, "#F2B233", 0.08); toalla(b.x + 0.3, b.y, "#2F8FC4", -0.1)
    mochila(b.x + 0.95, b.y + 0.05, "#B4304C", -0.3)
    grupo(balon(0.1), (b.x + 0.05, b.y, 0.56))                # el de repuesto, en la banca

# ---------- piezas sueltas para la pagina (como escena.py) ----------
datos = {"piezas": {}}
def nuevo(f):
    antes = set(bpy.data.objects); x = f(); return x, [o for o in bpy.data.objects if o not in antes]
def borrar(os_):
    for o in os_: bpy.data.objects.remove(o, do_unlink=True)
def pieza(nombre, ancla, w, h, sube=0.0):
    foto(nombre, ancla[0], ancla[1] + sube, w, h); datos["piezas"][nombre] = [w, h, sube]
def solo_piso():
    sc.render.film_transparent = True; o = piso(True); o.visible_shadow = False; return o
r4 = lambda v: [r4(x) for x in v] if isinstance(v, (list, tuple)) else round(v, 4)
CAM = (0.10, 1.12, 5.2, 4.7)   # la camara de las mesas
GENTE_WH = (1.8, 1.95, 0.25)   # cada recorte: de pie, con su sombra
QUIEN = [1, 8, 0, 3, 4, 11, 12, 7, 6, 2]   # para todo y vista: quien va en cada orden de llegada

if MODO == "fondo":
    escenario(); foto("fondo", *CAM)
    lug = {"sitios": {l: r4([LUGARES[l][f][0] for f in range(5)]) for l in ("izq", "der")}, "platos": None,
           "tu": r4(TU_P), "platoTu": None, "centro": r4(pantalla(BALON)), "fichas": {l: r4(FICHAS[l]) for l in ("izq", "der")},
           "espera": r4(FICHA_ESPERA), "fichaTu": r4((TU_P[0], TU_P[1] + 0.36)), "banca": r4(FICHA_BANCA)}
    json.dump(lug, open(os.path.join(SAL, "datos.json"), "w"), indent=1)
if MODO in ("gente", "prueba"):
    solo_piso()
    lista = [(k, l, f) for k in range(13) for l in ("izq", "der") for f in range(5)] if MODO == "gente" else [(1, "izq", 0), (8, "der", 0), (5, "der", 3)]
    if len(args) > 3: lista = lista[int(args[2]):int(args[3])]
    for k, l, f in lista:
        _, os_ = nuevo(lambda: jugando(k, l, f)); pieza(f"p-{ORDEN[k]}-{l}{f}", LUGARES[l][f][0], *GENTE_WH); borrar(os_)
    nom = MODO if len(args) <= 3 else f"{MODO}-{args[2]}"
    json.dump(datos["piezas"], open(os.path.join(SAL, nom + ".json"), "w"))
if MODO == "cosas":
    solo_piso(); a, b = suelo(*ESPERA), suelo(*PIE); N = 12; R = RB
    eje = Vector((0, 0, 1)).cross((b - a).normalized())
    for j in range(N):
        t = j / (N - 1); e = t * t * (3 - 2 * t); p = a.lerp(b, e)
        def f():
            g = grupo(balon(R), (p.x, p.y, R)); g.rotation_mode = "AXIS_ANGLE"; g.rotation_axis_angle = (((b - a).length * e) / R, *eje); return g
        _, os_ = nuevo(f); pieza(f"silla-{j:02d}", TU_P, 1.4, 1.0, 0.05); borrar(os_)
    _, os_ = nuevo(lambda: tu(True)); pieza("tu", TU_P, *GENTE_WH); borrar(os_)
    json.dump(datos["piezas"], open(os.path.join(SAL, "cosas.json"), "w"))
if MODO == "todo":   # para revisar: todos en su lugar, tu y el balon que te espera
    escenario()
    for n in range(10):
        l, f = ("izq", "der")[n % 2], n // 2; jugando(QUIEN[n], l, f)
    tu(True) if len(args) > 2 and args[2] == "tu" else grupo(balon(RB), (*suelo(*ESPERA)[:2], RB))
    foto("todo", *CAM)
if MODO == "vista":   # la foto del enlace: la cancha vista desde tu lugar, a la altura de los ojos
    escenario()
    for n in range(10):
        l, f = ("izq", "der")[n % 2], n // 2; jugando(QUIEN[n], l, f)
    grupo(balon(RB), (*suelo(*ESPERA)[:2], RB))
    cam.data.type = "PERSP"; cam.data.lens = 32; desde, a = suelo(0.1, -1.35) + Vector((0, 0, 1.3)), suelo(0.15, 1.05) + Vector((0, 0, 0.35))
    cam.matrix_world = Matrix.Translation(desde) @ (a - desde).to_track_quat("-Z", "Y").to_matrix().to_4x4()
    sc.render.resolution_x, sc.render.resolution_y = 1200, 630; sc.render.film_transparent = False
    sc.render.filepath = os.path.join(SAL, "vista.png"); bpy.ops.render.render(write_still=True)
