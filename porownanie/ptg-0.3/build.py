"""Oddzielny, prywatny prototyp 0.3. Używa zasobów z PTG Skate 13."""
import base64
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
OUT = ROOT / 'dist' / 'ptg-0.3.html'


def text(path):
    return path.read_text(encoding='utf-8')


def source(name):
    return text(HERE / 'src' / name)


def assets():
    files = {path.stem: path for path in (ROOT / 'assets').iterdir()}
    prefixes = {'.bin': '', '.jpg': 'data:image/jpeg;base64,', '.webp': 'data:image/webp;base64,'}
    entries = []
    for key in text(HERE / 'assets.txt').splitlines():
        path = files[key]
        payload = base64.b64encode(path.read_bytes()).decode('ascii')
        entries.append(f'{key}:"{prefixes[path.suffix]}{payload}"')
    return '\nconst ASSETS={' + ',\n'.join(entries) + '};'


def build():
    shared = ['body.js', 'board.js', 'assets.js', 'gfx.js']
    scripts = [
        assets(),
        text(ROOT / 'lib' / 'gfx.js'),
        source('world.js'),
        source('physics.js') + source('walk.js'),
        source('tricks.js'),
        source('pad.js'),
        *('\n' + text(ROOT / 'src' / name) for name in shared),
        source('skater.js').replace('/* WALK_POSE */', source('walkpose.js')),
        source('structures.js') + source('scene.js'),
        source('main.js'),
    ]
    blocks = ['<script>' + s.replace('</script', r'<\/script') + '</script>' for s in scripts]
    html = source('index.src.html').replace('<!--SCRIPTS-->', '\n'.join(blocks))
    OUT.parent.mkdir(exist_ok=True)
    OUT.write_bytes(html.encode('utf-8'))
    print(OUT)


if __name__ == '__main__':
    build()
