# Recorte do laço com IA (rembg, modelo isnet-general-use) + nó central preenchido.
# pip install rembg onnxruntime pillow numpy scipy
import sys, numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage
from rembg import remove, new_session
src, dst = sys.argv[1], sys.argv[2]
rgb = Image.open(src).convert('RGB')
A = np.asarray(remove(rgb, session=new_session('isnet-general-use')))[..., 3].astype(float)
# a IA deixa o nó meio transparente; ele fica cercado pelas alças, então preenchemos os "buracos"
solid = ndimage.binary_fill_holes(A > 100)
soft = np.asarray(Image.fromarray((solid * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.2))).astype(float)
alpha = np.where(ndimage.binary_erosion(solid, iterations=6), 255, np.maximum(A, np.minimum(soft, A * 1.6)))
out = rgb.convert('RGBA'); out.putalpha(Image.fromarray(alpha.clip(0, 255).astype(np.uint8)))
out = out.crop(out.getbbox()); out = out.resize((480, round(out.height * 480 / out.width)), Image.LANCZOS)
out.save(dst, 'WEBP', quality=88)
