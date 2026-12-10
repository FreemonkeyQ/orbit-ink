import argparse
import base64
import concurrent.futures
import fcntl
import hashlib
import os
import tempfile
import io
import json
import math
import threading
import uuid
from datetime import datetime, timezone
from pathlib import Path
from urllib.error import HTTPError
from urllib.request import Request, urlopen

from PIL import Image, ImageChops

ROOT = Path(__file__).resolve().parent.parent
CATALOG = ROOT / 'assets/reconstructions-v1/catalog.json'
MANIFEST = ROOT / 'assets/celestial-art.json'
LOCK = threading.Lock()
STOP = threading.Event()
PROBE_DETAILS = {
    '帕克太阳探测器': 'Parker Solar Probe: compact spacecraft behind a thick white circular carbon-composite heat shield, two small retractable solar arrays, instrument booms.',
    '贝皮科伦坡': 'BepiColombo cruise stack: Mercury Transfer Module with two long solar arrays, Mercury Planetary Orbiter and sunshielded Mercury Magnetospheric Orbiter stacked above.',
    '嫦娥五号': 'Chang\'e 5 lunar orbiter and return capsule assembly with gold thermal insulation, solar arrays and dish antenna, not a generic satellite or lunar rover.',
    '天问一号': 'Tianwen-1 Mars orbiter: gold insulated hexagonal spacecraft bus, two solar wings and large high-gain dish; show the orbiter alone, not a rover.',
    '朱诺号': 'Juno: hexagonal gold insulated bus and THREE long solar array wings arranged radially 120 degrees apart; correct distinctive three-wing silhouette.',
    '卡西尼号': 'Cassini: tall gold-insulated instrument stack, large pale high-gain dish at top, black cylindrical radioisotope generators, Huygens probe attached to side; NO solar panel wings.',
    '罗塞塔号': 'Rosetta: box-shaped gold insulated bus, two enormous rectangular blue solar panel wings, high-gain dish and attached small Philae lander.',
    '隼鸟2号': 'Hayabusa2: compact box-shaped gold insulated bus with two rectangular blue solar wings, sampling horn extending below, circular antenna dishes.',
    '新视野号': 'New Horizons: compact gold triangular spacecraft bus, large pale high-gain antenna dish and black cylindrical radioisotope generator; NO solar panel wings.',
    '旅行者1号': 'Voyager 1: large pale high-gain parabolic dish, gold insulated bus, very long magnetometer boom, science instrument boom and three black cylindrical RTGs on a boom; NO solar panels.',
    '旅行者2号': 'Voyager 2: large pale high-gain parabolic dish, gold insulated bus, long magnetometer boom, science platform boom and three cylindrical RTGs; NO solar panels.',
    '先驱者10号': 'Pioneer 10: large high-gain parabolic dish, hexagonal bus behind antenna, long booms with radioisotope generators; NO solar panels.',
    '先驱者11号': 'Pioneer 11: large high-gain parabolic dish, hexagonal bus behind antenna, long booms with radioisotope generators; NO solar panels.'
}


def save_manifest():
    temporary = MANIFEST.with_suffix('.json.tmp')
    temporary.write_text(json.dumps(manifest, ensure_ascii=False, indent=2))
    temporary.replace(MANIFEST)


def prompt_for(obj):
    facts = json.dumps({k: obj.get(k) for k in ['name', 'parent', 'kind', 'fact', 'shape', 'uncertainty', 'status', 'scientific']}, ensure_ascii=False)
    common = 'Create a high-resolution photorealistic astronomical AI artistic reconstruction of the SPECIFIC named object. No labels, text, UI, watermark, border, mosaic blocks, detector noise or painterly effects. Preserve scientifically known morphology; unknown surfaces and depths are illustrative, not measurements. Object facts: ' + facts
    if obj['key'] == '银河系中心':
        return common + ' The reference is NASA/JPL-Caltech/R. Hurt\'s observation-constrained artist concept of the WHOLE Milky Way, not an outside photograph. Reconstruct the ENTIRE barred spiral galaxy FACE-ON, not just the galactic core. Preserve the reference central elongated bar, two dominant stellar arms (Scutum-Centaurus and Perseus), weaker secondary gaseous branches and local Orion spur; avoid inventing a generic symmetric swirl. Warm ivory/gold older stars in bar and bulge, restrained blue young-star regions and pink emission nebulae, complex dark dust lanes. Circular disk in physical face-on projection, centered within the image with generous pure-black margins, full halo not clipped. No annotations, labels, Sun-location icon, unrelated foreground stars, other galaxies, cosmic background, salt-and-pepper noise, mosaic blocks. Do NOT add currently visible jets, gamma-ray lobes or accretion disks to this optical color texture: the observed Fermi bubbles will be modeled separately in real 3D and explicitly labeled as gamma-ray false-color structures. Smooth continuous high-resolution astronomical detail, photorealistic artistic reconstruction; not measured 3D geometry or calibrated true-color data.'
    if obj['mode'] == 'surface':
        return common + ' Output ONLY a full global EQUIRECTANGULAR 2:1 latitude-longitude color/albedo texture, covering the entire rectangular image edge to edge. North pole at top, south pole at bottom, longitude wraps seamlessly at left/right. NOT a globe, NOT a circular disk, NOT a perspective view, no empty background, no shadow, no terminator, no directional baked lighting, no rings. Preserve the supplied global map geography, crater positions, cloud belts and recognizable landmarks where a reference exists; enhance clean detail rather than change geography. Gas planets show cloud-top bands, Venus/Titan opaque haze, rocky bodies real subdued surface colors. Neptune is pale cyan-blue, not exaggerated royal blue. Sun texture shows natural pale warm white photospheric granulation and restrained spots, not orange ultraviolet false color. Exoplanets have unknown surface composition: use only plausible restrained textures consistent with the provided artistic style, no asserted oceans, life, cities or invented measured geography.'
    if obj['kind'] == 'probe':
        return common + ' Engineering appearance: ' + PROBE_DETAILS.get(obj['name'], '') + ' Show this spacecraft alone, full silhouette, realistic metallic and thermal blanket materials, one three-quarter view, gentle physically plausible illumination. Center at about 70 percent frame width with room for booms. Pure black background, NO planet, stars, text, mission logos, or invented generic spaceship parts.'
    members = obj.get('members', [])
    grouping = obj['kind'] in ['cluster', 'region', 'belt']
    instruction = 'Keep physically associated stars, galaxies or belt particles that belong to THIS aggregate; remove only unrelated foreground/background objects. Its layout is an explicitly illustrative reconstruction, not measured 3D geometry.' if grouping else 'Remove unrelated foreground stars, other galaxies, salt-and-pepper speckles and blue background contamination; retain only the target and physically associated gas/dust.'
    compact = ''
    if obj['kind'] in ['blackhole', 'quasar']:
        science = obj['scientific']
        accretion = science.get('accretion') or obj['kind'] == 'quasar' or '天鹅座 X-1' in obj['key']
        compact = ' Black holes are dark, NOT solid glowing planets. '
        compact += 'Show a physically plausible accretion flow and lensing, not a measured photograph.' if accretion else 'No documented luminous accretion flow: NO glowing accretion disk, NO luminous ring, NO jet; depict subtle lensing of a faint associated background only, with the invisible object central. Do not manufacture a luminous object.'
        compact += ' Jet is permitted only where the supplied facts explicitly document it.' if science.get('jets') else ' NO jets.'
    return common + ' ' + instruction + compact + ' Place full subject centered at about 75 percent image width with smooth diffuse edge falloff into pure black RGB(0,0,0) and ample margins. Real continuous smooth high-resolution gas, dust and stellar gradients, detailed filaments, no point-cloud rendering. Preserve supplied reference orientation and recognizable features. Use restrained plausible optical colors rather than a global ultraviolet/X-ray blue false-color wash; authentic nebular emission/reflective blue belongs to the object and must not be erased. Galaxy morphology is specific to the name, not a generic spiral. For stars use spectral color constraints and plausible photospheric detail, not huge arbitrary prominences. Do not invent rings, jets, companions or structures unsupported by the supplied facts.'


def checkpoint_path(obj, prompt):
    signature = hashlib.sha256((MODEL + obj['key'] + prompt).encode()).hexdigest()
    return CACHE / (signature + '.json')


def request_image(obj, prompt):
    checkpoint = checkpoint_path(obj, prompt)
    if checkpoint.exists():
        result = json.loads(checkpoint.read_text())
        return decode_result(result)
    reference = ROOT / obj['reference'] if obj.get('reference') else None
    if reference and reference.exists():
        boundary = '----OrbitInk' + uuid.uuid4().hex
        parts = []
        for name, value in {'model': MODEL, 'prompt': prompt, 'n': '1', 'size': '1536x1024'}.items():
            parts.append(('--' + boundary + '\r\nContent-Disposition: form-data; name="' + name + '"\r\n\r\n' + value + '\r\n').encode())
        image = Image.open(reference).convert('RGB')
        image.thumbnail((1536, 1536))
        stream = io.BytesIO()
        image.save(stream, format='PNG')
        parts.append(('--' + boundary + '\r\nContent-Disposition: form-data; name="image"; filename="reference.png"\r\nContent-Type: image/png\r\n\r\n').encode() + stream.getvalue() + b'\r\n')
        parts.append(('--' + boundary + '--\r\n').encode())
        req = Request(API + '/images/edits', data=b''.join(parts), headers={'Authorization': 'Bearer ' + KEY, 'Content-Type': 'multipart/form-data; boundary=' + boundary}, method='POST')
    else:
        body = json.dumps({'model': MODEL, 'prompt': prompt, 'n': 1, 'size': '1536x1024'}).encode()
        req = Request(API + '/images/generations', data=body, headers={'Authorization': 'Bearer ' + KEY, 'Content-Type': 'application/json'}, method='POST')
    with urlopen(req, timeout=540) as response:
        result = json.load(response)
    with tempfile.NamedTemporaryFile(mode='w', dir=CACHE, delete=False) as file:
        json.dump(result, file)
        temporary = file.name
    os.replace(temporary, checkpoint)
    return decode_result(result)


def decode_result(result):
    item = result['data'][0]
    if item.get('b64_json'):
        content = base64.b64decode(item['b64_json'])
    else:
        with urlopen(item['url'], timeout=90) as response:
            content = response.read()
    image = Image.open(io.BytesIO(content))
    image.load()
    if min(image.size) < 512:
        raise ValueError('Returned image is below the required resolution')
    return image.convert('RGB'), result.get('usage')


def isolate(image):
    image = image.convert('RGBA')
    red, green, blue, _ = image.split()
    alpha = ImageChops.lighter(ImageChops.lighter(red, green), blue).point(lambda x: min(255, max(0, (x - 3) * 255 // 29)))
    image.putalpha(alpha)
    return image


def surface_subject(image, name):
    size = 768
    texture = image.convert('RGB')
    output = Image.new('RGBA', (1024, 1024))
    source, dest = texture.load(), output.load()
    for y in range(size):
        ny = 1 - (y + .5) / size * 2
        for x in range(size):
            nx = (x + .5) / size * 2 - 1
            d = nx * nx + ny * ny
            if d >= 1:
                continue
            nz = math.sqrt(1 - d)
            u = (math.atan2(nx, nz) / (2 * math.pi) + .5) % 1
            v = .5 - math.asin(ny) / math.pi
            rgb = source[min(texture.width - 1, int(u * texture.width)), min(texture.height - 1, int(v * texture.height))]
            light = .55 + .45 * nz if name == '太阳' else .22 + .78 * max(0, -.45 * nx + .25 * ny + .82 * nz)
            dest[x + 128, y + 128] = tuple(round(c * light) for c in rgb) + (255,)
    return output


def store_image(image, obj):
    folder = ROOT / 'assets/reconstructions-v1'
    stem = obj['filename']
    assets = {}
    if obj['mode'] == 'surface':
        image = image.resize((2048, 1024), Image.Resampling.LANCZOS)
        for y in range(image.height):
            left, right = image.getpixel((0, y)), image.getpixel((image.width - 1, y))
            average = tuple((a + b) // 2 for a, b in zip(left, right))
            for offset in range(16):
                weight = (16 - offset) / 16
                for x in [offset, image.width - 1 - offset]:
                    pixel = image.getpixel((x, y))
                    image.putpixel((x, y), tuple(round(a * weight + b * (1 - weight)) for a, b in zip(average, pixel)))
        surface = folder / (stem + '-surface.webp')
        image.save(surface, 'WEBP', quality=96, method=6)
        assets['surface'] = {'path': surface.relative_to(ROOT).as_posix(), 'width': image.width, 'height': image.height}
        subject = surface_subject(image, obj['name'])
    else:
        subject = isolate(image)
    file = folder / (stem + '-subject.webp')
    subject.save(file, 'WEBP', quality=96, method=6)
    assets['subject'] = {'path': file.relative_to(ROOT).as_posix(), 'width': subject.width, 'height': subject.height}
    thumbnail = subject.copy()
    thumbnail.thumbnail((256, 256), Image.Resampling.LANCZOS)
    file = folder / (stem + '-thumb.webp')
    thumbnail.save(file, 'WEBP', quality=90, method=6)
    assets['thumbnail'] = {'path': file.relative_to(ROOT).as_posix(), 'width': thumbnail.width, 'height': thumbnail.height}
    return assets


def generate(obj):
    if STOP.is_set():
        return
    key = obj['key']
    with LOCK:
        old = manifest['objects'].get(key, {})
        if old.get('status') == 'ready' and all((ROOT / asset['path']).exists() for asset in old.get('assets', {}).values()):
            return
        manifest['objects'][key]['status'] = 'generating'
        save_manifest()
    prompt = prompt_for(obj)
    try:
        if key == '半人马座 A' and (ROOT / 'assets/centaurus-a-ai-v1.png').exists():
            image, usage = Image.open(ROOT / 'assets/centaurus-a-ai-v1.png').convert('RGB'), None
        else:
            image, usage = request_image(obj, prompt)
        assets = store_image(image, obj)
        with LOCK:
            manifest['objects'][key].update(status='ready', assets=assets, prompt=prompt, promptHash=hashlib.sha256(prompt.encode()).hexdigest(), usage=usage, generatedAt=datetime.now(timezone.utc).isoformat())
            manifest['objects'][key].pop('error', None)
            save_manifest()
            count = sum(entry.get('status') == 'ready' for entry in manifest['objects'].values())
        checkpoint_path(obj, prompt).unlink(missing_ok=True)
        print(json.dumps({'event': 'ready', 'name': key, 'completed': count, 'total': len(catalog['objects'])}, ensure_ascii=False), flush=True)
    except Exception as exc:
        if isinstance(exc, HTTPError):
            message = 'HTTP ' + str(exc.code) + ': ' + exc.read().decode('utf-8', 'replace')[:1000]
            if exc.code in [401, 403, 429]:
                STOP.set()
        else:
            message = str(exc)
        message = message.replace(KEY, '[REDACTED]')
        with LOCK:
            manifest['objects'][key].update(status='failed', error=message)
            save_manifest()
        print(json.dumps({'event': 'failed', 'name': key, 'error': message}, ensure_ascii=False), flush=True)


parser = argparse.ArgumentParser()
parser.add_argument('--config', required=True)
parser.add_argument('--workers', type=int, default=4)
parser.add_argument('--only', action='append')
parser.add_argument('--redo', action='store_true')
args = parser.parse_args()
batch_lock = open(Path(tempfile.gettempdir()) / 'orbit-ink-celestial-generation.lock', 'a+')
try:
    fcntl.flock(batch_lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
except BlockingIOError:
    raise SystemExit('Another celestial generation batch is running; no request submitted.')
CACHE = Path(tempfile.gettempdir()) / 'orbit-ink-celestial-response-cache'
CACHE.mkdir(exist_ok=True)
BASE, KEY, MODEL = [x.strip() for x in Path(args.config).read_text().splitlines() if x.strip()][:3]
API = BASE.rstrip('/') if BASE.rstrip('/').endswith('/v1') else BASE.rstrip('/') + '/v1'
catalog = json.loads(CATALOG.read_text())
manifest = json.loads(MANIFEST.read_text()) if MANIFEST.exists() else {'version': 1, 'model': MODEL, 'kind': 'artist-concept', 'note': 'AI 艺术重建：颜色、纹理、厚度与未观测部分不代表实测。', 'routeNames': catalog['routeNames'], 'objects': {}, 'members': {}}
for obj in catalog['objects']:
    manifest['objects'].setdefault(obj['key'], {'name': obj['name'], 'kind': obj['kind'], 'status': 'pending', 'sources': obj['sources'], 'reference': obj['reference'], 'referenceCredit': obj['referenceCredit'], 'referenceSource': obj['referenceSource'], 'uncertainty': obj.get('uncertainty'), 'scientificStatus': obj['status'], 'assets': {}})
for edge in catalog['edges']:
    manifest['members'].setdefault(edge['parent'], {})[edge['name']] = edge['key']
save_manifest()
selected = [obj for obj in catalog['objects'] if not args.only or obj['key'] in args.only]
if args.redo:
    if not args.only:
        raise SystemExit('--redo requires explicit --only object names.')
    for obj in selected:
        manifest['objects'][obj['key']].update(status='pending', reference=obj['reference'], referenceCredit=obj.get('referenceCredit'), referenceSource=obj.get('referenceSource'), sources=obj['sources'])
    save_manifest()
with concurrent.futures.ThreadPoolExecutor(max_workers=max(1, min(args.workers, 4))) as pool:
    list(pool.map(generate, selected))
counts = {status: sum(entry.get('status') == status for entry in manifest['objects'].values()) for status in ['ready', 'pending', 'generating', 'failed']}
print(json.dumps({'event': 'complete', 'counts': counts}, ensure_ascii=False), flush=True)
raise SystemExit(0 if all(manifest['objects'][obj['key']]['status'] == 'ready' for obj in selected) else 1)
