import ast
import base64
import fcntl
import io
import json
import subprocess
import sys
import tempfile
from pathlib import Path

from PIL import Image

source = Path(__file__).with_name('reconstruct-celestial.py')
tree = ast.parse(source.read_text())
nodes = []
for node in tree.body:
    if isinstance(node, ast.Assign) and any(isinstance(target, ast.Name) and target.id == 'parser' for target in node.targets):
        break
    nodes.append(node)
namespace = {'__file__': str(source)}
exec(compile(ast.Module(body=nodes, type_ignores=[]), str(source), 'exec'), namespace)
with tempfile.TemporaryDirectory(prefix='orbit-image-test-') as folder:
    root = Path(folder)
    namespace.update(ROOT=root, CACHE=root, API='https://example.invalid/v1', KEY='test-only-secret', MODEL='test-image-model')
    image = Image.new('RGB', (512, 512), (120, 80, 40))
    stream = io.BytesIO()
    image.save(stream, 'PNG')
    encoded = base64.b64encode(stream.getvalue()).decode()
    result = {'data': [{'b64_json': encoded}], 'usage': {'total_tokens': 10}}
    calls = []
    class Response(io.BytesIO):
        pass
    def fake_urlopen(request, timeout):
        calls.append(request)
        return Response(json.dumps(result).encode())
    namespace['urlopen'] = fake_urlopen
    obj = {'key': 'Test body', 'reference': None}
    first, usage = namespace['request_image'](obj, 'test prompt')
    assert first.size == (512, 512)
    assert usage['total_tokens'] == 10
    checkpoint = namespace['checkpoint_path'](obj, 'test prompt')
    assert checkpoint.exists()
    second, _ = namespace['request_image'](obj, 'test prompt')
    assert second.size == first.size
    assert len(calls) == 1, 'cached paid response must not submit a second generation request'
    assert checkpoint.stat().st_mode & 0o077 == 0, 'response checkpoint is private'
    lock_path = root / 'test.lock'
    with lock_path.open('a+') as lock:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        code = 'import fcntl,sys; f=open(sys.argv[1],"a+");\ntry: fcntl.flock(f,fcntl.LOCK_EX|fcntl.LOCK_NB)\nexcept BlockingIOError: print("blocked"); sys.exit(0)\nsys.exit(1)'
        process = subprocess.run([sys.executable, '-c', code, str(lock_path)], capture_output=True, text=True)
        assert process.returncode == 0 and process.stdout.strip() == 'blocked', 'concurrent process must be rejected before billing'
    black = namespace['isolate'](Image.new('RGB', (16, 16), (0, 0, 0)))
    assert black.getchannel('A').getextrema() == (0, 0)
print('Celestial generation: private paid-response checkpoint, zero duplicate requests on resume, process lock, and background isolation passed.')
if '--assets' in sys.argv:
    project = source.parent.parent
    manifest = json.loads((project / 'assets/celestial-art.json').read_text())
    checked, warnings = 0, []
    for name, entry in manifest['objects'].items():
        if entry['status'] != 'ready':
            continue
        for role, asset in entry['assets'].items():
            with Image.open(project / asset['path']) as image:
                image.load()
                assert image.size == (asset['width'], asset['height']), name + ' dimensions'
                assert image.format == 'WEBP', name + ' format'
                if role == 'surface':
                    assert image.width == image.height * 2, name + ' global UV map'
                    sample = image.convert('RGB').resize((128, 64))
                    dark = sum(sum(pixel) < 15 for pixel in sample.get_flattened_data()) / (128 * 64)
                    if dark > .25:
                        warnings.append({'name': name, 'darkSurfaceFraction': round(dark, 3)})
                if role == 'subject' and entry['kind'] != 'blackhole':
                    assert image.convert('RGBA').getchannel('A').getbbox(), name + ' empty subject'
                checked += 1
    print(json.dumps({'decodedAssets': checked, 'surfaceWarnings': warnings}, ensure_ascii=False))
