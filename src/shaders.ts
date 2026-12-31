import { services } from "./shapes";

export const particleVertex = `
uniform float uTime, uStage, uIntro, uWarp, uOutage, uFound, uExpire, uBreak, uCheck, uSize, uPull;
uniform vec2 uMouse;
uniform vec3 uServices[${services.length}];
attribute vec3 aLink, aLane, aPortal;
attribute vec4 aNetwork, aSheet, aRand;
varying vec3 vColor;
varying float vAlpha;

const float PI = 3.14159265;
struct Dot { vec3 p; vec3 c; float a; float s; };

mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
vec3 ball(float a, float b) {
  float z = a * 2.0 - 1.0;
  float r = sqrt(max(0.0, 1.0 - z * z));
  return vec3(r * cos(b * 6.2831), r * sin(b * 6.2831), z);
}

Dot hole() {
  Dot d;
  vec3 h = position;
  float kind = aRand.x;
  d.s = 0.7 + aRand.z * 0.9;
  if (kind < 0.7) {
    float angle = h.y + uTime * 2.4 / pow(h.x, 1.5);
    vec3 p = vec3(cos(angle) * h.x, h.z, sin(angle) * h.x);
    float heat = smoothstep(6.4, 2.1, h.x);
    float side = 0.62 + 0.55 * cos(angle + 0.6);
    d.c = mix(vec3(0.75, 0.13, 0.05), vec3(1.0, 0.72, 0.4), heat) * (0.35 + side);
    d.a = 0.35 + heat * 0.6;
    p.yz *= rot(-0.24);
    p.xy *= rot(0.2);
    d.p = p;
  } else if (kind < 0.86) {
    float angle = h.y + uTime * 0.5;
    d.p = vec3(cos(angle) * h.x, sin(angle) * h.x, h.z);
    float edge = smoothstep(2.5, 1.78, h.x);
    d.c = mix(vec3(0.9, 0.24, 0.08), vec3(1.0, 0.84, 0.62), edge) * (0.75 + 0.35 * cos(angle + 0.8));
    d.a = 0.25 + edge * 0.7;
  } else {
    float angle = h.y + uTime * 0.01;
    d.p = vec3(cos(angle) * h.x, h.z * 0.7, -4.0 - abs(sin(angle)) * h.x);
    d.c = mix(vec3(0.55, 0.75, 1.0), vec3(1.0, 0.9, 0.8), aRand.y);
    d.a = 0.35 + 0.4 * aRand.z;
    d.s = 1.0 + aRand.w;
  }
  return d;
}

vec3 sway(vec3 p) {
  p.xz *= rot(0.26 * sin(uTime * 0.28));
  p.yz *= rot(0.14 + 0.08 * sin(uTime * 0.4));
  return p;
}

Dot ring(vec3 to, vec3 b) {
  Dot d;
  float on = clamp(uFound * 1.6 - aRand.y * 0.6, 0.0, 1.0);
  on = 1.0 - pow(1.0 - on, 3.0);
  vec3 dust = b * vec3(4.0, 3.1, 2.6) * (0.75 + aRand.w * 0.4);
  dust.xz *= rot(uTime * 0.06);
  float angle = aNetwork.z * 6.2831 + uTime * 0.35;
  d.p = mix(dust, sway(to) + vec3(cos(angle), sin(angle), 0.0) * aNetwork.w, on);
  d.c = mix(vec3(0.5, 0.45, 0.95), vec3(1.0, 0.9, 0.82), on);
  d.a = mix(0.22, 0.75, on);
  d.s = 0.75 + aRand.w * 0.5;
  return d;
}

Dot service(vec3 to, vec3 b) {
  Dot d;
  float hop = aNetwork.w;
  float hot = smoothstep(hop * 0.24, hop * 0.24 + 0.28, uOutage);
  float mine = step(hop, 0.6);
  vec3 p;
  if (abs(aNetwork.x - aNetwork.y) < 0.5) {
    b.xz *= rot(uTime * 0.6);
    p = to + b * aNetwork.z * 0.33 * (1.0 + hot * 0.22 * (0.5 + 0.5 * sin(uTime * 5.0 - hop)));
    d.a = 0.62;
  } else {
    float moving = step(0.0, aNetwork.z);
    float s = mix(-aNetwork.z, fract(aNetwork.z + uTime * 0.16), moving);
    s = mix(s, pow(s, 0.4), hot * moving);
    p = mix(uServices[int(max(aNetwork.x, 0.0) + 0.5)], to, s) + b * (0.018 + moving * 0.03 + hot * 0.04);
    d.a = mix(0.2, 0.62, moving) + hot * 0.1;
  }
  vec3 good = mix(vec3(0.38, 0.3, 1.0), vec3(0.62, 0.72, 1.0), aRand.w);
  d.c = mix(good, vec3(1.0, 0.2, 0.15), hot);
  d.c = mix(d.c, mix(vec3(0.3, 0.32, 0.45), vec3(1.0, 0.3, 0.2), mine), uFound);
  d.a *= mix(1.0, mix(0.4, 1.15, mine), uFound);
  d.p = sway(p);
  d.s = 0.75 + aRand.w * 0.5;
  return d;
}

Dot network() {
  Dot d;
  vec3 b = ball(aRand.y, aRand.z);
  vec3 to = uServices[int(aNetwork.y + 0.5)];
  if (aNetwork.x < -0.5) d = ring(to, b);
  else d = service(to, b);
  return d;
}

Dot link() {
  Dot d;
  vec3 p = aLink;
  float first = step(p.x, 0.0);
  float gone = smoothstep(aRand.y * 0.7, aRand.y * 0.7 + 0.3, uExpire);
  p.yz *= rot(uTime * 0.35);
  p.xy *= rot(0.38);
  p.xz *= rot(0.35 * sin(uTime * 0.3));
  vec3 away = ball(aRand.z, aRand.w);
  p += away * gone * (1.5 + aRand.x * 4.0) + vec3(0.0, gone * gone * 2.6, 0.0);
  d.c = mix(vec3(0.16, 0.42, 1.0), vec3(0.45, 0.8, 1.0), aRand.y);
  d.c = mix(d.c, vec3(1.0, 0.58, 0.12), max(gone, step(0.93, aRand.z)));
  d.p = p;
  d.a = 0.62 * (1.0 - gone * 0.92);
  d.s = 0.75 + aRand.x * 0.6 + first * 0.1;
  return d;
}

Dot lane() {
  Dot d;
  float k = aLane.x;
  vec3 b = ball(aRand.y, aRand.z);
  d.s = 0.8 + aRand.w * 0.6;
  if (k < 0.0) {
    vec3 p = b * (0.35 + 0.65 * aLane.z) * 0.85;
    p.xz *= rot(uTime * 0.7);
    d.p = p + vec3(-3.1, 0.0, 0.0);
    d.c = vec3(0.7, 0.92, 1.0);
    d.a = 0.55;
    return d;
  }
  float id = k > 3.5 ? k - 4.0 : k;
  float broken = step(2.5, id) * uBreak;
  vec3 end = vec3(2.9, (1.5 - id) * 1.35, 0.4 * sin(id * 2.0));
  vec3 good = mix(vec3(0.12, 0.85, 0.55), vec3(0.2, 0.75, 1.0), id / 3.0);
  if (k > 3.5) {
    vec3 p = b * (0.4 + 0.6 * aLane.z) * 0.42;
    p.yz *= rot(uTime * 0.9 * (1.0 - broken));
    p *= 1.0 + broken * 0.35 * aRand.w;
    d.p = p + end;
    d.c = mix(good, vec3(1.0, 0.16, 0.12), broken);
    d.a = 0.7 - broken * 0.15 * (1.0 + sin(uTime * 9.0));
    return d;
  }
  float s = fract(aLane.y + uTime * (0.1 + 0.018 * id));
  float queued = 0.3 + 0.34 * pow(s, 0.6);
  s = mix(s, queued, broken);
  float curve = smoothstep(0.0, 1.0, s);
  vec3 p = mix(vec3(-3.1, 0.0, 0.0), end, vec3(s, curve, s));
  p.z += sin(s * PI) * (id - 1.5) * 0.7;
  p += b * (0.05 + broken * 0.12);
  d.p = p;
  d.c = mix(good, vec3(1.0, 0.24, 0.12), broken);
  d.a = 0.75 * smoothstep(0.0, 0.1, s);
  return d;
}

Dot sheet() {
  Dot d;
  vec3 p = aSheet.xyz;
  float k = aSheet.w;
  d.c = mix(vec3(0.85, 0.88, 1.0), vec3(1.0, 0.5, 0.68), step(0.2, -p.z) * 0.9);
  d.a = p.z > 0.01 ? 0.2 : 0.5;
  d.s = 0.75 + aRand.w * 0.5;
  if (k > 0.5) {
    float on = clamp((uCheck - (k - 1.0)) * 1.4 - aRand.y * 0.4, 0.0, 1.0);
    on = 1.0 - pow(1.0 - on, 3.0);
    p += (1.0 - on) * (ball(aRand.y, aRand.z) * 1.6 + vec3(0.0, 0.0, 3.0));
    d.c = vec3(1.0, 0.82, 0.16);
    d.a = on * 0.42;
    d.s = 0.9;
  }
  p.xz *= rot(-0.5 + 0.16 * sin(uTime * 0.5));
  p.yz *= rot(0.16 + 0.05 * sin(uTime * 0.7));
  p.y += 0.12 * sin(uTime * 0.8);
  d.p = p;
  return d;
}

Dot portal() {
  Dot d;
  float z = fract(aPortal.z + uTime * 0.045);
  float depth = -z * 26.0 + 5.0;
  float angle = aPortal.x + depth * 0.2 + uTime * 0.12;
  float r = aPortal.y * (1.0 + 0.12 * sin(depth * 0.7 + uTime));
  d.p = vec3(cos(angle) * r, sin(angle) * r, depth);
  d.c = mix(vec3(0.35, 0.95, 0.9), vec3(0.95, 0.35, 0.75), 0.5 + 0.5 * sin(aPortal.x + depth * 0.25));
  d.a = 0.7 * smoothstep(0.0, 0.12, z) * smoothstep(1.0, 0.6, z);
  d.s = 0.9;
  return d;
}

Dot shape(float i) {
  Dot d;
  if (i < 0.5) d = hole();
  else if (i < 1.5) d = network();
  else if (i < 2.5) d = link();
  else if (i < 3.5) d = lane();
  else if (i < 4.5) d = sheet();
  else if (i < 5.5) d = portal();
  else d = hole();
  return d;
}

void main() {
  float stage = clamp(uStage, 0.0, 5.999);
  float from = floor(stage);
  float t = clamp(fract(stage) * 1.55 - aRand.y * 0.55, 0.0, 1.0);
  t = t * t * (3.0 - 2.0 * t);
  Dot a = shape(from);
  Dot b = shape(from + 1.0);
  float mid = sin(t * PI);
  vec3 dir = ball(aRand.z, aRand.w);
  vec3 p = mix(a.p, b.p, t);
  p += dir * mid * (1.3 + aRand.x * 2.2);
  p.xy = mix(p.xy, rot(mid * 1.3) * p.xy, 0.8);
  vec3 color = mix(a.c, b.c, t) * (1.0 + mid * 0.4);
  float alpha = mix(a.a, b.a, t);

  float arrive = clamp(uIntro * 1.6 - aRand.w * 0.6, 0.0, 1.0);
  arrive = 1.0 - pow(1.0 - arrive, 4.0);
  vec3 start = dir * (12.0 + aRand.y * 16.0);
  start.xy *= rot((1.0 - arrive) * 3.0);
  p = mix(start, p, arrive);

  vec4 world = modelMatrix * vec4(p, 1.0);
  vec2 gap = world.xy - uMouse;
  float reach = exp(-dot(gap, gap) * 1.15);
  world.xy += normalize(gap + 0.0001) * reach * uPull;
  world.z += reach * uPull * 0.9;
  color += reach * abs(uPull) * vec3(0.22, 0.3, 0.4);

  vec4 view = viewMatrix * world;
  view.z += uWarp * aRand.z * 2.0;
  gl_Position = projectionMatrix * view;
  gl_PointSize = min(uSize * mix(a.s, b.s, t) / max(0.6, -view.z), 22.0);
  vColor = color;
  vAlpha = alpha * arrive * smoothstep(0.8, 2.6, -view.z);
}
`;

export const particleFragment = `
uniform float uDim;
varying vec3 vColor;
varying float vAlpha;
void main() {
  float d = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.05, d);
  gl_FragColor = vec4(vColor, a * a * vAlpha * uDim);
}
`;

export const skyVertex = `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.9999, 1.0); }
`;

export const skyFragment = `
uniform float uTime, uAspect;
uniform vec3 uTint;
varying vec2 vUv;
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + 1.0), f.x), f.y);
}
void main() {
  vec2 p = (vUv - 0.5) * vec2(uAspect, 1.0) * 2.2;
  float n = noise(p * 1.3 + 40.0 + uTime * 0.02) * 0.6 + noise(p * 3.1 + 90.0 - uTime * 0.03) * 0.3 + noise(p * 7.0 + 60.0) * 0.1;
  float cloud = smoothstep(0.42, 0.95, n);
  gl_FragColor = vec4(vec3(0.008, 0.011, 0.02) + uTint * cloud * 0.16, 1.0);
}
`;

export const finalFragment = `
uniform sampler2D tDiffuse;
uniform float uTime, uShift, uAspect, uGain;
uniform vec4 uWave;
varying vec2 vUv;
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
void main() {
  vec2 uv = vUv;
  vec2 away = (uv - uWave.xy) * vec2(uAspect, 1.0);
  float dist = length(away);
  float ring = exp(-pow((dist - uWave.z) * 14.0, 2.0)) * uWave.w;
  uv -= normalize(away + 0.0001) * ring * 0.045;
  vec2 fromCenter = uv - 0.5;
  vec2 shift = fromCenter * (uShift * 0.03 + ring * 0.05 + 0.0012);
  vec3 color = vec3(texture2D(tDiffuse, uv + shift).r, texture2D(tDiffuse, uv).g, texture2D(tDiffuse, uv - shift).b);
  color *= uGain;
  color = color / (1.0 + max(max(color.r, color.g), color.b) * 0.28);
  color *= 1.0 - dot(fromCenter, fromCenter) * 0.75;
  color = pow(max(color, 0.0), vec3(0.4545 * 1.55));
  color += (hash(gl_FragCoord.xy + fract(uTime) * 91.0) - 0.5) * 0.028;
  gl_FragColor = vec4(color, 1.0);
}
`;
