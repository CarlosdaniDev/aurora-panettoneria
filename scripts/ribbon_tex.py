# Gera a textura da fita de cetim do embrulho (mesmas cores do laço).
# Fita lisa e chata: a cor varia AO LONGO do comprimento (dobras suaves), não de um lado ao outro
# (degradê de lado a lado é o que dava cara de "cano").
import numpy as np
from PIL import Image, ImageFilter
rng = np.random.default_rng(7)
W, H = 96, 1024                      # largura da fita x comprimento (repete na vertical)
base = np.array([196, 166, 118.])
dark = np.array([150, 112, 64.])
light = np.array([246, 234, 206.])
y = np.arange(H)[:, None] / H
# reflexos longos e suaves ao longo da fita (periódicos para emendar sem costura)
sheen = (0.5 + 0.30 * np.sin(2 * np.pi * (y * 2 + 0.1)) + 0.18 * np.sin(2 * np.pi * (y * 5 + 0.37))
         + 0.10 * np.sin(2 * np.pi * (y * 11 + 0.71)))
sheen = np.clip(sheen, 0, 1)
x = np.arange(W)[None, :] / (W - 1)
# leve diferença de luz entre as metades (fita um pouco torcida), bem sutil
tilt = 0.08 * (x - 0.5)
t = np.clip(sheen + tilt, 0, 1)[..., None]
img = np.where(t < 0.5, dark + (base - dark) * (t / 0.5), base + (light - base) * ((t - 0.5) / 0.5))
# trama do cetim: fios finos na diagonal
weave = rng.normal(0, 1, (H, W))
weave = np.asarray(Image.fromarray(((weave * 30) + 128).clip(0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.6))).astype(float) - 128
yy, xx = np.mgrid[0:H, 0:W]
diag = np.sin((xx + yy) * 1.9) * 3
img += (weave * 0.18 + diag)[..., None]
# bordas: ourela costurada (linha escura na beira + pespontos claros), como na fita do laço
for e in (0, W - 1):
    img[:, e] *= 0.72
img[:, 1] *= 0.86; img[:, W - 2] *= 0.86
stitch = ((yy // 6) % 2 == 0)
for col in (5, W - 6):
    img[stitch[:, col], col] = img[stitch[:, col], col] * 0.7 + light * 0.3
Image.fromarray(img.clip(0, 255).astype(np.uint8)).save('/home/claude/aurora/src/assets/gift/ribbon.webp', 'WEBP', quality=88)
Image.fromarray(img.clip(0, 255).astype(np.uint8)).transpose(Image.ROTATE_90).save('/home/claude/aurora/src/assets/gift/ribbon-h.webp', 'WEBP', quality=88)
