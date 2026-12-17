"""Đóng gói hai trang HTML độc lập, dùng được khi không có mạng."""
import base64
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SRC = ROOT / "src"
DIST = ROOT / "dist"
# Các phần dùng chung một phạm vi JavaScript. Khởi tạo cảnh trước vòng lặp.
ORDER = "scene traffic road webcam controls race world audio lighting gestures garage fleet motion presentation driver finish wardrobe director main".split()


def read(path):
    return path.read_text(encoding="utf-8")


def build():
    DIST.mkdir(exist_ok=True)
    template = read(SRC / "index.html")
    source = "\n".join(read(SRC / f"{name}.js") for name in ORDER)
    template = template.replace("@@style@@", read(SRC / "style.css"))
    template = template.replace("@@runtime@@", read(ROOT / "vendor/runtime.js"))
    template = template.replace("@@source@@", source)
    for mode in ("game", "slides"):
        page = template.replace('<html lang="vi">', f'<html lang="vi" data-mode="{mode}">')
        if mode == "slides":
            page = page.replace("</style>",read(SRC / "stage.css")+"</style>")
            # Slide chỉ mô phỏng bàn tay. Bỏ bộ nhận diện webcam để giảm kích thước.
            page = re.sub(r'<script [^>]*id="(?:workerData|loaderData|wasmData|modelData|bolideData)"[^>]*>.*?</script>', "", page, flags=re.S)
            page = page.replace("@@pit.png@@", "")
        for name in set(re.findall(r"@@([\w.-]+)@@", page)):
            data = (ROOT / "assets" / name).read_bytes()
            page = page.replace(f"@@{name}@@", base64.b64encode(data).decode("ascii"))
        (DIST / f"{mode}.html").write_text(page, encoding="utf-8")


if __name__ == "__main__":
    build()
