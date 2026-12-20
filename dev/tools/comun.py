"""Entorno común de las herramientas de render: Chrome, GPU, carpeta temporal y servidor local.
Variables de entorno opcionales:
  GL=nvidia|intel|swiftshader   con qué se renderiza (por defecto: nvidia en Windows, swiftshader en Linux)
  NOA_TMP=carpeta               archivos intermedios (por defecto: <temporal del sistema>/noa)
  NOA_URL=http://...            servidor local (por defecto http://127.0.0.1:5301)"""
import os, sys, json, shutil, subprocess, tempfile
from pathlib import Path
ROOT = Path(__file__).resolve().parents[2].as_posix()
TMP = Path(os.environ.get("NOA_TMP") or Path(tempfile.gettempdir()) / "noa"); TMP.mkdir(parents=True, exist_ok=True)
URL = os.environ.get("NOA_URL", "http://127.0.0.1:5301")
WIN = sys.platform == "win32"
GL = os.environ.get("GL") or ("nvidia" if WIN else "swiftshader")
def chrome():
    c = ["C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe"] if WIN else [shutil.which("google-chrome"), shutil.which("chromium")]
    for p in c:
        if p and os.path.exists(p): return p
    raise SystemExit("No encuentro Chrome")
ARGS = {"swiftshader": ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
        "nvidia": ["--use-angle=d3d11", "--force_high_performance_gpu", "--ignore-gpu-blocklist"],
        "intel": ["--use-angle=d3d11", "--force_low_power_gpu", "--ignore-gpu-blocklist"]}
async def launch(p, gl=None):
    return await p.chromium.launch(executable_path=chrome(), args=([] if WIN else ["--no-sandbox"]) + ARGS[gl or GL])
def recorrido():
    """KEYS, ITEMS y los u de cada fotograma, leídos de recorrido.js"""
    uri = Path(ROOT, "recorrido.js").as_uri()
    return json.loads(subprocess.check_output(["node", "--input-type=module", "-e", f"import({json.dumps(uri)}).then(m=>console.log(JSON.stringify({{k:m.KEYS,it:m.ITEMS,us:m.buildFrames(6,10)}})))"]))
