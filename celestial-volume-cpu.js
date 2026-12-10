(() => {
  'use strict';
  const math = Math;
  const aces = value => math.min(1, math.max(0, value * (2.51 * value + .03) / (value * (2.43 * value + .59) + .14)));
  function render(data, entry, matrix, focal, width, height) {
    const [nx, ny, nz] = entry.grid, [bx, by, bz] = entry.bounds;
    const physical = !!entry.physical;
    const value = new Float64Array(4), direction = new Float64Array(3);
    const origin = [matrix[0][2] * 3.2, matrix[1][2] * 3.2, matrix[2][2] * 3.2];
    const bounds = [bx, by, bz], pixels = new Uint8ClampedArray(width * height * 4), aspect = width / height;
    function sample(px, py, pz) {
      value.fill(0);
      const ux = (px / bx + 1) * .5, uy = (1 - py / by) * .5, uz = (pz / bz + 1) * .5;
      if (ux < 0 || ux > 1 || uy < 0 || uy > 1 || uz < 0 || uz > 1) return;
      const x = ux * (nx - 1), y = uy * (ny - 1), z = uz * (nz - 1);
      const x0 = math.floor(x), y0 = math.floor(y), z0 = math.floor(z);
      const fx = x - x0, fy = y - y0, fz = z - z0;
      const x1 = math.min(nx - 1, x0 + 1), y1 = math.min(ny - 1, y0 + 1), z1 = math.min(nz - 1, z0 + 1);
      for (let dz = 0; dz < 2; dz++) for (let dy = 0; dy < 2; dy++) {
        const row = ((dz ? z1 : z0) * ny + (dy ? y1 : y0)) * nx;
        const weight = (dy ? fy : 1 - fy) * (dz ? fz : 1 - fz) / 255;
        const a = (row + x0) * 4, b = (row + x1) * 4, wa = weight * (1 - fx), wb = weight * fx;
        value[0] += data[a] * wa + data[b] * wb; value[1] += data[a + 1] * wa + data[b + 1] * wb;
        value[2] += data[a + 2] * wa + data[b + 2] * wb; value[3] += data[a + 3] * wa + data[b + 3] * wb;
      }
    }
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      const rx = ((x + .5) / width * 2 - 1) * aspect, ry = 1 - (y + .5) / height * 2;
      const length = math.sqrt(rx * rx + ry * ry + focal * focal);
      for (let axis = 0; axis < 3; axis++) direction[axis] = (matrix[axis][0] * rx + matrix[axis][1] * ry - matrix[axis][2] * focal) / length;
      let start = 0, end = Infinity;
      for (let axis = 0; axis < 3; axis++) {
        const d = direction[axis];
        if (math.abs(d) < 1e-8) {if (math.abs(origin[axis]) > bounds[axis]) end = -1; continue;}
        const a = (-bounds[axis] - origin[axis]) / d, b = (bounds[axis] - origin[axis]) / d;
        start = math.max(start, math.min(a, b)); end = math.min(end, math.max(a, b));
      }
      if (end <= start) continue;
      const step = (end - start) / 48;
      const dx = direction[0] * step, dy = direction[1] * step, dz = direction[2] * step;
      let px = origin[0] + direction[0] * (start + step * .5), py = origin[1] + direction[1] * (start + step * .5), pz = origin[2] + direction[2] * (start + step * .5);
      let red = 0, green = 0, blue = 0, alpha = 0;
      for (let i = 0; i < 48 && alpha < .995; i++, px += dx, py += dy, pz += dz) {
        sample(px, py, pz);
        const opacity = 1 - math.exp(-value[3] * step * 13);
        if (entry.split) {
          const extinction = 1 - math.exp(-value[3] * step * 12);
          red += (1 - alpha) * value[0] * step * 3;
          green += (1 - alpha) * value[1] * step * 3;
          blue += (1 - alpha) * value[2] * step * 3;
          alpha += (1 - alpha) * extinction;
        } else if (physical) {
          red += (1 - alpha) * value[0] * value[3] * step * 13;
          green += (1 - alpha) * value[1] * value[3] * step * 13;
          blue += (1 - alpha) * value[2] * value[3] * step * 13;
          alpha += (1 - alpha) * opacity;
        } else {
          const weight = (1 - alpha) * opacity;
          red += value[0] * weight; green += value[1] * weight; blue += value[2] * weight; alpha += weight;
        }
      }
      const index = (y * width + x) * 4;
      if (entry.split) {
        const coverage = math.max(alpha, math.min(1, math.max(red, green, blue) * 1.4));
        pixels[index] = math.pow(aces(red * 1.12), 1 / 2.2) * 255;
        pixels[index + 1] = math.pow(aces(green * 1.12), 1 / 2.2) * 255;
        pixels[index + 2] = math.pow(aces(blue * 1.12), 1 / 2.2) * 255;
        pixels[index + 3] = coverage * 255;
      } else {
        const scale = 1.12 / math.max(alpha, .0001) * 255;
        pixels[index] = math.min(255, red * scale); pixels[index + 1] = math.min(255, green * scale); pixels[index + 2] = math.min(255, blue * scale); pixels[index + 3] = alpha * 255;
      }
    }
    if (entry.stars) for (const star of entry.stars) {
      const vx = matrix[0][0] * star[0] + matrix[1][0] * star[1] + matrix[2][0] * star[2];
      const vy = matrix[0][1] * star[0] + matrix[1][1] * star[1] + matrix[2][1] * star[2];
      const vz = matrix[0][2] * star[0] + matrix[1][2] * star[1] + matrix[2][2] * star[2], depth = 3.2 - vz;
      if (depth <= 0) continue;
      const sx = width / 2 + vx * focal / depth * height / 2, sy = height / 2 - vy * focal / depth * height / 2;
      const pointSize = math.max(1, math.min(10, star[6] * focal / depth * height)), radius = pointSize / 2;
      const x0 = math.max(0, math.ceil(sx - radius - .5)), x1 = math.min(width - 1, math.floor(sx + radius - .5));
      const y0 = math.max(0, math.ceil(sy - radius - .5)), y1 = math.min(height - 1, math.floor(sy + radius - .5));
      if (x1 < x0 || y1 < y0) continue;
      const dx = star[0] - origin[0], dy = star[1] - origin[1], dz = star[2] - origin[2];
      const distance = math.sqrt(dx * dx + dy * dy + dz * dz);
      direction[0] = dx / distance; direction[1] = dy / distance; direction[2] = dz / distance;
      let start = 0, end = distance;
      for (let axis = 0; axis < 3; axis++) {
        const d = direction[axis];
        if (math.abs(d) < 1e-8) {if (math.abs(origin[axis]) > bounds[axis]) end = -1; continue;}
        const a = (-bounds[axis] - origin[axis]) / d, b = (bounds[axis] - origin[axis]) / d;
        start = math.max(start, math.min(a, b)); end = math.min(end, math.max(a, b));
      }
      let sumAlpha = 0;
      const step = math.max(0, end - start) / 32;
      if (step > 0) for (let i = 0; i < 32; i++) {
        const t = start + (i + .5) * step;
        sample(origin[0] + direction[0] * t, origin[1] + direction[1] * t, origin[2] + direction[2] * t);
        sumAlpha += value[3];
      }
      const opacity = .85 * math.exp(-sumAlpha * step * 13);
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const rx = (x + .5 - sx) / pointSize, ry = (y + .5 - sy) / pointSize, r2 = rx * rx + ry * ry;
        if (r2 > .25) continue;
        const alpha = opacity * math.exp(-r2 * 20), index = (y * width + x) * 4;
        const weight = pixels[index + 3] / 255 * (1 - alpha), outAlpha = alpha + weight;
        if (outAlpha <= 0) continue;
        pixels[index] = (star[3] * 255 * alpha + pixels[index] * weight) / outAlpha;
        pixels[index + 1] = (star[4] * 255 * alpha + pixels[index + 1] * weight) / outAlpha;
        pixels[index + 2] = (star[5] * 255 * alpha + pixels[index + 2] * weight) / outAlpha;
        pixels[index + 3] = outAlpha * 255;
      }
    }
    return pixels;
  }
  globalThis.CelestialVolumeCPU = {render};
})();
