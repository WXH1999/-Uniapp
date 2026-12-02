"""Generate Sichuan mahjong faces: 万 / 条 / 筒 only (no honors)."""

from __future__ import annotations

from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

W, H = 160, 224
OUT = Path(__file__).resolve().parents[1] / "src" / "static" / "tiles"

WAN = "一二三四五六七八九"
GREEN = "#1A8F3C"
GREEN_DARK = "#0F6A2A"
GREEN_LEAF = "#2DB85A"
BLUE = "#1C6CB8"
BLUE_DARK = "#0D4A86"
RED = "#D42032"
INK = "#1B1B1B"
FACE = "#FFF9F0"
EDGE = "#1F7A4A"


def load_font(size: int) -> ImageFont.FreeTypeFont:
    for path, index in (
        (r"C:\Windows\Fonts\simkai.ttf", 0),
        (r"C:\Windows\Fonts\simhei.ttf", 0),
        (r"C:\Windows\Fonts\msyh.ttc", 0),
        (r"C:\Windows\Fonts\Deng.ttf", 0),
    ):
        try:
            return ImageFont.truetype(path, size=size, index=index)
        except OSError:
            continue
    return ImageFont.load_default()


def new_face() -> tuple[Image.Image, ImageDraw.ImageDraw]:
    img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    shadow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(shadow).rounded_rectangle((10, 12, W - 2, H - 2), 18, fill=(20, 40, 28, 50))
    img = Image.alpha_composite(img, shadow.filter(ImageFilter.GaussianBlur(3)))
    draw = ImageDraw.Draw(img)
    draw.rounded_rectangle((4, 4, W - 6, H - 6), 18, fill=EDGE)
    draw.rounded_rectangle((6, 5, W - 16, H - 16), 15, fill="#E8DCC6")
    draw.rounded_rectangle((9, 8, W - 19, H - 19), 13, fill=FACE)
    draw.rounded_rectangle((13, 12, W - 23, H - 23), 10, outline="#E2D4BE", width=2)
    return img, draw


def center_text(
    draw: ImageDraw.ImageDraw,
    box: tuple[int, int, int, int],
    text: str,
    font: ImageFont.FreeTypeFont,
    fill: str,
) -> None:
    x0, y0, x1, y1 = box
    bbox = draw.textbbox((0, 0), text, font=font)
    tw, th = bbox[2] - bbox[0], bbox[3] - bbox[1]
    x = x0 + (x1 - x0 - tw) / 2 - bbox[0]
    y = y0 + (y1 - y0 - th) / 2 - bbox[1]
    draw.text((x, y), text, font=font, fill=fill)


def draw_wan(n: int) -> Image.Image:
    img, draw = new_face()
    center_text(draw, (14, 16, W - 22, 118), WAN[n - 1], load_font(86), INK)
    center_text(draw, (18, 112, W - 26, H - 28), "万", load_font(62), RED)
    return img


def bamboo(draw: ImageDraw.ImageDraw, x: float, y: float, h: float = 38) -> None:
    x, y, h = int(x), int(y), int(h)
    draw.rounded_rectangle((x - 6, y, x + 6, y + h), 5, fill=GREEN)
    draw.line((x - 4, y + int(h * 0.3), x + 4, y + int(h * 0.3)), fill=GREEN_DARK, width=2)
    draw.line((x - 4, y + int(h * 0.62), x + 4, y + int(h * 0.62)), fill=GREEN_DARK, width=2)
    draw.ellipse((x - 5, y - 6, x + 8, y + 6), fill=GREEN_LEAF)
    draw.polygon([(x + 5, y - 1), (x + 18, y - 12), (x + 7, y + 8)], fill=GREEN_LEAF)


def draw_bird(draw: ImageDraw.ImageDraw) -> None:
    cx, cy = W // 2 - 6, 86
    draw.polygon([(cx + 18, cy + 8), (cx + 52, cy - 6), (cx + 46, cy + 16), (cx + 16, cy + 20)], fill=GREEN_DARK)
    draw.ellipse((cx - 8, cy - 4, cx + 30, cy + 36), fill=GREEN)
    draw.ellipse((cx + 2, cy + 4, cx + 28, cy + 28), fill=GREEN_LEAF)
    draw.ellipse((cx - 30, cy - 18, cx - 2, cy + 10), fill=GREEN)
    draw.ellipse((cx - 24, cy - 12, cx - 14, cy - 2), fill="#FFFDF8")
    draw.ellipse((cx - 21, cy - 9, cx - 16, cy - 4), fill=INK)
    draw.polygon([(cx - 30, cy - 6), (cx - 46, cy - 1), (cx - 30, cy + 4)], fill="#E39B12")
    bamboo(draw, cx + 2, 148, 28)


def bamboo_positions(n: int) -> list[tuple[float, float]]:
    cx = W / 2 - 8
    if n == 2:
        return [(cx, 40), (cx, 122)]
    if n == 3:
        return [(cx, 36), (cx - 28, 128), (cx + 28, 128)]
    if n == 4:
        return [(cx - 24, 52), (cx + 24, 52), (cx - 24, 128), (cx + 24, 128)]
    if n == 5:
        return [(cx - 24, 40), (cx + 24, 40), (cx, 96), (cx - 24, 152), (cx + 24, 152)]
    if n == 6:
        return [
            (cx - 24, 34),
            (cx + 24, 34),
            (cx - 24, 96),
            (cx + 24, 96),
            (cx - 24, 158),
            (cx + 24, 158),
        ]
    if n == 7:
        return [
            (cx - 26, 30),
            (cx, 30),
            (cx + 26, 30),
            (cx, 96),
            (cx - 26, 162),
            (cx, 162),
            (cx + 26, 162),
        ]
    if n == 8:
        return [
            (cx - 24, 26),
            (cx + 24, 26),
            (cx - 24, 72),
            (cx + 24, 72),
            (cx - 24, 118),
            (cx + 24, 118),
            (cx - 24, 164),
            (cx + 24, 164),
        ]
    return [
        (cx - 26, 30),
        (cx, 30),
        (cx + 26, 30),
        (cx - 26, 96),
        (cx, 96),
        (cx + 26, 96),
        (cx - 26, 162),
        (cx, 162),
        (cx + 26, 162),
    ]


def draw_sou(n: int) -> Image.Image:
    img, draw = new_face()
    if n == 1:
        draw_bird(draw)
        return img
    height = 46 if n <= 3 else 36
    for x, y in bamboo_positions(n):
        bamboo(draw, x, y, height)
    return img


def coin(draw: ImageDraw.ImageDraw, x: float, y: float, r: float, color: str) -> None:
    x, y, r = int(x), int(y), int(r)
    dark = BLUE_DARK if color == BLUE else "#8E1524"
    draw.ellipse((x - r, y - r, x + r, y + r), fill=color, outline=dark, width=2)
    inner = max(6, r - 6)
    draw.ellipse((x - inner, y - inner, x + inner, y + inner), outline="#F3F7FC", width=3)
    hole = max(3, r // 4)
    draw.ellipse((x - hole, y - hole, x + hole, y + hole), fill="#F7FBFF")


def draw_one_pin(draw: ImageDraw.ImageDraw) -> None:
    cx, cy = W // 2 - 6, H // 2 - 6
    r = 46
    draw.ellipse((cx - r, cy - r, cx + r, cy + r), fill=BLUE, outline=BLUE_DARK, width=3)
    draw.ellipse((cx - 34, cy - 34, cx + 34, cy + 34), outline="#F4F8FC", width=4)
    draw.ellipse((cx - 18, cy - 18, cx + 18, cy + 18), fill="#F7FBFF")
    draw.ellipse((cx - 8, cy - 10, cx + 2, cy), fill=RED)
    draw.ellipse((cx - 2, cy - 10, cx + 8, cy), fill="#2DB85A")
    draw.ellipse((cx - 6, cy - 2, cx + 6, cy + 10), fill="#E39B12")


def pin_layout(n: int) -> list[tuple[float, float, str]]:
    cx, cy = W / 2 - 6, H / 2 - 4
    blue, red = BLUE, RED
    if n == 2:
        return [(cx, cy - 38, blue), (cx, cy + 38, blue)]
    if n == 3:
        return [(cx, cy - 44, blue), (cx - 24, cy + 20, blue), (cx + 24, cy + 20, blue)]
    if n == 4:
        return [
            (cx - 24, cy - 30, blue),
            (cx + 24, cy - 30, blue),
            (cx - 24, cy + 30, blue),
            (cx + 24, cy + 30, blue),
        ]
    if n == 5:
        return [
            (cx - 26, cy - 34, blue),
            (cx + 26, cy - 34, blue),
            (cx, cy, red),
            (cx - 26, cy + 34, blue),
            (cx + 26, cy + 34, blue),
        ]
    if n == 6:
        return [
            (cx - 24, cy - 44, blue),
            (cx + 24, cy - 44, blue),
            (cx - 24, cy, blue),
            (cx + 24, cy, blue),
            (cx - 24, cy + 44, blue),
            (cx + 24, cy + 44, blue),
        ]
    if n == 7:
        return [
            (cx - 26, cy - 48, blue),
            (cx, cy - 48, blue),
            (cx + 26, cy - 48, blue),
            (cx, cy, red),
            (cx - 26, cy + 48, blue),
            (cx, cy + 48, blue),
            (cx + 26, cy + 48, blue),
        ]
    if n == 8:
        return [
            (cx - 24, cy - 54, blue),
            (cx + 24, cy - 54, blue),
            (cx - 24, cy - 18, blue),
            (cx + 24, cy - 18, blue),
            (cx - 24, cy + 18, blue),
            (cx + 24, cy + 18, blue),
            (cx - 24, cy + 54, blue),
            (cx + 24, cy + 54, blue),
        ]
    return [
        (cx - 26, cy - 48, blue),
        (cx, cy - 48, blue),
        (cx + 26, cy - 48, blue),
        (cx - 26, cy, blue),
        (cx, cy, red),
        (cx + 26, cy, blue),
        (cx - 26, cy + 48, blue),
        (cx, cy + 48, blue),
        (cx + 26, cy + 48, blue),
    ]


def draw_pin(n: int) -> Image.Image:
    img, draw = new_face()
    if n == 1:
        draw_one_pin(draw)
        return img
    for x, y, color in pin_layout(n):
        coin(draw, x, y, 17, color)
    return img


def save(img: Image.Image, name: str) -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    img.save(OUT / f"{name}.png", "PNG")


def main() -> None:
    for i in range(1, 10):
        save(draw_wan(i), f"w{i}")
        save(draw_sou(i), f"t{i}")
        save(draw_pin(i), f"p{i}")
    for old in OUT.glob("z*.png"):
        old.unlink()
    print(f"wrote 27 Sichuan tiles to {OUT}")


if __name__ == "__main__":
    main()
