"""Paper for the turning pages of The Codex, without the scholar's gloves.

The book close-ups show gloved hands holding the bottom corners. The turning leaves are printed on crops of the
same photograph, so without this they would carry a glove with them as they turn. This script makes:
  - clean page textures: the glove regions filled with paper cloned from just above them
  - a hands layer: the gloves cut out of the photograph (alpha), laid over the leaves so the hands keep holding
    the book while the pages turn underneath
Usage: python3 scripts/book-paper.py  (reads media/scenes/v2/book*.png, writes public/scenes/book-*.webp)
"""
from PIL import Image, ImageFilter, ImageChops

SRC = 'media/scenes/v2'
OUT = 'public/scenes'


def box(im, r):
    W, H = im.size
    return (round(r[0] * W), round(r[1] * H), round((r[0] + r[2]) * W), round((r[1] + r[3]) * H))


def glove_mask(im, regions, thresh=105):
    """White where a dark glove covers the paper, inside the given regions (fractions), feathered."""
    W, H = im.size
    lum = im.convert('L')
    mask = Image.new('L', (W, H), 0)
    for r in regions:
        b = box(im, r)
        dark = lum.crop(b).point(lambda v: 255 if v < thresh else 0)
        # close small holes in the glove texture, then grow a little past its edge
        dark = dark.filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.MinFilter(5)).filter(ImageFilter.MaxFilter(5))
        mask.paste(dark, b[:2])
    return mask.filter(ImageFilter.GaussianBlur(1.6))


def clean(im, mask, page, dx):
    """The page crop with the masked part replaced by paper from `dx` px to the side (same height on the page,
    so the same light), its tone matched to the paper around the glove."""
    from PIL import ImageStat
    b = box(im, page)
    crop = im.crop(b)
    src = im.crop((b[0] + dx, b[1], b[2] + dx, b[3]))
    # well past the glove, so its soft shadow on the paper goes too
    m = mask.crop(b).point(lambda v: 255 if v > 20 else 0).filter(ImageFilter.MaxFilter(31)).filter(ImageFilter.MaxFilter(15)).filter(ImageFilter.GaussianBlur(9))
    ring = ImageChops.subtract(m.filter(ImageFilter.MaxFilter(41)), m.filter(ImageFilter.MaxFilter(11))).point(lambda v: 255 if v > 128 else 0)
    want = ImageStat.Stat(crop, ring).mean
    have = ImageStat.Stat(src, ring).mean
    src = Image.merge('RGB', [ch.point(lambda v, d=w - h: max(0, min(255, round(v + d)))) for ch, w, h in zip(src.split(), want, have)])
    return Image.composite(src, crop, m)


def hands(im, mask, surface):
    b = box(im, surface)
    out = im.crop(b).convert('RGBA')
    out.putalpha(mask.crop(b))
    return out


# desktop: the open book straight on, both pages
im = Image.open(f'{SRC}/book.png').convert('RGB')
PAGE_L = [0.17, 0.105, 0.327, 0.755]
PAGE_R = [0.501, 0.105, 0.327, 0.755]
SPREAD = [0.17, 0.105, 0.658, 0.755]
m = glove_mask(im, [[0.12, 0.69, 0.11, 0.22], [0.78, 0.69, 0.09, 0.2]])
clean(im, m, PAGE_L, 260).save(f'{OUT}/book-leaf-l.webp', quality=86, method=6)
clean(im, m, PAGE_R, -260).save(f'{OUT}/book-leaf-r.webp', quality=86, method=6)
hands(im, m, SPREAD).save(f'{OUT}/book-hands.webp', quality=86, method=6)

# phones: the right-hand page, tall
im = Image.open(f'{SRC}/book-phone.png').convert('RGB')
PAGE_P = [0.06, 0.12, 0.855, 0.755]
m = glove_mask(im, [[0.76, 0.76, 0.24, 0.16]])
clean(im, m, PAGE_P, -300).save(f'{OUT}/book-phone-leaf.webp', quality=86, method=6)
hands(im, m, PAGE_P).save(f'{OUT}/book-phone-hands.webp', quality=86, method=6)
print('ok')
