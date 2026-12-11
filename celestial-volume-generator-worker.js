(() => {
  'use strict';
  const clamp = (value, low, high) => value < low ? low : value > high ? high : value;
  let random = Math.random;
  function stableRandom(name, mode, pixels) {
    let seed = 2166136261;
    const key = name + '/' + mode;
    for (let i = 0; i < key.length; i++) seed = Math.imul(seed ^ key.charCodeAt(i), 16777619);
    const stride = Math.max(4, Math.floor(pixels.length / 512));
    for (let i = 0; i < pixels.length; i += stride) seed = Math.imul(seed ^ pixels[i], 16777619);
    let state = seed >>> 0 || 1;
    return () => { state = (Math.imul(state, 1664525) + 1013904223) >>> 0; return state / 4294967296; };
  }

  function boxBlur(source, width, height, radius) {
    const horizontal = new Float32Array(width * height), output = new Float32Array(width * height);
    const span = radius * 2 + 1;
    for (let y = 0; y < height; y++) {
      const row = y * width;
      let sum = 0;
      for (let x = -radius; x <= radius; x++) sum += source[row + Math.min(width - 1, Math.max(0, x))];
      for (let x = 0; x < width; x++) {
        horizontal[row + x] = sum / span;
        sum += source[row + Math.min(width - 1, x + radius + 1)] - source[row + Math.max(0, x - radius)];
      }
    }
    for (let x = 0; x < width; x++) {
      let sum = 0;
      for (let y = -radius; y <= radius; y++) sum += horizontal[Math.min(height - 1, Math.max(0, y)) * width + x];
      for (let y = 0; y < height; y++) {
        output[y * width + x] = sum / span;
        sum += horizontal[Math.min(height - 1, y + radius + 1) * width + x] - horizontal[Math.max(0, y - radius) * width + x];
      }
    }
    return output;
  }

  function measureDust(data, width, height) {
    const luminance = new Float32Array(width * height);
    for (let i = 0; i < luminance.length; i++) {
      const index = i * 4;
      luminance[i] = (data[index] * .2126 + data[index + 1] * .7152 + data[index + 2] * .0722) / 255;
    }
    const blurred = boxBlur(luminance, width, height, 8);
    let weightSum = 0, xSum = 0, ySum = 0, xxSum = 0, yySum = 0, xySum = 0;
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const i = y * width + x, value = luminance[i], smooth = blurred[i];
        if (value < .02 || value > .6) continue;
        const dark = clamp((smooth - value) / Math.max(smooth, .03), 0, 1), weight = dark * dark;
        const u = (x / (width - 1) - .5) * 2, v = (y / (height - 1) - .5) * 2;
        weightSum += weight; xSum += weight * u; ySum += weight * v;
        xxSum += weight * u * u; yySum += weight * v * v; xySum += weight * u * v;
      }
    }
    if (weightSum <= 1e-6) return {angle: 0, strength: 0};
    const mx = xSum / weightSum, my = ySum / weightSum;
    const xx = xxSum / weightSum - mx * mx, yy = yySum / weightSum - my * my, xy = xySum / weightSum - mx * my;
    return {angle: .5 * Math.atan2(2 * xy, xx - yy), strength: weightSum / (width * height)};
  }

  function imageStars(data, width, height, target, bounds, mode, tint) {
    const [bx, by, bz] = bounds, luminance = new Float32Array(width * height), cumulative = new Float64Array(width * height);
    let total = 0;
    for (let i = 0; i < luminance.length; i++) {
      const index = i * 4, value = (data[index] * .2126 + data[index + 1] * .7152 + data[index + 2] * .0722) / 255;
      luminance[i] = value;
      total += Math.pow(Math.max(0, value - .008), .82);
      cumulative[i] = total;
    }
    function gaussian() {
      let a = 0, b = 0;
      while (!a) a = random();
      while (!b) b = random();
      return Math.sqrt(-2 * Math.log(a)) * Math.cos(2 * Math.PI * b);
    }
    function sample() {
      if (total <= 0) return -1;
      const pick = random() * total;
      let low = 0, high = cumulative.length - 1;
      while (low < high) {
        const middle = (low + high) >> 1;
        if (cumulative[middle] < pick) low = middle + 1; else high = middle;
      }
      return low;
    }
    function depth(u, v, radius) {
      if (mode === 'galaxy') return random() < .72 ? -.10 * v * by + .045 * Math.sin(u * 2.5 + .8) + gaussian() * .04 * (1 - .3 * radius) : gaussian() * .30 * Math.sqrt(Math.max(0, 1 - .5 * radius * radius));
      if (mode === 'nebula') return gaussian() * bz * .32;
      if (mode === 'cluster') return gaussian() * bz * .30;
      if (mode === 'region') return gaussian() * bz * .34;
      if (mode === 'compact') return (random() - .5) * bz * .16;
      if (mode === 'belt') return (random() - .5) * bz * .22;
      return gaussian() * bz * .10;
    }
    const stars = [];
    for (let attempt = 0; stars.length < target && attempt < target * 2; attempt++) {
      let i = sample();
      if (i < 0) { const u = random() * 2 - 1, v = random() * 2 - 1, z = depth(u, v, Math.min(1.15, Math.hypot(u, v))); if (Math.abs(z) > bz * .98) continue; stars.push([u * bx, v * by, z, tint?.[0] || .8, tint?.[1] || .85, tint?.[2] || 1, .003 + .006 * Math.pow(random(), 3)]); continue; }
      for (let tries = 0; tries < 4 && luminance[i] < .012; tries++) i = sample();
      const px = i % width, py = (i / width) | 0, pixel = i * 4;
      const u = (px / (width - 1) - .5) * 2, v = -(py / (height - 1) - .5) * 2;
      const light = luminance[i], radius = Math.min(1.15, Math.hypot(u, v)), z = depth(u, v, radius);
      if (Math.abs(z) > bz * .98) continue;
      const mix = tint ? .55 : 0, source = [data[pixel] / 255, data[pixel + 1] / 255, data[pixel + 2] / 255], warm = .8 + .2 * random();
      stars.push([
        u * bx, v * by, z,
        Math.min(1, (source[0] * (1 - mix) + (tint?.[0] || 0) * mix) * (1.05 + .45 * light)) * warm,
        Math.min(1, (source[1] * (1 - mix) + (tint?.[1] || 0) * mix) * (.95 + .35 * light)) * warm,
        Math.min(1, (source[2] * (1 - mix) + (tint?.[2] || 0) * mix) * (.9 + .25 * light)) * warm,
        (.0025 + .006 * Math.pow(random(), 3.2)) * (.75 + 1.4 * light)
      ]);
    }
    return stars;
  }

  function buildGalaxy(name, shape, data, width, height, bounds, N) {
    const [bx, by, bz] = bounds, volume = new Uint8Array(N * N * N * 4), inverse = 1 / (N - 1), linear = new Float32Array(256);
    for (let i = 0; i < 256; i++) linear[i] = Math.pow(i / 255, 2.2);
    const dust = measureDust(data, width, height);
    const angle = -dust.angle, cosAngle = Math.cos(angle), sinAngle = Math.sin(angle);
    const sinTilt = Math.sin(65 * Math.PI / 180);
    const elliptical = shape === 'elliptical';
    const dustBase = elliptical ? 0 : clamp(dust.strength * 8, .18, .85);
    for (let z = 0; z < N; z++) {
      const wz = ((z * inverse) * 2 - 1) * bz;
      for (let y = 0; y < N; y++) {
        const wy = ((y * inverse) * 2 - 1) * by;
        for (let x = 0; x < N; x++) {
          const wx = ((x * inverse) * 2 - 1) * bx;
          const u = wx / bx, v = wy / by;
          const px = clamp(Math.round((u * .5 + .5) * (width - 1)), 0, width - 1);
          const py = clamp(Math.round((.5 - v * .5) * (height - 1)), 0, height - 1);
          const pixel = (py * width + px) * 4;
          const red = data[pixel] / 255, green = data[pixel + 1] / 255, blue = data[pixel + 2] / 255;
          const luma = red * .2126 + green * .7152 + blue * .0722;
          const radius = Math.hypot(u, v);
          const bulge = Math.exp(-Math.pow(radius / .38, 2) - Math.pow(wz / .28, 2));
          const diskTilt = -.10 * v + .045 * Math.sin(u * 2.5 + .8);
          const disk = Math.exp(-Math.pow((wz - diskTilt) / .065, 2) - Math.pow(radius / 1.02, 4));
          const halo = Math.exp(-Math.pow(radius / 1.15, 2) - Math.pow(wz / .55, 2)) * .22;
          let diskShape = 1;
          if (/spiral|barred|milkyway|ring|interacting/i.test(shape || '')) {
            if (/ring/i.test(shape || '')) diskShape = .55 + .9 * Math.exp(-Math.pow((radius - .65) / .12, 2));
            else {
              const theta = Math.atan2(v, u);
              const arms = .5 + .5 * Math.sin(2 * theta - 3.5 * Math.log(Math.max(radius, .06)));
              diskShape = .55 + .62 * arms;
            }
          }
          const diskDensity = disk * diskShape;
          const emission = elliptical ? bulge * 1.08 + halo * .3 : bulge * .85 + diskDensity * .9 + halo * .25;
          const along = wx * cosAngle + wy * sinAngle, across = -wx * sinAngle + wy * cosAngle;
          const warp = .055 * Math.sin(along * 3.1 + .6) + .02 * Math.sin(along * 6.2);
          const dustHeight = wz - (across * sinTilt + warp + .06);
          let lane = Math.exp(-Math.pow(dustHeight / .065, 2) - Math.pow(across / .18, 2) - Math.pow(along, 4));
          lane *= .55 + .45 * Math.sin(along * 5.1 + across * 3.3) * Math.sin(across * 17 + along * 1.7);
          const coreHole = Math.max(0, Math.min(1, (Math.hypot(wx, wy) - .05) / .14));
          const extinction = dustBase > 0 ? Math.max(0, Math.min(1, lane * dustBase * 2.4 * (.3 + .7 * coreHole))) : 0;
          const energy = emission * (.55 + .75 * luma) * (1 - .92 * extinction);
          const index = ((z * N + y) * N + x) * 4;
          volume[index] = Math.min(255, Math.round(linear[data[pixel]] * energy * 255 * 3.8));
          volume[index + 1] = Math.min(255, Math.round(linear[data[pixel + 1]] * energy * 255 * 3.8));
          volume[index + 2] = Math.min(255, Math.round(linear[data[pixel + 2]] * energy * 255 * 3.8));
          volume[index + 3] = Math.round(extinction * 255);
        }
      }
    }
    const stars = imageStars(data, width, height, 24000, bounds, elliptical ? 'cluster' : 'galaxy');
    return {data: volume, grid: [N, N, N], bounds, byteLength: volume.byteLength, stars, split: true};
  }

  function buildAndromeda(data, width, height, N) {
    const bx = 1, by = height / width, bz = .55, bounds = [bx, by, bz], volume = new Uint8Array(N * N * N * 4), inverse = 1 / (N - 1);
    const linear = new Float32Array(256);
    for (let i = 0; i < 256; i++) linear[i] = Math.pow(i / 255, 2.2);
    const luminance = new Float32Array(width * height), cumulative = new Float64Array(width * height);
    const channelR = new Float32Array(width * height), channelG = new Float32Array(width * height), channelB = new Float32Array(width * height);
    let total = 0;
    for (let i = 0; i < luminance.length; i++) {
      const index = i * 4;
      luminance[i] = (data[index] * .2126 + data[index + 1] * .7152 + data[index + 2] * .0722) / 255;
      channelR[i] = linear[data[index]]; channelG[i] = linear[data[index + 1]]; channelB[i] = linear[data[index + 2]];
      total += Math.pow(Math.max(0, luminance[i] - .008), .82);
      cumulative[i] = total;
    }
    const blurR = boxBlur(channelR, width, height, 10), blurG = boxBlur(channelG, width, height, 10), blurB = boxBlur(channelB, width, height, 10);
    const smooth = boxBlur(luminance, width, height, 8);
    let dark = new Float32Array(width * height);
    for (let i = 0; i < luminance.length; i++) dark[i] = clamp((smooth[i] - luminance[i]) / Math.max(smooth[i], .05), 0, 1) * clamp(smooth[i] * 3.2, 0, 1);
    dark = boxBlur(dark, width, height, 4);
    for (let z = 0; z < N; z++) {
      const wz = ((z * inverse) * 2 - 1) * bz;
      for (let y = 0; y < N; y++) {
        const wy = ((y * inverse) * 2 - 1) * by, v = wy / by;
        for (let x = 0; x < N; x++) {
          const wx = ((x * inverse) * 2 - 1) * bx, u = wx / bx;
          const px = clamp(Math.round((u * .5 + .5) * (width - 1)), 0, width - 1), py = clamp(Math.round((.5 - v * .5) * (height - 1)), 0, height - 1);
          const pixel = (py * width + px) * 4;
          const red = linear[data[pixel]], green = linear[data[pixel + 1]], blue = linear[data[pixel + 2]];
          const luma = red * .2126 + green * .7152 + blue * .0722, radius = Math.hypot(u, v);
          const bulge = Math.exp(-Math.pow(radius / .32, 2) - Math.pow(wz / .17, 2));
          const disk = Math.exp(-radius / 1.05) * Math.exp(-Math.pow(wz / (.065 + .025 * (1 - radius)), 2));
          const halo = Math.exp(-Math.pow(radius / 1.20, 2) - Math.pow(wz / .45, 2)) * .12;
          const arm = .78 + .22 * Math.sin(2 * Math.atan2(v, u) + 2.4 * Math.log(Math.max(radius, .06)));
          const emission = bulge * .95 + disk * arm * (.62 + .5 * luma) + halo * (.45 + .55 * luma);
          const dust = dark[py * width + px] * Math.exp(-Math.pow(wz / (.06 + .03 * (1 - radius)), 2)) * clamp(luma * 6, 0, 1) * clamp((1 - radius) / .08, 0, 1);
          const coreHole = clamp((radius - .02) / .10, 0, 1);
          const extinction = clamp(dust * 6.0 * (.45 + .55 * coreHole), 0, 1);
          const energy = emission * (.6 + .55 * luma) * (1 - .92 * extinction);
          const glow = disk * arm * (.14 + .16 * luma) * (1 - .92 * extinction);
          const baseR = blurR[py * width + px], baseG = blurG[py * width + px], baseB = blurB[py * width + px];
          const index = ((z * N + y) * N + x) * 4;
          volume[index] = Math.min(255, Math.round(Math.min(1, red * energy + baseR * glow) * 255 * 4.2));
          volume[index + 1] = Math.min(255, Math.round(Math.min(1, green * energy + baseG * glow) * 255 * 4.2));
          volume[index + 2] = Math.min(255, Math.round(Math.min(1, blue * energy + baseB * glow) * 255 * 4.2));
          volume[index + 3] = Math.round(extinction * 255);
        }
      }
    }
    function gaussian() {
      let a = 0, b = 0;
      while (!a) a = random();
      while (!b) b = random();
      return Math.sqrt(-2 * Math.log(a)) * Math.cos(2 * Math.PI * b);
    }
    function sample() {
      const target = random() * total;
      let low = 0, high = cumulative.length - 1;
      while (low < high) {
        const middle = (low + high) >> 1;
        if (cumulative[middle] < target) low = middle + 1; else high = middle;
      }
      return low;
    }
    const stars = [], starTarget = 24000;
    for (let attempt = 0; stars.length < starTarget && attempt < starTarget * 2; attempt++) {
      let i = sample();
      for (let tries = 0; tries < 4 && luminance[i] < .012; tries++) i = sample();
      const px = i % width, py = (i / width) | 0, pixel = i * 4;
      const u = (px / (width - 1) - .5) * 2, v = -(py / (height - 1) - .5) * 2;
      const light = luminance[i], radius = Math.min(1.15, Math.hypot(u, v));
      const z = random() < .65
        ? gaussian() * .025 * (1 - .3 * radius) + .02 * Math.sin(u * 3.1)
        : gaussian() * .30 * Math.sqrt(Math.max(0, 1 - .5 * radius * radius));
      if (Math.abs(z) > bz * .98) continue;
      const warm = .8 + .2 * random();
      stars.push([
        u * bx, v * by, z,
        Math.min(1, data[pixel] / 255 * (1.05 + .45 * light)) * warm,
        Math.min(1, data[pixel + 1] / 255 * (.95 + .35 * light)) * warm,
        Math.min(1, data[pixel + 2] / 255 * (.9 + .25 * light)) * warm,
        (.0025 + .006 * Math.pow(random(), 3.2)) * (.75 + 1.4 * light)
      ]);
    }
    return {data: volume, grid: [N, N, N], bounds, byteLength: volume.byteLength, stars, split: true};
  }

  function buildNebula(name, shape, data, width, height, bounds, N) {
    const [bx, by, bz] = bounds, volume = new Uint8Array(N * N * N * 4), inverse = 1 / (N - 1), linear = new Float32Array(256);
    for (let i = 0; i < 256; i++) linear[i] = Math.pow(i / 255, 2.2);
    const words = `${name} ${shape || ''}`;
    const ring = /环状|螺旋星云|猫眼|抛射气体壳|ring|helix|catseye/i.test(words);
    const pillars = /柱|pillars/i.test(words);
    const butterfly = /蝴蝶|butterfly/i.test(words);
    const boost = ring ? 5.2 : 3.8;
    const luminance = new Float32Array(width * height), detail = new Float32Array(width * height);
    for (let i = 0; i < luminance.length; i++) { const index = i * 4; luminance[i] = (data[index] * .2126 + data[index + 1] * .7152 + data[index + 2] * .0722) / 255; }
    const smooth = boxBlur(luminance, width, height, 8);
    for (let i = 0; i < detail.length; i++) detail[i] = clamp((luminance[i] - smooth[i]) / Math.max(smooth[i], .05), 0, 1);
    for (let z = 0; z < N; z++) {
      const wz = ((z * inverse) * 2 - 1) * bz, W = wz / bz;
      for (let y = 0; y < N; y++) {
        const wy = ((y * inverse) * 2 - 1) * by, V = wy / by;
        for (let x = 0; x < N; x++) {
          const wx = ((x * inverse) * 2 - 1) * bx, U = wx / bx;
          let field;
          if (ring) {
            const rho = Math.hypot(U, V), theta = Math.atan2(V, U);
            const hole = clamp((rho - .12) / .14, 0, 1);
            const broad = Math.exp(-Math.pow((rho - .50) / .24, 2) - Math.pow(W / .11, 2)) * hole;
            const inner = Math.exp(-Math.pow((rho - .37) / .10, 2) - Math.pow(W / .075, 2)) * .55;
            const outer = Math.exp(-Math.pow((rho - .72) / .16, 2) - Math.pow(W / .13, 2)) * .34;
            const core = Math.exp(-Math.pow(rho / .13, 2) - Math.pow(W / .11, 2)) * .10;
            const filaments = .62 + .22 * Math.sin(12 * theta + 7 * Math.log(rho + .08)) + .14 * Math.sin(27 * theta - 11 * Math.log(rho + .08) + 3 * W);
            const clumps = .78 + .22 * Math.sin(U * 21 + W * 13) * Math.sin(V * 19 - W * 17);
            field = (broad * .75 + inner + outer + core) * filaments * clumps;
          } else if (pillars) {
            field = 0;
            for (const center of [-.42, -.02, .37]) {
              const column = .075 + .06 * Math.max(0, .4 - V);
              field += Math.exp(-(Math.pow(U - center - .05 * Math.sin(V * 5), 2) + W * W) / (column * column));
            }
            field *= Math.max(0, 1 - Math.abs(V));
          } else if (butterfly) {
            field = Math.exp(-Math.pow((Math.hypot(U, W) - (.09 + .30 * Math.abs(V))) / .13, 2)) * Math.exp(-V * V / .38);
          } else if (/猎户|orion/i.test(words)) {
            const bar = Math.exp(-Math.pow(W / .10, 2) - Math.pow((U - .04) / .5, 2));
            const wings = Math.exp(-Math.pow((W - .16 * V) / .15, 2) - Math.pow((Math.abs(V) - .34) / .2, 2)) * Math.exp(-U * U / .4);
            field = bar * 1.2 + wings * .65;
          } else {
            const center = .15 * Math.sin(U * 4 + V * 3);
            const spread = .20 + .14 * (Math.sin(U * 3 - V * 4) + 1) / 2;
            field = Math.exp(-Math.pow((W - center) / spread, 2));
          }
          const px = clamp(Math.round((U * .5 + .5) * (width - 1)), 0, width - 1);
          const py = clamp(Math.round((.5 - V * .5) * (height - 1)), 0, height - 1);
          const pixel = (py * width + px) * 4;
          const red = data[pixel] / 255, green = data[pixel + 1] / 255, blue = data[pixel + 2] / 255;
          const luma = red * .2126 + green * .7152 + blue * .0722, fil = detail[py * width + px];
          const turbulence = .78 + .22 * Math.sin(U * 8 + W * 9) * Math.cos(V * 11 - W * 7);
          const texture = .55 + .9 * luma + .6 * fil;
          const density = Math.max(0, Math.min(1, field * ((ring ? .45 : .35) + (ring ? 1.0 : .95) * luma) * (.65 + .55 * texture) * turbulence));
          const extinction = clamp((density - .42) * 1.4, 0, .65);
          const energy = density * (.55 + .6 * luma) * (1 - .9 * extinction);
          let cr = linear[data[pixel]], cg = linear[data[pixel + 1]], cb = linear[data[pixel + 2]];
          if (ring) { const base = cr * .2126 + cg * .7152 + cb * .0722; cr = clamp(base + (cr - base) * 1.15, 0, 1); cg = clamp(base + (cg - base) * 1.15, 0, 1); cb = clamp(base + (cb - base) * 1.15, 0, 1); }
          const index = ((z * N + y) * N + x) * 4;
          volume[index] = Math.min(255, Math.round(cr * energy * 255 * boost));
          volume[index + 1] = Math.min(255, Math.round(cg * energy * 255 * boost));
          volume[index + 2] = Math.min(255, Math.round(cb * energy * 255 * boost));
          volume[index + 3] = Math.round(extinction * 255);
        }
      }
    }
    // Nebular gas is rendered as a continuous volume. Sampling thousands of
    // point sprites from the image made the object look like a fuzzy ball.
    // Keep only M57's compact central star as a separate point light.
    const stars = ring ? [[0, 0, 0, 1, .96, .86, .01]] : [];
    return {data: volume, grid: [N, N, N], bounds, byteLength: volume.byteLength, stars, split: true};
  }

  function buildCluster(name, shape, data, width, height, bounds, N) {
    const [bx, by, bz] = bounds, volume = new Uint8Array(N * N * N * 4), inverse = 1 / (N - 1), linear = new Float32Array(256);
    for (let i = 0; i < 256; i++) linear[i] = Math.pow(i / 255, 2.2);
    for (let z = 0; z < N; z++) {
      const wz = ((z * inverse) * 2 - 1) * bz, W = wz / bz;
      for (let y = 0; y < N; y++) {
        const wy = ((y * inverse) * 2 - 1) * by, V = wy / by;
        for (let x = 0; x < N; x++) {
          const wx = ((x * inverse) * 2 - 1) * bx, U = wx / bx;
          const px = clamp(Math.round((U * .5 + .5) * (width - 1)), 0, width - 1), py = clamp(Math.round((.5 - V * .5) * (height - 1)), 0, height - 1);
          const pixel = (py * width + px) * 4;
          const red = linear[data[pixel]], green = linear[data[pixel + 1]], blue = linear[data[pixel + 2]];
          const luma = red * .2126 + green * .7152 + blue * .0722, radius = Math.hypot(U, V);
          const king = 1 / (1 + Math.pow(radius / .42, 2));
          const core = Math.exp(-Math.pow(radius / .18, 2) - Math.pow(W / .18, 2));
          const field = king * (.35 + .8 * luma) + core * .5;
          const extinction = clamp(.04 + .12 * Math.max(0, .25 - luma), 0, .25);
          const energy = field * (.5 + .6 * luma) * (1 - .9 * extinction);
          const index = ((z * N + y) * N + x) * 4;
          volume[index] = Math.min(255, Math.round(red * energy * 255 * 3.8));
          volume[index + 1] = Math.min(255, Math.round(green * energy * 255 * 3.8));
          volume[index + 2] = Math.min(255, Math.round(blue * energy * 255 * 3.8));
          volume[index + 3] = Math.round(extinction * 255);
        }
      }
    }
    const stars = imageStars(data, width, height, 24000, bounds, 'cluster', [.85, .9, 1]);
    return {data: volume, grid: [N, N, N], bounds, byteLength: volume.byteLength, stars, split: true};
  }

  function buildRegion(name, shape, data, width, height, bounds, N) {
    const [bx, by, bz] = bounds, volume = new Uint8Array(N * N * N * 4), inverse = 1 / (N - 1), linear = new Float32Array(256);
    for (let i = 0; i < 256; i++) linear[i] = Math.pow(i / 255, 2.2);
    const words = `${name} ${shape || ''}`, shell = /日球层|奥尔特|heliopause|oort|壳|shell/i.test(words), tail = /潮汐|星流|触须|尾|stream|tail|warp|翘曲|臂|arm/i.test(words);
    const dark = new Float32Array(width * height), luminance = new Float32Array(width * height);
    for (let i = 0; i < luminance.length; i++) { const index = i * 4; luminance[i] = (data[index] * .2126 + data[index + 1] * .7152 + data[index + 2] * .0722) / 255; }
    const smooth = boxBlur(luminance, width, height, 8);
    for (let i = 0; i < dark.length; i++) dark[i] = clamp((smooth[i] - luminance[i]) / Math.max(smooth[i], .05), 0, 1) * clamp(smooth[i] * 3.2, 0, 1);
    for (let z = 0; z < N; z++) {
      const wz = ((z * inverse) * 2 - 1) * bz, W = wz / bz;
      for (let y = 0; y < N; y++) {
        const wy = ((y * inverse) * 2 - 1) * by, V = wy / by;
        for (let x = 0; x < N; x++) {
          const wx = ((x * inverse) * 2 - 1) * bx, U = wx / bx;
          const px = clamp(Math.round((U * .5 + .5) * (width - 1)), 0, width - 1), py = clamp(Math.round((.5 - V * .5) * (height - 1)), 0, height - 1);
          const pixel = (py * width + px) * 4;
          const red = linear[data[pixel]], green = linear[data[pixel + 1]], blue = linear[data[pixel + 2]];
          const luma = red * .2126 + green * .7152 + blue * .0722, radius = Math.hypot(U, V, W);
          let field;
          if (shell) field = Math.exp(-Math.pow((radius - .66) / .13, 2)) + .06 * Math.exp(-Math.pow(radius / .4, 2));
          else if (tail) field = Math.exp(-(Math.pow(W / .18, 2) + Math.pow((V - .22 * Math.sin(U * 2)) / .22, 2))) * Math.exp(-Math.pow(U / 1.05, 4));
          else field = Math.exp(-Math.pow(radius / 1.0, 2) - Math.pow(W / .45, 2)) * (.3 + .9 * luma);
          const extinction = clamp(dark[py * width + px] * 1.4 * clamp((1 - radius) / .08, 0, 1), 0, .45);
          const energy = field * (.5 + .65 * luma) * (1 - .9 * extinction);
          const index = ((z * N + y) * N + x) * 4;
          volume[index] = Math.min(255, Math.round(red * energy * 255 * 3.8));
          volume[index + 1] = Math.min(255, Math.round(green * energy * 255 * 3.8));
          volume[index + 2] = Math.min(255, Math.round(blue * energy * 255 * 3.8));
          volume[index + 3] = Math.round(extinction * 255);
        }
      }
    }
    const stars = imageStars(data, width, height, 6000, bounds, 'region', [.65, .8, 1]);
    return {data: volume, grid: [N, N, N], bounds, byteLength: volume.byteLength, stars, split: true};
  }

  function buildCompact(name, shape, data, width, height, bounds, N) {
    const [bx, by, bz] = bounds, volume = new Uint8Array(N * N * N * 4), inverse = 1 / (N - 1), linear = new Float32Array(256);
    for (let i = 0; i < 256; i++) linear[i] = Math.pow(i / 255, 2.2);
    const quasar = /类星体|quasar|TON|3C|J0529/i.test(`${name} ${shape || ''}`);
    const palette = quasar ? [.62, .76, 1] : [1, .58, .24];
    for (let z = 0; z < N; z++) {
      const wz = ((z * inverse) * 2 - 1) * bz, W = wz / bz;
      for (let y = 0; y < N; y++) {
        const wy = ((y * inverse) * 2 - 1) * by, V = wy / by;
        for (let x = 0; x < N; x++) {
          const wx = ((x * inverse) * 2 - 1) * bx, U = wx / bx;
          const px = clamp(Math.round((U * .5 + .5) * (width - 1)), 0, width - 1), py = clamp(Math.round((.5 - V * .5) * (height - 1)), 0, height - 1);
          const pixel = (py * width + px) * 4;
          const red = linear[data[pixel]], green = linear[data[pixel + 1]], blue = linear[data[pixel + 2]];
          const luma = red * .2126 + green * .7152 + blue * .0722, radius = Math.hypot(U, V);
          const disk = Math.exp(-Math.pow(W / .035, 2) - Math.pow(radius / .7, 2));
          const torus = Math.exp(-Math.pow((radius - .33) / .12, 2) - Math.pow(W / .09, 2));
          const ring = Math.exp(-Math.pow((radius - .11) / .02, 2) - Math.pow(W / .03, 2));
          const jets = Math.exp(-Math.pow(radius / .05, 2)) * Math.exp(-Math.pow((Math.abs(W) - .25) / .22, 2));
          const core = Math.exp(-Math.pow(radius / .09, 2) - Math.pow(W / .15, 2));
          const emission = disk * .8 + torus * .5 + ring * 1.2 + jets * .7 * (quasar ? 1.4 : 1);
          const extinction = clamp(core * .9 + torus * .3, 0, .95);
          const energy = emission * (.6 + .5 * luma) * (1 - .92 * extinction);
          const mix = .6, cr = Math.min(1, red * (1 - mix) + palette[0] * mix), cg = Math.min(1, green * (1 - mix) + palette[1] * mix), cb = Math.min(1, blue * (1 - mix) + palette[2] * mix);
          const index = ((z * N + y) * N + x) * 4;
          volume[index] = Math.min(255, Math.round(cr * energy * 255 * 4.0));
          volume[index + 1] = Math.min(255, Math.round(cg * energy * 255 * 4.0));
          volume[index + 2] = Math.min(255, Math.round(cb * energy * 255 * 4.0));
          volume[index + 3] = Math.round(extinction * 255);
        }
      }
    }
    const stars = imageStars(data, width, height, 2000, bounds, 'compact', palette);
    return {data: volume, grid: [N, N, N], bounds, byteLength: volume.byteLength, stars, split: true};
  }

  function buildBelt(name, data, width, height, bounds, N) {
    const [bx, by, bz] = bounds, volume = new Uint8Array(N * N * N * 4), inverse = 1 / (N - 1), linear = new Float32Array(256);
    for (let i = 0; i < 256; i++) linear[i] = Math.pow(i / 255, 2.2);
    const icy = /柯伊伯|kuiper/i.test(name), palette = icy ? [.55, .72, 1] : [.82, .66, .48], scale = icy ? 5.4 : 4.4;
    for (let z = 0; z < N; z++) {
      const wz = ((z * inverse) * 2 - 1) * bz, W = wz / bz;
      for (let y = 0; y < N; y++) {
        const wy = ((y * inverse) * 2 - 1) * by, V = wy / by;
        for (let x = 0; x < N; x++) {
          const wx = ((x * inverse) * 2 - 1) * bx, U = wx / bx;
          const px = clamp(Math.round((U * .5 + .5) * (width - 1)), 0, width - 1), py = clamp(Math.round((.5 - V * .5) * (height - 1)), 0, height - 1);
          const pixel = (py * width + px) * 4;
          const luma = (data[pixel] * .2126 + data[pixel + 1] * .7152 + data[pixel + 2] * .0722) / 255;
          const radius = Math.hypot(U, V), ring = Math.exp(-Math.pow((radius - .66) / .20, 2) - Math.pow(W / .14, 2));
          const halo = Math.exp(-Math.pow((radius - .66) / .34, 2) - Math.pow(W / .22, 2)) * .28;
          const texture = .55 + .75 * luma + .18 * Math.sin(U * 14 + W * 9) * Math.sin(V * 13 - W * 7);
          const field = (ring * (.7 + 1.05 * luma) + halo) * (.85 + .15 * texture);
          const extinction = clamp(field * .05, 0, .18);
          const energy = field * (.8 + .5 * luma) * (1 - .9 * extinction);
          const index = ((z * N + y) * N + x) * 4;
          const cr = Math.min(1, linear[data[pixel]] * .7 + palette[0] * .3), cg = Math.min(1, linear[data[pixel + 1]] * .7 + palette[1] * .3), cb = Math.min(1, linear[data[pixel + 2]] * .7 + palette[2] * .3);
          volume[index] = Math.min(255, Math.round(cr * energy * 255 * scale));
          volume[index + 1] = Math.min(255, Math.round(cg * energy * 255 * scale));
          volume[index + 2] = Math.min(255, Math.round(cb * energy * 255 * scale));
          volume[index + 3] = Math.round(extinction * 255);
        }
      }
    }
    const stars = imageStars(data, width, height, icy ? 24000 : 12000, bounds, 'belt', palette);
    return {data: volume, grid: [N, N, N], bounds, byteLength: volume.byteLength, stars, split: true};
  }

  function buildComet(data, width, height, bounds, N) {
    const [bx, by, bz] = bounds, volume = new Uint8Array(N * N * N * 4), inverse = 1 / (N - 1), linear = new Float32Array(256);
    for (let i = 0; i < 256; i++) linear[i] = Math.pow(i / 255, 2.2);
    for (let z = 0; z < N; z++) {
      const wz = ((z * inverse) * 2 - 1) * bz, W = wz / bz;
      for (let y = 0; y < N; y++) {
        const wy = ((y * inverse) * 2 - 1) * by, V = wy / by;
        for (let x = 0; x < N; x++) {
          const wx = ((x * inverse) * 2 - 1) * bx, U = wx / bx;
          const px = clamp(Math.round((U * .5 + .5) * (width - 1)), 0, width - 1), py = clamp(Math.round((.5 - V * .5) * (height - 1)), 0, height - 1);
          const pixel = (py * width + px) * 4;
          const luma = (data[pixel] * .2126 + data[pixel + 1] * .7152 + data[pixel + 2] * .0722) / 255;
          const radius = Math.hypot(U, V, W);
          const coma = Math.exp(-Math.pow(radius / .13, 2));
          const tail = Math.exp(-Math.pow((U + .32) / .45, 2) - Math.pow(V / .13, 2) - Math.pow(W / .13, 2));
          const field = coma + tail * .55 * (.5 + .5 * luma);
          const extinction = clamp(coma * .12, 0, .3);
          const energy = field * (.7 + .5 * luma) * (1 - .9 * extinction);
          const index = ((z * N + y) * N + x) * 4;
          const cr = linear[data[pixel]] * .5 + .45, cg = linear[data[pixel + 1]] * .5 + .55, cb = linear[data[pixel + 2]] * .5 + .55;
          volume[index] = Math.min(255, Math.round(cr * energy * 255 * 3.8));
          volume[index + 1] = Math.min(255, Math.round(cg * energy * 255 * 3.8));
          volume[index + 2] = Math.min(255, Math.round(cb * energy * 255 * 3.8));
          volume[index + 3] = Math.round(extinction * 255);
        }
      }
    }
    const stars = imageStars(data, width, height, 1000, bounds, 'comet', [.7, .85, 1]);
    return {data: volume, grid: [N, N, N], bounds, byteLength: volume.byteLength, stars, split: true};
  }

  function buildCentaurus(data, width, height, N) {
    const scaleX = 1.28, scaleY = 1.28 * height / width, box = 1.35, bounds = [scaleX, scaleY, box];
    const volume = new Uint8Array(N * N * N * 4), inverse = 1 / (N - 1);
    const linear = new Float32Array(256);
    for (let i = 0; i < 256; i++) linear[i] = Math.pow(i / 255, 2.2);
    const angle = 50 * Math.PI / 180, inclination = 65 * Math.PI / 180;
    const cosAngle = Math.cos(angle), sinAngle = Math.sin(angle), sinTilt = Math.sin(inclination);
    const luminance = new Float32Array(width * height), cumulative = new Float64Array(width * height);
    let total = 0;
    for (let i = 0; i < luminance.length; i++) {
      const index = i * 4;
      luminance[i] = (data[index] * .2126 + data[index + 1] * .7152 + data[index + 2] * .0722) / 255;
      total += Math.pow(Math.max(0, luminance[i] - .008), .82);
      cumulative[i] = total;
    }
    for (let z = 0; z < N; z++) {
      const wz = ((z * inverse) * 2 - 1) * box;
      for (let y = 0; y < N; y++) {
        const wy = ((y * inverse) * 2 - 1) * scaleY, v = -wy / scaleY;
        for (let x = 0; x < N; x++) {
          const wx = ((x * inverse) * 2 - 1) * scaleX, u = wx / scaleX;
          const px = clamp(Math.round((u * .5 + .5) * (width - 1)), 0, width - 1), py = clamp(Math.round((.5 - v * .5) * (height - 1)), 0, height - 1);
          const pixel = (py * width + px) * 4;
          const red = linear[data[pixel]], green = linear[data[pixel + 1]], blue = linear[data[pixel + 2]];
          const luma = red * .2126 + green * .7152 + blue * .0722, radius = Math.hypot(u, v);
          const bulge = Math.exp(-Math.pow(radius / .38, 2) - Math.pow(wz / .28, 2));
          const diskTilt = -.10 * v + .045 * Math.sin(u * 2.5 + .8);
          const disk = Math.exp(-Math.pow((wz - diskTilt) / .065, 2) - Math.pow(radius / 1.02, 4));
          const halo = Math.exp(-Math.pow(radius / 1.15, 2) - Math.pow(wz / .55, 2)) * .22;
          const emission = bulge * .85 + disk * .9 + halo * .25;
          const along = wx * cosAngle + wy * sinAngle, across = -wx * sinAngle + wy * cosAngle;
          const warp = .055 * Math.sin(along * 3.1 + .6) + .02 * Math.sin(along * 6.2);
          const dustHeight = wz - (across * sinTilt + warp + .06);
          let dust = Math.exp(-Math.pow(dustHeight / .06, 2) - Math.pow(across / .18, 2) - Math.pow(along / 1.0, 4));
          dust *= .55 + .45 * Math.sin(along * 5.1 + across * 3.3) * Math.sin(across * 17 + along * 1.7);
          const coreHole = clamp((Math.hypot(wx, wy) - .05) / .14, 0, 1);
          const extinction = clamp(dust * 2.4 * (.3 + .7 * coreHole), 0, 1);
          const energy = emission * (.55 + .75 * luma) * (1 - .92 * extinction);
          const index = ((z * N + y) * N + x) * 4;
          volume[index] = Math.min(255, Math.round(red * energy * 255 * 3.4));
          volume[index + 1] = Math.min(255, Math.round(green * energy * 255 * 3.4));
          volume[index + 2] = Math.min(255, Math.round(blue * energy * 255 * 3.4));
          volume[index + 3] = Math.round(extinction * 255);
        }
      }
    }
    function gaussian() {
      let a = 0, b = 0;
      while (!a) a = random();
      while (!b) b = random();
      return Math.sqrt(-2 * Math.log(a)) * Math.cos(2 * Math.PI * b);
    }
    function sample() {
      const target = random() * total;
      let low = 0, high = cumulative.length - 1;
      while (low < high) {
        const middle = (low + high) >> 1;
        if (cumulative[middle] < target) low = middle + 1; else high = middle;
      }
      return low;
    }
    const stars = [], starTarget = 24000;
    for (let attempt = 0; stars.length < starTarget && attempt < starTarget * 2; attempt++) {
      let i = sample();
      for (let tries = 0; tries < 4 && luminance[i] < .012; tries++) i = sample();
      const px = i % width, py = (i / width) | 0, pixel = i * 4;
      const u = (px / (width - 1) - .5) * 2, v = (py / (height - 1) - .5) * 2;
      const light = luminance[i], radius = Math.min(1.15, Math.hypot(u, v));
      let z;
      if (random() < .42) z = -.10 * v * scaleY + .045 * Math.sin(u * 2.5 + .8) * (1 - .4 * radius) + gaussian() * .03 * (1 - .3 * radius);
      else z = gaussian() * .30 * Math.sqrt(Math.max(0, 1 - .55 * radius * radius)) + .025 * Math.sin(u * 1.9 + 1.1);
      if (Math.abs(z) > box * .98) continue;
      const warm = .8 + .2 * random();
      stars.push([
        u * scaleX, -v * scaleY, z,
        Math.min(1, data[pixel] / 255 * (1.05 + .45 * light)) * warm,
        Math.min(1, data[pixel + 1] / 255 * (.95 + .35 * light)) * warm,
        Math.min(1, data[pixel + 2] / 255 * (.9 + .25 * light)) * warm,
        (.0025 + .006 * Math.pow(random(), 3.2)) * (.75 + 1.4 * light)
      ]);
    }
    return {data: volume, grid: [N, N, N], bounds, byteLength: volume.byteLength, stars, split: true};
  }

  self.onmessage = event => {
    const {name, kind, shape, mode, bounds, width, height, data, resolution} = event.data;
    try {
      const N = resolution || 192;
      const pixels = new Uint8ClampedArray(data);
      random = stableRandom(name, mode || kind || shape, pixels);
      const result = mode === 'centaurus'
        ? buildCentaurus(pixels, width, height, N)
        : mode === 'andromeda'
          ? buildAndromeda(pixels, width, height, N)
          : mode === 'milkyway'
            ? buildGalaxy(name, 'barred', pixels, width, height, bounds, N)
            : mode === 'cluster'
            ? buildCluster(name, shape, pixels, width, height, bounds, N)
            : mode === 'region'
              ? buildRegion(name, shape, pixels, width, height, bounds, N)
              : mode === 'compact'
                ? buildCompact(name, shape, pixels, width, height, bounds, N)
                : mode === 'belt'
                  ? buildBelt(name, pixels, width, height, bounds, N)
                  : mode === 'comet'
                    ? buildComet(pixels, width, height, bounds, N)
                    : kind === 'nebula'
                      ? buildNebula(name, shape, pixels, width, height, bounds, N)
                      : buildGalaxy(name, shape, pixels, width, height, bounds, N);
      self.postMessage({name, ...result}, [result.data.buffer]);
    } catch (error) {
      self.postMessage({name, error: error.message});
    }
  };
})();
