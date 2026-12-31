"""Build the offline edition with Python's standard library."""
from pathlib import Path
import base64, gzip, html, json, re

root = Path(__file__).resolve().parents[1]
def read(path):
    return (root / path).read_text(encoding='utf8')

def encode(data):
    return base64.b64encode(data).decode('ascii')

def asset(path, mime):
    return 'data:' + mime + ';base64,' + encode(path.read_bytes())

modules = {}
def bundle(path):
    path = path.resolve()
    name = path.relative_to(root).as_posix()
    if name not in modules:
        def link(match):
            return match[1] + json.dumps('@inline/' + bundle(path.parent / match[2]))
        source = re.sub(r'''(\bfrom\s*)["'](\.{1,2}/[^"']+\.js)["']''', link, read(path))
        source = source.replace('new URL("../assets/audio/fireworks.mp3", import.meta.url)',
                                json.dumps(asset(root/'assets/audio/fireworks.mp3', 'audio/mpeg')))
        modules[name] = source
    return name

page = read('index.html')
css = re.sub(r'url\(([^)]+\.woff2)\)', lambda m: 'url(' + asset(root/'src'/m[1], 'font/woff2') + ')', read('src/style.css'))
page = page.replace('<link rel="stylesheet" href="src/style.css" />', '<style>\n' + css + '</style>')
page = re.sub(r'import\("\./([^"]+\.js)"\)', lambda m: 'import(urls["' + bundle(root/m[1]) + '"])', page)
payload = encode(gzip.compress(json.dumps(modules,ensure_ascii=False).encode(),mtime=0))
loader = r"""
        const bytes = Uint8Array.from(atob("PAYLOAD"), ch => ch.charCodeAt(0));
        const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"));
        const sources = await new Response(stream).json();
        const urls = Object.create(null);
        for (const [name, code] of Object.entries(sources)) {
          const linked = code.replace(/"@inline\/([^"]+)"/g, (_, key) => JSON.stringify(urls[key]));
          urls[name] = URL.createObjectURL(new Blob([linked], {type:"text/javascript"}));
        }
""".replace('PAYLOAD', payload)
page = page.replace('const core = import(',loader+'        const core = import(')
page = page.replace('Check your connection and WebGL 2.', 'Open in a recent Chrome or Edge browser with WebGL 2 enabled.')
credits = [line for line in read('README.md').splitlines() if line.startswith('- Fireworks audio')]
credits.extend(read(p) for p in sorted((root/'assets').rglob('*-LICENSE.txt')))
page = page.replace('</body>', '<pre hidden>' + html.escape('\n\n'.join(credits)) + '</pre>\n  </body>')
out = root/'dist'/'2027.html'
out.parent.mkdir(exist_ok=True)
out.write_bytes(page.encode())
print(len(modules), 'modules;', out.stat().st_size, 'bytes')
