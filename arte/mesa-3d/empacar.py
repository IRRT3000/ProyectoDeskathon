"""Recorta cada pieza, la pasa a webp y junta las medidas en datos.js"""
import json,os,glob
from PIL import Image
K=340; D={}
from PIL import ImageChops, ImageDraw, ImageFilter
BASE={"dia":14,"noche":34,"gala":30}
def limpio(im):
    """Quita la mancha tenue que deja la mesa y desvanece la sombra antes de la orilla de la foto."""
    r,g,b,a=im.split(); m=BASE[amb]; w,h=im.size
    a=a.point(lambda v:0 if v<m else (min(255,int((v-m)*255/(255-m)*(1 if v>200 else .85)))))
    if w==280: # platos: solo la sombra pegada al plato
        m2={"dia":m,"noche":60,"gala":95}[amb]; a=im.split()[3].point(lambda v:max(0,int((v-m2)*255/(255-m2))))
    if w<500: return Image.merge("RGBA",(r,g,b,a))
    o=Image.new("L",(w,h),0); ImageDraw.Draw(o).rectangle((60,60,w-60,h-60),fill=255); a=ImageChops.multiply(a,o.filter(ImageFilter.GaussianBlur(26)))
    return Image.merge("RGBA",(r,g,b,a))
import sys
for amb in sys.argv[1:] or ("dia","noche","gala"):
    s=f"sal/{amb}"; os.makedirs(f"web/{amb}",exist_ok=True)
    d=json.load(open(s+"/datos.json")); pz={**json.load(open(s+"/cosas.json")),**(json.load(open(s+"/gente.json")) if os.path.exists(s+"/gente.json") else {})}
    f=Image.open(s+"/fondo.png").convert("RGB"); f=f.resize((round(d["cam"][2]*K),round(d["cam"][3]*K)),Image.LANCZOS); f.save(f"web/{amb}/fondo.webp",quality=84,method=3,alpha_quality=90)
    out={}
    def guarda(nombre,im,w,h,sube,caja,ruta):
        x0,y0,x1,y1=caja; e=K/400
        out[nombre]=[round(x0/400-w/2,4),round(h/2+sube-y0/400,4),round((x1-x0)/400,4),round((y1-y0)/400,4)]
        im.crop(caja).resize((round((x1-x0)*e),round((y1-y0)*e)),Image.LANCZOS).save(ruta,quality=84,method=3,alpha_quality=90)
    marcos=sorted(n for n in pz if n.startswith("silla-")); ims=[limpio(Image.open(f"{s}/{n}.png")) for n in marcos]
    c=[i.getbbox() for i in ims]; caja=(min(x[0] for x in c),min(x[1] for x in c),max(x[2] for x in c),max(x[3] for x in c))
    w,h,sb=pz[marcos[0]]; cw,ch=caja[2]-caja[0],caja[3]-caja[1]; tira=Image.new("RGBA",(cw*len(ims),ch))
    for i,m in enumerate(ims): tira.paste(m.crop(caja),(i*cw,0))
    out["silla"]=[round(caja[0]/400-w/2,4),round(h/2+sb-caja[1]/400,4),cw/400,ch/400]; tira.resize((round(cw*.85)*len(ims),round(ch*.85)),Image.LANCZOS).save(f"web/{amb}/silla.webp",quality=84,method=3,alpha_quality=90)
    for n,(w,h,sb) in pz.items():
        if n.startswith("silla-") or n.startswith("p-") and not os.path.exists(f"{s}/{n}.png"): continue
        im=limpio(Image.open(f"{s}/{n}.png")); guarda(n,im,w,h,sb,im.getbbox(),f"web/{amb}/{n}.webp")
    D[amb]={"cam":d["cam"],"sitios":d["sitios"],"platos":d["platos"],"tu":d["tu"],"platoTu":d["plato_tu"],"centro":d["centro"],"p":out}
open("web/datos.js","w").write("window.D="+json.dumps(D,separators=(",",":")))
for a in D: print(a,sum(os.path.getsize(x) for x in glob.glob(f"web/{a}/*"))//1024,"KB", os.path.getsize(f"web/{a}/fondo.webp")//1024, os.path.getsize(f"web/{a}/silla.webp")//1024)
