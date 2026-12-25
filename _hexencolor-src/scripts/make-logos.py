"""Genera las variantes del logo a partir de brand/logo.png, sin redibujarlo.

Uso (desde _hexencolor-src):  pip install pillow  &&  python scripts/make-logos.py

- public/logo-oscuro.png   original recortado y reducido (tema oscuro)
- public/logo-claro.png    mismos trazos en negro, sin brillo (tema claro)
- public/favicon-oscuro.png / favicon-claro.png   el triángulo, 64x64
"""
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "brand" / "logo.png"
OUT = ROOT / "public"


def strokes_only(im: Image.Image) -> Image.Image:
    # El trazo es casi blanco y opaco; el halo es más oscuro o más transparente.
    # Se usa el brillo compuesto sobre negro (max(RGB) * alfa) con una rampa suave para conservar el antialias.
    lo, hi = 170, 235
    px = [max(r, g, b) * a // 255 for r, g, b, a in im.getdata()]
    alpha = Image.new("L", im.size)
    alpha.putdata([0 if v < lo else 255 if v > hi else (v - lo) * 255 // (hi - lo) for v in px])
    black = Image.new("RGBA", im.size, (0, 0, 0, 0))
    black.putalpha(alpha)
    return black


def crop(im: Image.Image, box_alpha: int, pad: int, region=None) -> Image.Image:
    if region:
        im = im.crop(region)
    bbox = im.getchannel("A").point(lambda v: 255 if v > box_alpha else 0).getbbox()
    l, t, r, b = bbox
    return im.crop((max(l - pad, 0), max(t - pad, 0), min(r + pad, im.width), min(b + pad, im.height)))


def square(im: Image.Image, size: int) -> Image.Image:
    side = max(im.size)
    canvas = Image.new("RGBA", (side, side), (0, 0, 0, 0))
    canvas.paste(im, ((side - im.width) // 2, (side - im.height) // 2))
    return canvas.resize((size, size), Image.LANCZOS)


def fit_width(im: Image.Image, width: int) -> Image.Image:
    return im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)


def main() -> None:
    src = Image.open(SRC).convert("RGBA")
    light = strokes_only(src)

    # Mismo recorte para ambas versiones, para que no salten al cambiar de tema.
    l, t, r, b = src.getchannel("A").point(lambda v: 255 if v > 24 else 0).getbbox()
    box = (l, t, r, b)
    fit_width(src.crop(box), 400).save(OUT / "logo-oscuro.png", optimize=True)
    fit_width(light.crop(box), 400).save(OUT / "logo-claro.png", optimize=True)

    # El triángulo está bajo el texto: se busca su caja por debajo de la línea de letras.
    _, text_t, _, _ = src.getchannel("A").point(lambda v: 255 if v > 200 else 0).getbbox()
    tri_region = (0, text_t + 60, src.width, src.height)
    square(crop(src, 40, 6, tri_region), 64).save(OUT / "favicon-oscuro.png", optimize=True)
    square(crop(light, 40, 2, tri_region), 64).save(OUT / "favicon-claro.png", optimize=True)


if __name__ == "__main__":
    main()
