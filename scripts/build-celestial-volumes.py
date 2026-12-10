import argparse
import gzip
import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
catalog = json.loads((ROOT / 'assets/reconstructions-v1/catalog.json').read_text())
art = json.loads((ROOT / 'assets/celestial-art.json').read_text())
NX, NY, NZ = 128, 128, 64
parser = argparse.ArgumentParser()
parser.add_argument('--only', action='append')
args = parser.parse_args()
manifest_path = ROOT / 'assets/celestial-volumes.json'
manifest = json.loads(manifest_path.read_text()) if args.only and manifest_path.exists() else {'version': 2, 'geometryOrigin': 'artistic-3d-inference', 'note': '真实 XYZ 体积与实体网格；深度、厚度和未观测部分为艺术推断，并非实测三维全图。', 'objects': {}}
axis_x = np.linspace(-1, 1, NX, dtype=np.float32)[None, None, :]
axis_y = np.linspace(1, -1, NY, dtype=np.float32)[None, :, None]


def milky_way(obj, source, energy=False):
    bbox = source.getchannel('A').getbbox()
    source = source.crop(bbox) if bbox else source
    side = max(source.size)
    square = Image.new('RGBA', (side, side))
    square.paste(source, ((side - source.width) // 2, (side - source.height) // 2))
    square.save(ROOT / 'assets/volumes-v1' / (obj['filename'] + '-colour.webp'), 'WEBP', quality=96)
    image = np.asarray(square.resize((NX, NY), Image.Resampling.LANCZOS), dtype=np.float32) / 255
    rgb, mask = image[..., :3], image[..., 3]
    light = np.max(rgb, axis=2)
    colors = rgb / np.maximum(light[..., None], .25)
    x, y = axis_x, axis_y
    height = obj['scientific']['fermiBubbles']['heightEachLy'] / (obj['scientific']['diameterLy'] / 2)
    depth = height * 1.2
    z = np.linspace(-depth, depth, NZ, dtype=np.float32)[:, None, None]
    radius = np.sqrt(x * x + y * y)
    spread = .018 + .10 * np.exp(-radius * radius * 18)
    stars = (light * mask)[None] * np.exp(-(z / spread) ** 2) * (.22 / spread)
    stars *= .94 + .06 * np.cos(x * 15 + z * 9) * np.sin(y * 13)
    bulge = np.exp(-(x * x + y * y) / .022 - z * z / .014) * .35
    density = stars + bulge
    emission = colors[None] * stars[..., None] + np.array([1., .78, .53]) * bulge[..., None]
    if energy:
        q = (x * x + y * y) / .18 ** 2 + ((np.abs(z) - height * .52) / (height * .48)) ** 2
        bubbles = .45 / (1 + np.exp(np.clip((q - 1) * 12, -40, 40)))
        bubbles *= np.clip(np.abs(z) / .025, 0, 1)
        density = density + bubbles
        emission = emission + np.array([.67, .20, .88]) * bubbles[..., None]
    density = np.broadcast_to(density, (NZ, NY, NX)).copy()
    color = emission / np.maximum(density[..., None], .0001)
    density *= (radius < .99) & (np.abs(z) < depth * .99)
    result = np.empty((NZ, NY, NX, 4), dtype=np.uint8)
    result[..., :3] = np.clip(color * 255, 0, 255).astype(np.uint8)
    result[..., 3] = np.clip(density / 3.5 * 255, 0, 255).astype(np.uint8)
    mass = result[..., 3].astype(np.float64)
    total = mass.sum()
    variances = []
    for coords in [x, y, z]:
        mean = np.sum(mass * coords) / total
        variances.append(float(np.sum(mass * (coords - mean) ** 2) / total))
    return result, [1, 1, depth], variances


def blur2d(field, radius):
    image = Image.fromarray((np.clip(field, 0, 1) * 255).astype(np.uint8))
    return np.asarray(image.filter(ImageFilter.GaussianBlur(radius)), dtype=np.float32) / 255


def centaurus(source):
    bbox = source.getchannel('A').getbbox()
    source = source.crop(bbox) if bbox else source
    aspect = source.height / source.width
    nx, nz = 192, 128
    ny = max(96, int(round(nx * aspect)))
    bounds = [1., aspect, .78]
    x = np.linspace(-1, 1, nx, dtype=np.float32)[None, None, :]
    y = np.linspace(aspect, -aspect, ny, dtype=np.float32)[None, :, None]
    z = np.linspace(-bounds[2], bounds[2], nz, dtype=np.float32)[:, None, None]
    image = np.asarray(source.resize((nx, ny), Image.Resampling.LANCZOS), dtype=np.float32) / 255
    rgb, mask = image[..., :3], image[..., 3]
    signal = np.max(rgb, axis=2) * mask
    signal = np.clip(signal / max(float(np.percentile(signal, 99.5)), .001), 0, 1)
    base = np.asarray(source.resize((nx, ny)).convert('RGB').filter(ImageFilter.GaussianBlur(3)), dtype=np.float32) / 255
    base_light = np.maximum(np.max(base, axis=2), .04)
    source_hue = np.clip(base / base_light[..., None], 0, 1)
    color = source_hue * .8 + np.array([1., .36, .52]) * .2
    fine = np.clip(signal - blur2d(signal, 2), 0, 1)
    fine /= max(float(np.percentile(fine, 99)), .001)
    under = np.clip(np.maximum(signal, blur2d(signal, 10) * .06), 0, 1) ** .92
    radius = np.sqrt(x * x + (y / aspect) ** 2)
    sigma = .05 + .24 * np.exp(-radius * radius * 3.0) + .03 * (1 - radius)
    z_star = z - .26
    depth_falloff = np.exp(-(z_star / sigma) ** 2)
    shells = np.zeros((nz, ny, nx), dtype=np.float32)
    for ring in (.36, .57, .78):
        shells += np.exp(-((radius - ring) / .028) ** 2) * (.08 + .05 * ring)
    shells *= under * np.exp(-(z_star / (sigma * 1.4)) ** 2)
    bulge = np.exp(-((x * x + y * y) / .016 + (z * z) / .028)) * .5
    envelope = blur2d(signal, 12)
    density = under * (1 + 1.9 * fine + shells) * depth_falloff * .52 + envelope * .42 * np.exp(-(z_star / (sigma * 1.8)) ** 2) + bulge
    xx, yy = np.broadcast_arrays(x[0], y[:, 0][:, None])
    smooth = blur2d(signal, 7)
    dark = np.clip((smooth - signal) / np.maximum(smooth, .05), 0, 1) * np.clip(smooth * 3.2, 0, 1)
    dark = blur2d(dark, 1.6) * (radius[0] < .92)
    weights = dark * (xx * xx + (yy / aspect) ** 2 < .6)
    covariance = np.array([[np.sum(weights * xx * xx), np.sum(weights * xx * yy)], [np.sum(weights * xx * yy), np.sum(weights * yy * yy)]])
    _, vectors = np.linalg.eigh(covariance)
    angle = float(np.arctan2(vectors[1, -1], vectors[0, -1]))
    ca, sa = np.cos(angle), np.sin(angle)
    inclination = np.radians(65.)
    ci, si = np.cos(inclination), np.sin(inclination)
    u = x * ca + y * sa
    across = -x * sa + y * ca
    warp = .045 * np.sin(u * 3.5) + .02 * np.sin(u * 7.5)
    disk_w = across * ci + (z - .24) * si
    disk_h = (x * sa - y * ca) * si + (z - .24) * ci
    disk_r = np.sqrt(u * u + disk_w * disk_w)
    disk_profile = (disk_r < .93) * (1 - .95 * np.exp(-(disk_r / .07) ** 2))
    dust = dark[None] * disk_profile * np.exp(-((disk_h - warp) / (.11 + .045 * dark[None])) ** 2) * 20
    density += dust
    nucleus = np.exp(-((x * x + y * y) / .01 + ((z - .38) / .05) ** 2)) * .5
    density += nucleus
    blend = np.clip(dust / np.maximum(density, .0001), 0, 1)[..., None]
    colours = np.broadcast_to(color, (nz, ny, nx, 3)).copy() * (1 - blend) + np.array([.04, .014, .022]) * blend
    core = np.clip((bulge + nucleus) / np.maximum(density, .0001), 0, 1)[..., None]
    colours = colours * (1 - core) + np.array([1., .56, .58]) * core
    support = (np.abs(x) < .995) & (np.abs(y) < aspect * .995) & (np.abs(z) < bounds[2] * .995)
    density *= support
    result = np.empty((nz, ny, nx, 4), dtype=np.uint8)
    result[..., :3] = np.clip(colours * 255, 0, 255).astype(np.uint8)
    result[..., 3] = np.clip(density / 3.5 * 255, 0, 255).astype(np.uint8)
    mass = result[..., 3].astype(np.float64)
    total = mass.sum()
    variances = [float(np.sum(mass * (axis - np.sum(mass * axis) / total) ** 2) / total) for axis in [x, y, z]]
    rng = np.random.default_rng(5128)
    weights_disk = (np.clip(signal, 0, 1) * np.exp(-(across[0] / .32) ** 2) * (radius[0] < .95)).ravel().astype(np.float64)
    weights_halo = (np.clip(signal, 0, 1) ** 2).ravel().astype(np.float64)
    choices_disk = rng.choice(signal.size, size=220, replace=True, p=weights_disk / weights_disk.sum())
    choices_halo = rng.choice(signal.size, size=110, replace=True, p=weights_halo / weights_halo.sum())
    stars = []
    for count, choices, is_disk in ((220, choices_disk, True), (110, choices_halo, False)):
        for choice in choices:
            row, column = divmod(int(choice), nx)
            sx, sy = float(x[0, 0, column]), float(y[0, row, 0])
            sr = np.sqrt(sx * sx + (sy / aspect) ** 2)
            if is_disk:
                thickness = rng.normal(0, .02)
                ac = float(across[0, row, column])
                sz = ac * si / ci + thickness * ci
                sx += thickness * sa * si
                sy -= thickness * ca * si
            else:
                sz = rng.normal(0, .05 + .22 * np.exp(-sr * sr * 3))
            if abs(sx) >= .95 or abs(sy) >= aspect * .95 or abs(sz) >= bounds[2] * .95:
                continue
            tint = color[row, column] * rng.uniform(.55, 1.)
            if is_disk and rng.random() < .35:
                tint = np.array([1., .62, .5]) * rng.uniform(.6, .95)
            else:
                tint = np.clip(tint * .82 + np.array([1., .9, .76]) * .18, 0, 1)
            size = .0015 + .0045 * rng.random() ** 4
            stars.append([round(float(value), 6) for value in [sx, sy, sz, *tint, size]])
            if count == 220 and len(stars) >= 220:
                break
    metadata = {'reconstruction': 'observation-constrained-xyz-v3', 'colourMapping': 'voxel-xyz', 'stars': stars,
                'structures': [{'name': 'stellar-halo', 'geometry': 'ellipsoid', 'axes': [1., aspect, bounds[2]]},
                               {'name': 'dust-disk', 'geometry': 'inclined-warped-disk', 'positionAngleRadians': angle, 'inclinationRadians': float(inclination), 'thickness': .03},
                               {'name': 'outer-shells', 'geometry': 'concentric-ellipsoids', 'radii': [.36, .57, .78]},
                               {'name': 'stellar-clumps', 'geometry': 'xyz-points', 'count': len(stars)}],
                'modelNote': '星光轮廓、尘埃带走向和颜色由观测影像约束；厚度、深度与亮点位置为三维艺术推断。星晕与尘埃盘均为真实 XYZ 体素，亮点表示恒星群团块，不是逐颗实测恒星。'}
    return result, bounds, variances, metadata


def volume(obj, source):
    if obj['key'] == '银河系中心':
        return milky_way(obj, source)
    aspect = source.height / source.width
    depth = .68
    name, kind, shape = obj['name'], obj['kind'], obj.get('shape') or ''
    disk = kind == 'galaxy' and shape in ['spiral', 'barred', 'milkyway', 'ring', 'interacting']
    if disk:
        depth = .38
    x, y = axis_x, axis_y * aspect
    z = np.linspace(-depth, depth, NZ, dtype=np.float32)[:, None, None]
    image = np.asarray(source.resize((NX, NY), Image.Resampling.LANCZOS), dtype=np.float32) / 255
    rgb, mask = image[:, :, :3], image[:, :, 3]
    light = np.max(rgb, axis=2)
    color = np.clip(rgb / np.maximum(light[..., None], .25), 0, 1)[None, :, :, :]
    brightness = (light * mask)[None, :, :]
    radial = np.sqrt(x * x + (y / max(aspect, .1)) ** 2)
    seed = sum(ord(ch) for ch in obj['key']) % 31
    turbulence = .78 + .22 * np.sin(x * 8 + z * 9 + seed) * np.cos(y * 11 - z * 7 + seed)
    if kind in ['blackhole', 'quasar']:
        bounds = [1, 1, .85]
        y = axis_y
        z = np.linspace(-.85, .85, NZ, dtype=np.float32)[:, None, None]
        radius = np.sqrt(x * x + y * y + z * z)
        tilted = y * .78 + z * .62
        disk_z = z * .78 - y * .62
        ring_r = np.sqrt(x * x + disk_z * disk_z)
        torus = np.exp(-((ring_r - .55) / .14) ** 2 - (tilted / .065) ** 2)
        accretion = obj['scientific'].get('accretion', False)
        density = torus * 1.8 if accretion else np.zeros((NZ, NY, NX), dtype=np.float32)
        colors = np.broadcast_to(np.array([1., .55, .25], dtype=np.float32), (NZ, NY, NX, 3)).copy()
        if obj['scientific'].get('jets'):
            jet = np.exp(-(x * x + disk_z * disk_z) / (.022 + .05 * np.abs(tilted)) ** 2) * np.clip((np.abs(tilted) - .25) * 6, 0, 1)
            density = density + jet * 1.2
            colors = colors * (1 - np.clip(jet[..., None], 0, 1)) + np.array([.58, .77, 1.]) * np.clip(jet[..., None], 0, 1)
        core = radius < .24
        density = np.where(core, 6., density)
        colors[core] = 0
    else:
        bounds = [1, aspect, depth]
        if kind == 'galaxy':
            if disk:
                plane = z - .08 * np.sin(x * 3) * radial
                spread = .075 + .18 * np.exp(-radial * radial * 12)
            else:
                plane = z
                spread = .12 + .40 * np.sqrt(np.clip(1 - radial * radial * .65, .08, 1))
            density = brightness * np.exp(-(plane / spread) ** 2) * turbulence * 1.8
            blur = np.asarray(source.convert('RGB').resize((NX, NY)).filter(ImageFilter.GaussianBlur(5)), dtype=np.float32) / 255
            local = np.max(blur, axis=2)
            dust = np.clip((local - light) / np.maximum(local, .08), 0, 1) * np.clip(local * 6, 0, 1)
            weights = dust * (radial[0] < .9)
            angle = 0.
            if np.sum(weights) > 1:
                xx, yy = np.broadcast_arrays(x[0], y[0])
                covariance = np.array([[np.sum(weights * xx * xx), np.sum(weights * xx * yy)], [np.sum(weights * xx * yy), np.sum(weights * yy * yy)]])
                _, vectors = np.linalg.eigh(covariance)
                angle = np.arctan2(vectors[1, -1], vectors[0, -1])
            along = x * np.cos(angle) + y * np.sin(angle)
            across = -x * np.sin(angle) + y * np.cos(angle)
            dust_plane = across * .72 + z * .69 + .04 * np.sin(along * 4)
            dust_density = dust[None] * np.exp(-(dust_plane / .075) ** 2) * np.exp(-along * along * .6) * 3.2
            density = density + dust_density
            colors = np.broadcast_to(color, (NZ, NY, NX, 3)).copy()
            absorption = np.clip(dust_density / np.maximum(density, .001), 0, 1)[..., None]
            colors = colors * (1 - absorption) + np.array([.055, .033, .024]) * absorption
        elif kind == 'nebula':
            if any(word in name for word in ['环状', '螺旋星云', '猫眼', '抛射气体壳']):
                radius = np.sqrt(x * x + (y / max(aspect, .1)) ** 2 + (z / depth) ** 2)
                field = np.exp(-((radius - .62) / .17) ** 2) + .10 * np.exp(-(radius / .5) ** 2)
            elif '柱' in name:
                field = np.zeros((NZ, NY, NX), dtype=np.float32)
                for center in [-.42, -.02, .37]:
                    width = .075 + .06 * np.clip(.4 - y, 0, 1)
                    field += np.exp(-((x - center - .05 * np.sin(y * 5)) ** 2 + z * z) / width ** 2)
                field *= np.clip(1 - np.abs(y) / max(aspect, .1), 0, 1)
            elif any(word in name for word in ['蝴蝶', '侏儒']):
                field = np.exp(-((np.sqrt(x * x + z * z) - (.09 + .30 * np.abs(y))) / .13) ** 2) * np.exp(-y * y / .38)
            else:
                center = .15 * np.sin(x * 4 + y * 3)
                spread = .20 + .14 * (np.sin(x * 3 - y * 4) + 1) / 2
                field = np.exp(-((z - center) / spread) ** 2)
            density = (brightness + .07 * mask[None]) * field * turbulence * 1.8
            colors = np.broadcast_to(color, (NZ, NY, NX, 3)).copy()
        elif kind == 'belt':
            radius = np.sqrt(x * x + z * z)
            density = np.exp(-((radius - .70) / .12) ** 2 - (y / .085) ** 2) * turbulence * .6
            colors = np.broadcast_to(np.array([.59, .52, .43]), (NZ, NY, NX, 3)).copy()
        elif name == '奥尔特云' or '日球' in name:
            radius = np.sqrt(x * x + y * y + z * z)
            density = np.exp(-((radius - .68) / .15) ** 2) * turbulence * .32
            colors = np.broadcast_to(color, (NZ, NY, NX, 3)).copy()
        else:
            center = .28 * np.sin(x * 5 + y * 3 + seed)
            spread = .10 + .13 * (np.cos(x * 7 - y * 6) + 1) / 2
            field = np.exp(-((z - center) / spread) ** 2) + .28 * np.exp(-((z + center * .7) / .3) ** 2)
            density = brightness * field * turbulence * 1.7
            colors = np.broadcast_to(color, (NZ, NY, NX, 3)).copy()
        colors *= .92 + .08 * np.sin(z[..., None] * 7 + y[..., None] * 3)
    density = np.broadcast_to(density, (NZ, NY, NX)).copy()
    support = (np.abs(x) < .99) & (np.abs(y) < bounds[1] * .99) & (np.abs(z) < bounds[2] * .99)
    density *= support
    alpha = np.clip(density / 3.5, 0, 1)
    result = np.empty((NZ, NY, NX, 4), dtype=np.uint8)
    result[..., :3] = np.clip(colors * 255, 0, 255).astype(np.uint8)
    result[..., 3] = np.clip(alpha * 255, 0, 255).astype(np.uint8)
    mass = result[..., 3].astype(np.float64)
    total = mass.sum()
    if total == 0:
        raise ValueError(obj['key'] + ' has no volumetric support')
    variances = []
    for coords in [x, y, z]:
        mean = np.sum(mass * coords) / total
        variances.append(float(np.sum(mass * (coords - mean) ** 2) / total))
    if min(variances) < .0001:
        raise ValueError(obj['key'] + ' collapsed to a plane')
    return result, bounds, variances


objects = sorted(catalog['objects'], key=lambda obj: obj['key'] != '半人马座 A')
for obj in objects:
    key = obj['key']
    if args.only and key not in args.only:
        continue
    reference = obj.get('reference')
    observation_source = reference if reference and (ROOT / reference).is_file() else None
    source_path = observation_source or art['objects'][key]['assets']['subject']['path']
    entry = {'name': obj['name'], 'kind': obj['kind'], 'source': source_path,
             'geometryOrigin': 'observation-constrained-inference' if observation_source else 'artistic-3d-inference',
             'scientific': obj['scientific']}
    if obj['mode'] == 'surface' or obj['kind'] in ['star', 'neutronstar']:
        entry.update(representation='sphere', bounds=[1, 1, 1], surface=art['objects'][key]['assets'].get('surface'))
    elif obj['kind'] == 'probe':
        entry.update(representation='mesh', family=obj['name'])
    else:
        source = Image.open(ROOT / source_path).convert('RGBA')
        if key == '半人马座 A':
            data, bounds, variances, metadata = centaurus(source)
            entry.update(metadata)
            entry.update(generator='centaurus')
        else:
            data, bounds, variances = volume(obj, source)
        suffix = ('-observation-component-volume.bin' if observation_source else '-component-volume.bin') if key == '半人马座 A' else ('-observation-volume.bin' if observation_source else '-volume.bin')
        file = ROOT / 'assets/volumes-v1' / (obj['filename'] + suffix)
        with gzip.open(file, 'wb', compresslevel=6) as stream:
            stream.write(data.tobytes())
        entry.update(representation='volume', physical=True, path=file.relative_to(ROOT).as_posix(), compression='gzip', grid=list(reversed(data.shape[:3])), bounds=bounds, components=4, nonemptyVoxels=int(np.count_nonzero(data[..., 3])), varianceXYZ=variances, byteLength=data.nbytes)
        if key == '银河系中心':
            entry['colourReference']='assets/volumes-v1/'+obj['filename']+'-colour.webp'
            high, _, high_variance = milky_way(obj, source, True)
            high_file = ROOT / 'assets/volumes-v1' / (obj['filename'] + '-fermi-volume.bin')
            with gzip.open(high_file, 'wb', compresslevel=6) as stream:
                stream.write(high.tobytes())
            entry['highEnergy'] = {'path': high_file.relative_to(ROOT).as_posix(), 'varianceXYZ': high_variance, 'nonemptyVoxels': int(np.count_nonzero(high[..., 3])), 'wavelength': 'gamma-ray', 'appearance': 'false-color'}
    manifest['objects'][key] = entry
    if entry['representation'] == 'volume':
        print(json.dumps({'name': key, 'representation': 'XYZ volume', 'variance': entry['varianceXYZ']}, ensure_ascii=False), flush=True)
special = {'半人马座 A': 'centaurus', '仙女座星系': 'andromeda', '银河系中心': 'milkyway'}
modes = {'galaxy': 'galaxy', 'nebula': 'nebula', 'cluster': 'cluster', 'region': 'region', 'blackhole': 'compact', 'quasar': 'compact', 'belt': 'belt', 'comet': 'comet'}
for key, entry in manifest['objects'].items():
    if entry.get('representation') != 'volume':
        continue
    mode = special.get(key) or modes.get(entry.get('kind'))
    if mode:
        entry['generator'] = mode
manifest['geometryOrigin'] = 'mixed-observation-constrained-and-artistic-inference'
manifest['note'] = '有公开观测图像的对象优先以该图像约束颜色与投影；深度、厚度和未观测表面仍是结构推断，不是实测完整三维数据。'
(ROOT / 'assets/celestial-volumes.json').write_text(json.dumps(manifest, ensure_ascii=False, indent=2))
counts = {kind: sum(entry['representation'] == kind for entry in manifest['objects'].values()) for kind in ['volume', 'sphere', 'mesh']}
print(json.dumps({'complete': True, 'objects': len(manifest['objects']), 'representations': counts}, ensure_ascii=False), flush=True)
