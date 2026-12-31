import { gsap } from "gsap";
import {
  AdditiveBlending, Color, HalfFloatType, Group, Mesh, MeshBasicMaterial, PerspectiveCamera, PlaneGeometry, Points,
  Scene, ShaderMaterial, SphereGeometry, Vector2, Vector3, Vector4, WebGLRenderer, WebGLRenderTarget,
} from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { finalFragment, particleFragment, particleVertex, skyFragment, skyVertex } from "./shaders";
import { createParticles, services } from "./shapes";

const places = [
  { x: 2.5, y: 0.25, scale: 1, tint: "#ff6a2a" },
  { x: -3.5, y: 0, scale: 0.8, tint: "#7a3cff" },
  { x: 2.9, y: 0, scale: 0.98, tint: "#1e5bff" },
  { x: -3.75, y: 0, scale: 0.68, tint: "#0fb981" },
  { x: 3, y: 0, scale: 0.95, tint: "#d43f75" },
  { x: 0, y: 0, scale: 1.15, tint: "#22c7bd" },
  { x: 0, y: 0.6, scale: 1.25, tint: "#ff6a2a" },
];

export interface SceneState {
  stage: number;
  dim: number;
  speed: number;
}

export function createScene(canvas: HTMLCanvasElement, still: boolean) {
  const renderer = new WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance", stencil: false });
  const small = innerWidth < 860;
  const count = small ? 22_000 : 64_000;
  let ratio = Math.min(devicePixelRatio, small ? 2 : 1.75);

  const scene = new Scene();
  const camera = new PerspectiveCamera(42, 1, 0.1, 80);
  camera.position.z = 11;

  const uniforms = {
    uTime: { value: still ? 6 : 0 }, uStage: { value: 0 }, uIntro: { value: still ? 1 : 0 }, uWarp: { value: 0 },
    uServices: { value: services.map((place) => new Vector3(...place)) }, uOutage: { value: 0 }, uFound: { value: 0 },
    uExpire: { value: 0 }, uBreak: { value: 0 }, uCheck: { value: 1 }, uSize: { value: 1 }, uPull: { value: 0 },
    uDim: { value: 1 }, uMouse: { value: new Vector2(99, 99) },
  };
  const geometry = createParticles(count);
  const points = new Points(geometry, new ShaderMaterial({
    uniforms, vertexShader: particleVertex, fragmentShader: particleFragment,
    transparent: true, depthWrite: false, blending: AdditiveBlending,
  }));
  points.frustumCulled = false;
  const core = new Mesh(new SphereGeometry(1.62, 48, 32), new MeshBasicMaterial({ color: 0x000000 }));
  const group = new Group();
  group.add(core, points);

  const skyUniforms = { uTime: uniforms.uTime, uAspect: { value: 1 }, uTint: { value: new Color(places[0]!.tint) } };
  const sky = new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({
    uniforms: skyUniforms, vertexShader: skyVertex, fragmentShader: skyFragment, depthWrite: false, depthTest: false,
  }));
  sky.frustumCulled = false;
  sky.renderOrder = -1;
  scene.add(sky, group);

  const composer = new EffectComposer(renderer, new WebGLRenderTarget(1, 1, { type: HalfFloatType }));
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new Vector2(1, 1), small ? 0.3 : 0.6, small ? 0.4 : 0.6, 0.12);
  composer.addPass(bloom);
  const final = new ShaderPass(new ShaderMaterial({
    uniforms: {
      tDiffuse: { value: null }, uTime: uniforms.uTime, uShift: { value: 0 }, uGain: { value: 1 }, uAspect: { value: 1 },
      uWave: { value: new Vector4(0.5, 0.5, 0, 0) },
    },
    vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
    fragmentShader: finalFragment,
  }));
  composer.addPass(final);
  const wave = final.uniforms.uWave!.value as Vector4;

  const state: SceneState = { stage: 0, dim: 1, speed: 0 };
  const pointer = new Vector2(99, 99);
  const look = new Vector2();
  const colors = places.map((place) => new Color(place.tint));
  let wide = true;
  let halfHeight = 1;
  let halfWidth = 1;
  let shownStage = 0;
  let last = 0;
  let queued = false;

  function resize() {
    const width = innerWidth;
    const height = canvas.clientHeight || innerHeight;
    wide = width / height > 1.05 && width > 860;
    renderer.setPixelRatio(ratio);
    renderer.setSize(width, height, false);
    composer.setPixelRatio(ratio);
    composer.setSize(width, height);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    halfHeight = Math.tan((camera.fov * Math.PI) / 360) * camera.position.z;
    halfWidth = halfHeight * camera.aspect;
    skyUniforms.uAspect.value = camera.aspect;
    final.uniforms.uAspect!.value = camera.aspect;
    uniforms.uSize.value = height * ratio * (small ? 0.027 : 0.036);
    request();
  }

  function frame(delta: number) {
    const ease = still ? 1 : 1 - Math.exp(-delta * 6);
    shownStage += (state.stage - shownStage) * ease;
    const from = Math.min(Math.floor(shownStage), places.length - 2);
    const mix = shownStage - from;
    const smooth = mix * mix * (3 - 2 * mix);
    const a = places[from]!;
    const b = places[from + 1]!;
    const spread = wide ? Math.min(1, halfWidth / 7.2) : 0;
    const fit = wide ? 1 : Math.min(0.62, halfWidth / 5.4);
    group.position.x = (a.x + (b.x - a.x) * smooth) * spread;
    group.position.y = a.y + (b.y - a.y) * smooth + (wide ? 0 : halfHeight * 0.42);
    group.scale.setScalar((a.scale + (b.scale - a.scale) * smooth) * fit);
    const near = Math.max(0, 1 - Math.min(Math.abs(shownStage), Math.abs(places.length - 1 - shownStage)) * 2.4);
    core.scale.setScalar(Math.max(0.001, near * Math.min(1, uniforms.uIntro.value * 1.2)));
    core.visible = near > 0.01;
    skyUniforms.uTint.value.copy(colors[from]!).lerp(colors[from + 1]!, smooth);

    uniforms.uStage.value = shownStage;
    uniforms.uDim.value += (state.dim - uniforms.uDim.value) * ease;
    uniforms.uWarp.value += (state.speed - uniforms.uWarp.value) * ease;
    final.uniforms.uShift!.value = Math.abs(uniforms.uWarp.value);
    if (!still) {
      uniforms.uTime.value += delta * (1 + Math.abs(uniforms.uWarp.value) * 1.5);
      uniforms.uMouse.value.lerp(new Vector2(pointer.x * halfWidth, pointer.y * halfHeight), pointer.x > 50 ? 1 : ease);
      look.lerp(pointer.x > 50 ? new Vector2() : pointer, 1 - Math.exp(-delta * 2.5));
      camera.position.x = look.x * 0.55;
      camera.position.y = look.y * 0.4;
      camera.lookAt(0, 0, 0);
    }
    composer.render(delta);
  }

  function request() {
    if (!still || queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      frame(0.016);
    });
  }

  const samples: number[] = [];
  let quality = 0;
  function adapt(delta: number) {
    if (document.hidden || delta > 0.5 || uniforms.uTime.value < 3) return;
    samples.push(delta);
    if (samples.length < 50) return;
    const typical = samples.sort((x, y) => x - y)[25]!;
    samples.length = 0;
    if (typical < 0.022 || quality >= 3) return;
    quality++;
    if (quality === 1) ratio = Math.min(ratio, 1);
    if (quality === 2) geometry.setDrawRange(0, Math.floor(count * 0.5));
    if (quality === 3) {
      bloom.enabled = false;
      final.uniforms.uGain!.value = 2;
      ratio = 0.75;
    }
    resize();
  }

  function loop(now: number) {
    const elapsed = last ? (now - last) / 1000 : 0.016;
    last = now;
    adapt(elapsed);
    frame(Math.min(elapsed, 0.05));
    requestAnimationFrame(loop);
  }

  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();

  const tween = (target: { value: number }, value: number, duration: number, ease = "power2.inOut") => {
    gsap.killTweensOf(target);
    if (still) {
      target.value = value;
      request();
    } else gsap.to(target, { value, duration, ease });
  };

  if (!still) {
    requestAnimationFrame(loop);
    gsap.to(uniforms.uIntro, { value: 1, duration: 2.8, ease: "power2.out" });
    addEventListener("pointermove", (event) => {
      if (event.pointerType === "touch") return;
      pointer.set((event.clientX / innerWidth) * 2 - 1, 1 - (event.clientY / innerHeight) * 2);
      gsap.to(uniforms.uPull, { value: 0.75, duration: 0.6, overwrite: true });
    }, { passive: true });
    document.documentElement.addEventListener("pointerleave", () => gsap.to(uniforms.uPull, { value: 0, duration: 0.8, overwrite: true }));
    addEventListener("pointerdown", (event) => {
      wave.set(event.clientX / innerWidth, 1 - event.clientY / innerHeight, 0, 1);
      gsap.killTweensOf(wave);
      gsap.to(wave, { z: 1.5, w: 0, duration: 1.3, ease: "power2.out" });
    }, { passive: true });
  }

  return {
    state,
    request,
    outage(step: number) {
      tween(uniforms.uOutage, step > 0 ? 1 : 0, step > 0 ? 1.8 : 0.9);
      tween(uniforms.uFound, step > 1 ? 1 : 0, step > 1 ? 1.5 : 0.7);
    },
    expire(on: boolean) { tween(uniforms.uExpire, on ? 1 : 0, on ? 2 : 1.4); },
    breakLane(on: boolean) { tween(uniforms.uBreak, on ? 1 : 0, 0.8); },
    check(done: number) { tween(uniforms.uCheck, done, 0.9, "power2.out"); },
  };
}

export type SceneHandle = ReturnType<typeof createScene>;
