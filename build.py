"""Đóng gói hai trang HTML độc lập, dùng được khi không có mạng."""
import base64
import gzip
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SRC = ROOT / "src"
DIST = ROOT / "dist"
# Các phần dùng chung một phạm vi JavaScript. Khởi tạo cảnh trước vòng lặp.
ORDER = "scene traffic road webcam controls race world audio lighting gestures garage fleet motion presentation driver finish wardrobe director story instruments dynamics main".split()


def read(path):
    return path.read_text(encoding="utf-8")


def build():
    DIST.mkdir(exist_ok=True)
    template = read(SRC / "index.html")
    source = "\n".join(read(SRC / f"{name}.js") for name in ORDER)
    template = template.replace("@@style@@", read(SRC / "style.css") + "\n" + read(SRC / "instruments.css"))
    template = template.replace("@@runtime@@", read(ROOT / "vendor/runtime.js"))
    template = template.replace("@@source@@", source)
    # Nén mô hình một lần cho cả hai trang. Chrome giải nén bằng luồng gốc.
    packed = {}
    for name in ("aventador.glb", "ferrari.glb", "bmw.glb", "bolide.glb"):
        packed[name] = gzip.compress((ROOT / "assets" / name).read_bytes(), compresslevel=4, mtime=0)
    for mode in ("game", "slides"):
        page = template.replace('<html lang="vi">', f'<html lang="vi" data-mode="{mode}">')
        if mode == "slides":
            page = page.replace("</style>",read(SRC / "stage.css")+"</style>")
            # Slide chỉ mô phỏng bàn tay. Bỏ bộ nhận diện webcam để giảm kích thước.
            page = re.sub(r'<script [^>]*id="(?:workerData|loaderData|wasmData|modelData)"[^>]*>.*?</script>', "", page, flags=re.S)
            page = page.replace("@@pit.png@@", "")
            page = re.sub(r"@@[\w.-]+\.mp3@@", "", page)
        def asset(match):
            name = match.group(1)
            data = packed.get(name) or (ROOT / "assets" / name).read_bytes()
            return base64.b64encode(data).decode("ascii")

        page = re.sub(r"@@([\w.-]+)@@", asset, page)
        (DIST / f"{mode}.html").write_text(page, encoding="utf-8")


if __name__ == "__main__":
    build()
