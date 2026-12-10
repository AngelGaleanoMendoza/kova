"""Recorta el frasco de cada foto de assets/products/ y lo guarda sin fondo en assets/bottles/.

Uso (una sola vez: pip install "rembg[cpu]" pillow scipy):
    python tools/recortar_frascos.py assets/products assets/bottles [id ...]

Para un perfume nuevo, agrega su id a P con la altura (0 a 1) del tope del tapón, la base,
el centro del tapón y puntos del cuerpo; si el recorte sale incompleto, suma puntos en EXTRA.
Si un perfume no tiene recorte, la web usa su foto normal.
"""
import sys, os
from rembg import remove, new_session
from PIL import Image, ImageFilter
import numpy as np
from scipy import ndimage
src, dst = sys.argv[1], sys.argv[2]
solo = sys.argv[3:]
os.makedirs(dst, exist_ok=True)
# id: (tope del tapón, base, y del tapón, puntos del cuerpo, negativo a la derecha?)
P = {
 "212-sexy-women": (.38,.99,.45,[.6,.75,.9],True),
 "212-vip-women": (.32,.99,.40,[.6,.75,.9],True),
 "212-women": (.322,.99,.40,[.6,.75,.9],True),
 "acqua-di-parisis": (.42,.93,.46,[.65,.8],True),
 "ariana-grande-cloud": (.40,.87,.47,[.62,.8],True),
 "club-de-nuit-intense-man": (.45,.97,.52,[.7,.88],True),
 "club-de-nuit-woman": (.44,.97,.48,[.7,.88],True),
 "hawas-elixir": (.41,.98,.46,[.7,.88],True),
 "hawas-fire": (.43,.99,.47,[.7,.88],True),
 "hawas-kobra": (.40,.99,.44,[.7,.88],True),
 "odyssey-mandarin-sky": (.43,.98,.50,[.72,.88],False),
 "odyssey-mandarin-vintage": (.45,.98,.52,[.72,.88],False),
 "odyssey-white": (.43,.98,.50,[.72,.88],False),
 "odyssey-wild-one": (.43,.98,.50,[.72,.88],False),
 "valentino-born-in-roma": (.40,.93,.46,[.68,.82],True),
}
# puntos extra (x, y, 1=frasco / 0=no) para fotos difíciles
EXTRA = {
 "club-de-nuit-intense-man": [(.5,.49,1),(.5,.56,1),(.62,.5,1),(.38,.5,1),(.03,.8,0),(.97,.8,0),(.2,.45,0),(.8,.45,0)],
 "odyssey-mandarin-sky": [(.5,.47,1),(.5,.53,1),(.35,.5,1),(.65,.5,1),(.5,.62,1),(.5,.38,0)],
 "212-women": [(.15,.3,0),(.85,.3,0),(.42,.29,0),(.62,.3,0),(.5,.37,1)],
}
ses = new_session("sam")
for n,(top,bot,cap,body,der) in P.items():
    if solo and n not in solo: continue
    im = Image.open(os.path.join(src, n + ".jpg")).convert("RGB"); W, H = im.size
    pr = [{"type": "rectangle", "data": [0, int(H*(top-.015)), W-1, min(H-1, int(H*(bot+.01)))], "label": 1},
          {"type": "point", "data": [int(W*.5), int(H*cap)], "label": 1}]
    pr += [{"type": "point", "data": [int(W*.5), int(H*y)], "label": 1} for y in body]
    pr += [{"type": "point", "data": [int(W*.5), int(H*.12)], "label": 0},
           {"type": "point", "data": [int(W*.08), int(H*cap)], "label": 0}]
    if der: pr.append({"type": "point", "data": [int(W*.92), int(H*cap)], "label": 0})
    pr += [{"type": "point", "data": [int(W*x), int(H*y)], "label": l} for x, y, l in EXTRA.get(n, [])]
    m = np.array(remove(im, session=ses, sam_prompt=pr, only_mask=True, post_process_mask=True)) > 127
    m[: int(H*(top-.012))] = False; m[min(H, int(H*(bot+.012))):] = False   # fuera del frasco
    lab, k = ndimage.label(m)
    if k > 1:                                                               # solo la pieza más grande
        tam = ndimage.sum(m, lab, range(1, k + 1)); m = lab == (1 + int(np.argmax(tam)))
    m = ndimage.binary_closing(m, iterations=3)
    m = ndimage.binary_fill_holes(m)                                        # tapa huecos internos
    a = Image.fromarray((m * 255).astype("uint8")).filter(ImageFilter.GaussianBlur(.8))
    out = im.convert("RGBA"); out.putalpha(a)
    bb = a.point(lambda v: 255 if v > 20 else 0).getbbox()
    out = out.crop(bb); out.save(os.path.join(dst, n + ".webp"), "WEBP", quality=90, method=6)
    print(n, out.size, flush=True)
