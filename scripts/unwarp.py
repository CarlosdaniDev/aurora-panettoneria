# "Desentorta" a frente e a lateral das fotos das embalagens (perspectiva -> retângulo)
# para usar como textura na caixa 3D.
import numpy as np, sys
from PIL import Image
U = '/mnt/user-data/uploads/'
OUT = '/home/claude/aurora/src/assets/textures/'

def coeffs(dst, src):
    # PIL quer o mapeamento saída -> entrada
    A, B = [], []
    for (x, y), (u, v) in zip(dst, src):
        A += [[x, y, 1, 0, 0, 0, -u * x, -u * y], [0, 0, 0, x, y, 1, -v * x, -v * y]]
        B += [u, v]
    return np.linalg.solve(np.array(A, float), np.array(B, float)).tolist()

def warp(im, quad, size):
    w, h = size
    c = coeffs([(0, 0), (w, 0), (w, h), (0, h)], quad)
    return im.transform(size, Image.PERSPECTIVE, c, Image.BICUBIC)

# cantos (TL, TR, BR, BL) medidos nas fotos, já um pouco para dentro para não pegar a aresta
classico = dict(front=[(322, 434), (1436, 464), (1436, 1904), (322, 1770)],
                side=[(1446, 464), (1730, 376), (1730, 1680), (1446, 1904)])
quadro = dict(front=[(201, 261), (890, 298), (890, 1177), (201, 1097)],
              side=[(897, 298), (1068, 236), (1068, 1036), (897, 1177)])
boxes = {'classico': ('7675905c', classico), 'choco': ('a1d211e0', quadro), 'trufado': ('7dec112a', quadro),
         'zero': ('035d75eb', quadro), 'frutas': ('cdf03cc4', quadro)}
for name, (fid, q) in boxes.items():
    im = Image.open(U + fid + '-image.png').convert('RGB')
    warp(im, q['front'], (1024, 1229)).save(OUT + f'{name}-front.webp', 'WEBP', quality=88)
    warp(im, q['side'], (512, 768)).save(OUT + f'{name}-side.webp', 'WEBP', quality=86)
    print(name)
