# Remove o fundo branco das embalagens (flood fill a partir das bordas) e salva webp com transparência
import sys, numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage
src, dst, size = sys.argv[1], sys.argv[2], int(sys.argv[3])
thr = int(sys.argv[4]) if len(sys.argv) > 4 else 232  # quanto menor, mais sombra clara sai junto com o fundo
holes = len(sys.argv) > 5 and sys.argv[5] == 'buracos'  # tira também o branco preso dentro do objeto (vão do laço)
im = Image.open(src).convert('RGB')
a = np.asarray(im).astype(np.int16)
white = (a.min(axis=2) > thr) & ((a.max(axis=2) - a.min(axis=2)) < 18)
lab, _ = ndimage.label(white)
border = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
bg = white if holes else np.isin(lab, list(border))
# vão branco preso dentro da alça (não encosta na borda da foto): remove os "buracos" brancos do terço de cima
if not holes:
    H = a.shape[0]
    for l in range(1, lab.max() + 1):
        if l in border:
            continue
        ys = np.nonzero(lab == l)[0]
        if ys.size > 200 and ys.mean() < H * 0.3:
            bg |= lab == l
alpha = Image.fromarray(((~bg) * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(1.2))
out = im.convert('RGBA'); out.putalpha(alpha)
out = out.crop(out.getbbox())
w, h = out.size; s = size / max(w, h)
out = out.resize((max(1, round(w * s)), max(1, round(h * s))), Image.LANCZOS)
out.save(dst, 'WEBP', quality=88, method=6)
print(dst, out.size)
