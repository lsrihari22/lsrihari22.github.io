import { BufferAttribute, BufferGeometry } from "three";

const TAU = Math.PI * 2;

function seeded(seed: number) {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let value = Math.imul(state ^ (state >>> 15), 1 | state);
    value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

export function createParticles(count: number) {
  const random = seeded(22);
  const gauss = () => (random() + random() + random() - 1.5) * 0.9;
  const hole = new Float32Array(count * 3);
  const link = new Float32Array(count * 3);
  const lane = new Float32Array(count * 3);
  const sheet = new Float32Array(count * 4);
  const portal = new Float32Array(count * 3);
  const rand = new Float32Array(count * 4);

  for (let i = 0; i < count; i++) {
    const kind = random();
    rand.set([kind, random(), random(), random()], i * 4);

    if (kind < 0.7) {
      const radius = 2.15 + Math.pow(random(), 1.7) * 4.6;
      hole.set([radius, random() * TAU, gauss() * 0.05 * radius * 0.5], i * 3);
    } else if (kind < 0.86) {
      hole.set([1.78 + Math.pow(random(), 2.4) * 0.75, random() * TAU, gauss() * 0.1], i * 3);
    } else {
      hole.set([9 + random() * 16, random() * TAU, (random() - 0.5) * 24], i * 3);
    }

    const half = 1.05;
    const bend = 0.95;
    const length = 4 * half + TAU * bend;
    let along = random() * length;
    let cx = 0;
    let cy = 0;
    let nx = 0;
    let ny = 0;
    if (along < 2 * half) {
      cx = along - half; cy = bend; ny = 1;
    } else if (along < 2 * half + Math.PI * bend) {
      const angle = Math.PI / 2 - (along - 2 * half) / bend;
      nx = Math.cos(angle); ny = Math.sin(angle);
      cx = half + nx * bend; cy = ny * bend;
    } else if (along < 4 * half + Math.PI * bend) {
      along -= 2 * half + Math.PI * bend;
      cx = half - along; cy = -bend; ny = -1;
    } else {
      const angle = -Math.PI / 2 - (along - 4 * half - Math.PI * bend) / bend;
      nx = Math.cos(angle); ny = Math.sin(angle);
      cx = -half + nx * bend; cy = ny * bend;
    }
    const tube = random() * TAU;
    const thickness = 0.3 * (random() < 0.82 ? 1 : Math.sqrt(random()));
    const x = cx + nx * Math.cos(tube) * thickness;
    const y = cy + ny * Math.cos(tube) * thickness;
    const z = Math.sin(tube) * thickness;
    if (i % 2) link.set([x - 1.42, y, z], i * 3);
    else link.set([x + 1.42, z, y], i * 3);

    const role = random();
    if (role < 0.2) lane.set([-1, random(), Math.cbrt(random())], i * 3);
    else if (role < 0.36) lane.set([4 + Math.floor(random() * 4), random(), Math.cbrt(random())], i * 3);
    else {
      const packet = Math.floor(random() * 11) / 11;
      const trail = -Math.pow(random(), 2) * 0.055;
      lane.set([Math.floor(random() * 4), packet + trail + 1, random()], i * 3);
    }

    const part = random();
    const width = 3.3;
    const height = 4.5;
    if (part < 0.34) {
      const page = Math.floor(random() * 3);
      const edge = random() * (2 * width + 2 * height);
      let px: number;
      let py: number;
      if (edge < width) { px = edge - width / 2; py = height / 2; }
      else if (edge < 2 * width) { px = edge - width * 1.5; py = -height / 2; }
      else if (edge < 2 * width + height) { px = -width / 2; py = edge - 2 * width - height / 2; }
      else { px = width / 2; py = edge - 2 * width - height * 1.5; }
      sheet.set([px + page * 0.34 + gauss() * 0.02, py + page * 0.26 + gauss() * 0.02, -page * 0.6, 0], i * 4);
    } else if (part < 0.44) {
      sheet.set([(random() - 0.5) * width, (random() - 0.5) * height, 0, 0], i * 4);
    } else {
      const row = Math.floor(random() * 3);
      const rowY = 1.25 - row * 1.25;
      const role2 = random();
      if (role2 < 0.3) {
        const line = Math.floor(random() * 2);
        sheet.set([-0.35 + random() * (line ? 1.1 : 1.7), rowY + (line ? -0.16 : 0.16) + gauss() * 0.035, 0.02, 0], i * 4);
      } else if (role2 < 0.55) {
        const side = Math.floor(random() * 4);
        const t = (random() - 0.5) * 0.72;
        const e = 0.36;
        const box = [[t, e], [t, -e], [e, t], [-e, t]][side]!;
        sheet.set([-0.98 + box[0]!, rowY + box[1]!, 0.02, 0], i * 4);
      } else {
        const t = random();
        const short = t < 0.36;
        const u = short ? t / 0.36 : (t - 0.36) / 0.64;
        const mx = short ? -0.24 + u * 0.2 : -0.04 + u * 0.46;
        const my = short ? 0.02 - u * 0.22 : -0.2 + u * 0.56;
        sheet.set([-0.98 + mx + gauss() * 0.045, rowY + my + gauss() * 0.045, 0.1, row + 1], i * 4);
      }
    }

    portal.set([Math.floor(random() * 9) / 9 * TAU + gauss() * 0.14, 2.5 + gauss() * 0.35, random()], i * 3);
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(hole, 3));
  geometry.setAttribute("aLink", new BufferAttribute(link, 3));
  geometry.setAttribute("aLane", new BufferAttribute(lane, 3));
  geometry.setAttribute("aSheet", new BufferAttribute(sheet, 4));
  geometry.setAttribute("aPortal", new BufferAttribute(portal, 3));
  geometry.setAttribute("aRand", new BufferAttribute(rand, 4));
  return geometry;
}
