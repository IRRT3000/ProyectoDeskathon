"""Recorta cada pieza, la pasa a webp y escribe sus medidas.
Uso: python empacar.py <carpeta de imagenes> <medidas.json> [ambientes...]
Sin ambientes, rehace dia, noche y gala. Con ambientes (por ejemplo peda), solo rehace esos y deja lo demas como esta."""
import json, os, sys
from PIL import Image, ImageChops, ImageDraw, ImageFilter

DESTINO, MEDIDAS = sys.argv[1], sys.argv[2]
PXM, K = 400, 340  # pixeles por metro al dibujar y al guardar
BASE = {"dia": 14, "noche": 34, "gala": 30, "peda": 34, "partido": 30}
# Escenas sin la mesa larga: guardan sus propios lugares en "lugares".
SIN_MESA = ("peda", "partido")
SOLO = sys.argv[3:]
# La peda trae más detalle (hielera, botellas): a 84 una página con 10 personas pasa de 600 KB.
CALIDAD = {"peda": 78}

def limpio(im, amb):
    """Quita la mancha tenue que deja la mesa y desvanece la sombra antes de la orilla de la foto."""
    r, g, b, a = im.split(); m = BASE[amb]; w, h = im.size
    if w == 280:  # platos: solo la sombra pegada al plato
        m = {"dia": 14, "noche": 60, "gala": 95, "peda": 60, "partido": 60}[amb]
        return Image.merge("RGBA", (r, g, b, a.point(lambda v: max(0, int((v - m) * 255 / (255 - m))))))
    a = a.point(lambda v: 0 if v < m else min(255, int((v - m) * 255 / (255 - m) * (1 if v > 200 else .85))))
    if w < 500: return Image.merge("RGBA", (r, g, b, a))
    o = Image.new("L", (w, h), 0); ImageDraw.Draw(o).rectangle((60, 60, w - 60, h - 60), fill=255)
    return Image.merge("RGBA", (r, g, b, ImageChops.multiply(a, o.filter(ImageFilter.GaussianBlur(26)))))

def guardar(im, ruta, q=84, e=K / PXM): im.resize((round(im.width * e), round(im.height * e)), Image.LANCZOS).save(ruta, quality=q, method=3, alpha_quality=90)
def medida(caja, w, h, sube): x0, y0, x1, y1 = caja; return [round(v, 4) for v in (x0 / PXM - w / 2, h / 2 + sube - y0 / PXM, (x1 - x0) / PXM, (y1 - y0) / PXM)]

antes = json.load(open(MEDIDAS)) if SOLO and os.path.exists(MEDIDAS) else {}
piezas = dict(antes.get("piezas", {})); lugares = dict(antes.get("lugares", {})); mesa = None
for amb in SOLO or ("dia", "noche", "gala"):
    s, d = f"sal/{amb}", f"{DESTINO}/{amb}"; os.makedirs(d, exist_ok=True)
    datos = json.load(open(s + "/datos.json")); pz = {}
    for f in ("cosas", "gente", "posada", "tacos", "vacios"):
        if os.path.exists(f"{s}/{f}.json"): pz.update(json.load(open(f"{s}/{f}.json")))
    for f in ("fondo", "fondo-posada", "fondo-tacos"):
        if os.path.exists(f"{s}/{f}.png"): guardar(Image.open(f"{s}/{f}.png").convert("RGB"), f"{d}/{f}.webp", 82)
    out = {}
    marcos = sorted(n for n in pz if n.startswith("silla-")); ims = [limpio(Image.open(f"{s}/{n}.png"), amb) for n in marcos]
    c = [i.getbbox() for i in ims]; caja = (min(x[0] for x in c), min(x[1] for x in c), max(x[2] for x in c), max(x[3] for x in c))
    out["silla"] = medida(caja, *pz[marcos[0]]); cw, ch = round((caja[2] - caja[0]) * .6), round((caja[3] - caja[1]) * .6)
    tira = Image.new("RGBA", (cw * len(ims), ch))  # los cuadros del giro, en una tira; se ven menos de medio segundo
    for i, m in enumerate(ims): tira.paste(m.crop(caja).resize((cw, ch), Image.LANCZOS), (i * cw, 0))
    tira.save(f"{d}/silla-giro.webp", quality=70, method=4, alpha_quality=50)
    guardar(ims[0].crop(caja), f"{d}/silla.webp")
    for n, dim in pz.items():
        if n.startswith("silla-"): continue
        im = limpio(Image.open(f"{s}/{n}.png"), amb); caja = im.getbbox(); out[n] = medida(caja, *dim); guardar(im.crop(caja), f"{d}/{n}.webp", CALIDAD.get(amb, 84))
    for f in os.listdir(s):  # las caras del recordatorio van sin recortar: todas miden lo mismo
        if f.startswith("c-"): os.makedirs(d + "/caras", exist_ok=True); Image.open(f"{s}/{f}").save(f"{d}/caras/{f[2:-4]}.webp", quality=86, method=6)
    for f in os.listdir(s):  # fotos para cuando se comparte el enlace: JPG, que WhatsApp siempre entiende
        if f.startswith("vista"): Image.open(f"{s}/{f}").convert("RGB").save(f"{d}/{f[:-4]}.jpg", quality=84, optimize=True, progressive=True)
    piezas[amb] = out
    if amb in SIN_MESA: lugares[amb] = datos
    elif mesa is None: mesa = datos
r = lambda v: [r(x) for x in v] if isinstance(v, list) else round(v, 4)
def lugar(d): return {"sitios": {k: r(v[:5]) for k, v in d["sitios"].items()}, "platos": {k: r(v[:5]) for k, v in d["platos"].items()}, "tu": r(d["tu"]), "platoTu": r(d["plato_tu"]), "centro": r(d["centro"])}
if mesa: base = {"camara": r(mesa["cam"]), **lugar(mesa)}
else: base = {k: antes[k] for k in ("camara", "sitios", "platos", "tu", "platoTu", "centro")}
fuera = {k: lugar(d) if "plato_tu" in d else d for k, d in lugares.items()}
json.dump({**base, "piezas": piezas, **({"lugares": fuera} if fuera else {})}, open(MEDIDAS, "w"), separators=(",", ":"))
