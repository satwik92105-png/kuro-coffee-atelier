import * as THREE from 'three';
import gsap from 'gsap';
import { createViewportGuard } from '../../../shared/motion-core.js';

const FULL_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

// Pass 1: 384x216 Real-Time Curl Fluid & Pointer Wake FBO (RGBA8 safe across all devices)
const FLUID_FRAG = /* glsl */ `
  precision highp float;
  uniform sampler2D uPrev;
  uniform vec2 uTexel;
  uniform vec2 uPointer;
  uniform vec2 uPointerDelta;
  uniform float uTime;
  uniform float uScrollVelocity;
  uniform float uShockwave;
  varying vec2 vUv;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  void main() {
    float n1 = noise(vUv * 4.5 + vec2(uTime * 0.14, -uTime * 0.11));
    float n2 = noise(vUv * 4.5 + vec2(-uTime * 0.12 + 3.1, uTime * 0.15));
    vec2 curl = (vec2(n1, n2) - 0.5) * 0.0055;
    curl.y += uScrollVelocity * 0.0045;

    vec4 center = texture2D(uPrev, clamp(vUv - curl, 0.002, 0.998));
    vec4 blur = (
      texture2D(uPrev, clamp(vUv - curl + vec2(uTexel.x, 0.0), 0.002, 0.998)) +
      texture2D(uPrev, clamp(vUv - curl - vec2(uTexel.x, 0.0), 0.002, 0.998)) +
      texture2D(uPrev, clamp(vUv - curl + vec2(0.0, uTexel.y), 0.002, 0.998)) +
      texture2D(uPrev, clamp(vUv - curl - vec2(0.0, uTexel.y), 0.002, 0.998))
    ) * 0.25;

    vec4 prev = mix(center, blur, 0.28);
    float density = prev.r * 0.958;
    vec2 flow = (prev.gb - 0.5) * 0.94;

    float d = distance(vUv, uPointer);
    float speed = clamp(length(uPointerDelta) * 28.0, 0.08, 1.0);
    float splat = exp(-d * d * 135.0) * speed;
    density = clamp(density + splat * 0.58 + abs(uScrollVelocity) * 0.014 * n1, 0.0, 1.0);
    flow = clamp(flow + normalize(uPointerDelta + 0.0001) * splat * 0.48, -0.5, 0.5);

    if (uShockwave > 0.005) {
      float ring = exp(-pow(abs(d - (1.0 - uShockwave) * 0.72) * 18.0, 2.0)) * uShockwave;
      density = clamp(density + ring * 0.68, 0.0, 1.0);
    }

    gl_FragColor = vec4(density, flow.x + 0.5, flow.y + 0.5, clamp(splat + uShockwave * 0.5, 0.0, 1.0));
  }
`;

// Sculptural Iridescent Molten-Brass Ribbon Shader (180x32 high-subdivision centerpiece)
const SCULPT_VERT = /* glsl */ `
  uniform float uTime;
  uniform float uTwist;
  uniform float uScrollVelocity;
  varying vec3 vNormalView;
  varying vec3 vViewPos;
  varying vec2 vUv;
  varying float vNoise;

  void main() {
    vUv = uv;
    vec3 pos = position;
    float wave = sin(uv.x * 18.8495 + uTime * 1.15) * cos(uv.y * 6.2831 - uTime * 0.9);
    float breathe = wave * (0.045 + uTwist * 0.045 + clamp(abs(uScrollVelocity), 0.0, 1.0) * 0.05);
    pos += normal * breathe;

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    vNormalView = normalize(normalMatrix * normal);
    vViewPos = -mvPos.xyz;
    vNoise = wave;
    gl_Position = projectionMatrix * mvPos;
  }
`;

const SCULPT_FRAG = /* glsl */ `
  precision highp float;
  uniform vec3 uBaseColor;
  uniform vec3 uRimColor;
  uniform vec3 uCrestColor;
  uniform float uTime;
  uniform float uShockwave;
  varying vec3 vNormalView;
  varying vec3 vViewPos;
  varying vec2 vUv;
  varying float vNoise;

  void main() {
    vec3 N = normalize(vNormalView);
    vec3 V = normalize(vViewPos);

    vec3 L1 = normalize(vec3(0.55 * cos(uTime * 0.3), 0.78, 0.6));
    vec3 H1 = normalize(L1 + V);
    float nh1 = max(dot(N, H1), 0.0);
    float nh1_8 = pow(nh1, 24.0);

    vec3 L2 = normalize(vec3(-0.7, -0.35, 0.55));
    vec3 H2 = normalize(L2 + V);
    float nh2 = pow(max(dot(N, H2), 0.0), 10.0);

    float ndv = clamp(dot(N, V), 0.0, 1.0);
    float fresnel = pow(1.0 - ndv, 2.4);

    // Striated spun-brass & coffee-oil interference sheen
    float bands = 0.5 + 0.5 * sin(vUv.x * 48.0 + vNoise * 2.5 - uTime * 0.6);
    vec3 darkBody = mix(uBaseColor, uCrestColor * 0.65, bands * 0.55 + ndv * 0.3);
    vec3 col = darkBody;
    col += uRimColor * fresnel * (1.05 + bands * 0.45);
    col += mix(uRimColor, vec3(1.0, 0.96, 0.88), 0.65) * (nh1_8 * 0.85 + nh2 * 0.28);
    col += uRimColor * uShockwave * fresnel * 0.8;

    gl_FragColor = vec4(col, 1.0);
  }
`;

// Volumetric God Rays
const RAY_VERT = /* glsl */ `
  uniform float uScrollVelocity;
  uniform vec2 uMouse;
  uniform float uPhase;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec3 pos = position;
    pos.x += (uv.y - 0.5) * (uScrollVelocity * 0.9 + (uMouse.x - 0.5) * 1.15) * (0.7 + 0.3 * sin(uPhase));
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const RAY_FRAG = /* glsl */ `
  precision highp float;
  uniform float uTime;
  uniform float uPhase;
  uniform vec3 uRayColor;
  uniform float uIntensity;
  varying vec2 vUv;
  void main() {
    float hMask = sin(vUv.x * 3.14159265);
    hMask *= hMask;
    float vMask = smoothstep(0.0, 0.25, vUv.y) * smoothstep(1.0, 0.06, vUv.y);
    float ribbons = 0.55 + 0.45 * sin(vUv.x * 13.0 + uTime * 0.35 + uPhase);
    gl_FragColor = vec4(uRayColor, hMask * vMask * ribbons * uIntensity);
  }
`;

// 1,200 Multi-Plane Thermal Aroma Bokeh Particles
const BOKEH_VERT = /* glsl */ `
  attribute float aScale;
  attribute float aPhase;
  attribute float aDepthLayer;
  uniform float uTime;
  uniform float uScrollVelocity;
  uniform vec2 uPointerWorld;
  uniform float uDpr;
  varying float vAlpha;
  varying float vStretch;

  void main() {
    vec3 pos = position;
    float t = uTime * 0.28 + aPhase;
    pos.x += sin(t + pos.y * 0.4) * 0.52;
    pos.y += cos(t * 0.8 + pos.x * 0.35) * 0.42;
    pos.z += uScrollVelocity * aDepthLayer * 1.25;

    vec2 d = pos.xy - uPointerWorld;
    float inf = exp(-dot(d, d) * 0.24);
    vec2 tangent = vec2(-d.y, d.x);
    pos.xy += normalize(d + tangent * 0.78 + vec2(0.0001)) * inf * 0.85;

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    float distToCam = max(0.85, -mvPos.z);
    float isFg = step(0.88, aDepthLayer);
    float sizeMul = mix(92.0, 140.0, isFg);
    gl_PointSize = clamp(aScale * uDpr * (sizeMul / distToCam), 2.5, mix(14.0, 22.0, isFg));
    float baseA = mix(0.42 + 0.3 * sin(t * 1.4), 0.16 + 0.08 * sin(t), isFg);
    vAlpha = clamp((20.0 - distToCam) * 0.058, 0.0, 1.0) * (baseA + inf * 0.34);
    vStretch = clamp(abs(uScrollVelocity) * 1.9, 0.0, 0.7);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const BOKEH_FRAG = /* glsl */ `
  precision highp float;
  uniform vec3 uParticleColor;
  varying float vAlpha;
  varying float vStretch;
  void main() {
    vec2 c = gl_PointCoord - vec2(0.5);
    c.y *= (1.0 - vStretch);
    float r2 = dot(c, c);
    if (r2 > 0.25) discard;
    float bokeh = smoothstep(0.25, 0.015, r2);
    gl_FragColor = vec4(uParticleColor, bokeh * bokeh * vAlpha);
  }
`;

// DOM-Synced Curved Specimen Cards (Chamber 03 & 04 plates)
const PLANE_VERT = /* glsl */ `
  uniform float uScrollVelocity;
  uniform float uHover;
  uniform vec2 uHoverUv;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec3 pos = position;
    pos.y += sin(uv.x * 3.14159265) * uScrollVelocity * 0.068;
    float dist = distance(uv, uHoverUv);
    pos.z += smoothstep(0.45, 0.0, dist) * uHover * 0.032;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const PLANE_FRAG = /* glsl */ `
  precision highp float;
  uniform sampler2D uTexture;
  uniform float uScrollVelocity;
  uniform float uHover;
  uniform vec2 uHoverUv;
  uniform float uTime;
  uniform float uOpacity;
  uniform float uZoom;
  uniform vec2 uPan;
  uniform vec2 uPlaneSize;
  uniform float uTexAspect;
  uniform float uRadiusPx;
  varying vec2 vUv;

  vec2 coverUv(vec2 uv, float planeAspect, float texAspect) {
    vec2 s = vec2(1.0);
    if (planeAspect > texAspect) s.y = texAspect / planeAspect;
    else s.x = planeAspect / texAspect;
    return (uv - 0.5) * s + 0.5;
  }

  void main() {
    vec2 pPx = (vUv - 0.5) * uPlaneSize;
    float maxR = min(uRadiusPx, min(uPlaneSize.x, uPlaneSize.y) * 0.5);
    vec2 halfSize = uPlaneSize * 0.5 - vec2(maxR);
    vec2 d = abs(pPx) - halfSize;
    float sdf = length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - maxR;
    float cornerAlpha = 1.0 - smoothstep(-1.0, 1.0, sdf);
    if (cornerAlpha <= 0.001 || uOpacity <= 0.001) discard;

    float planeAspect = uPlaneSize.x / max(1.0, uPlaneSize.y);
    vec2 uv = coverUv(vUv, planeAspect, max(0.01, uTexAspect));
    uv = (uv - 0.5) / max(0.01, uZoom) + 0.5 + uPan;

    if (uHover > 0.005) {
      float dist = distance(vUv, uHoverUv);
      float ripple = sin(dist * 24.0 - uTime * 4.5) * smoothstep(0.42, 0.0, dist) * uHover * 0.012;
      uv += normalize(vUv - uHoverUv + 0.0001) * ripple;
    }

    float rgbShift = abs(uScrollVelocity) * 0.0075 + uHover * 0.0025;
    vec3 rgb;
    if (rgbShift > 0.0005) {
      rgb.r = texture2D(uTexture, clamp(uv + vec2(rgbShift, 0.0), 0.001, 0.999)).r;
      rgb.g = texture2D(uTexture, clamp(uv, 0.001, 0.999)).g;
      rgb.b = texture2D(uTexture, clamp(uv - vec2(rgbShift, 0.0), 0.001, 0.999)).b;
    } else {
      rgb = texture2D(uTexture, clamp(uv, 0.001, 0.999)).rgb;
    }
    gl_FragColor = vec4(rgb, uOpacity * cornerAlpha);
  }
`;

// Pass 4: Cinema Post-Processing Composite (Halation Bloom + Fluid Smoke + Chromatic Fringe + Micro Film Grain)
const POST_FRAG = /* glsl */ `
  precision highp float;
  uniform sampler2D uSceneTex;
  uniform sampler2D uFluidTex;
  uniform vec2 uTexel;
  uniform vec3 uBaseColor;
  uniform vec3 uRimColor;
  uniform float uScrollVelocity;
  uniform float uShockwave;
  uniform float uTime;
  varying vec2 vUv;

  float grain(vec2 p) {
    return fract(sin(dot(p, vec2(12.9898, 78.233)) + uTime * 7.3) * 43758.5453);
  }

  void main() {
    vec2 center = vUv - 0.5;
    float edgeDist = length(center);
    float ca = (abs(uScrollVelocity) * 0.0045 + uShockwave * 0.012) * edgeDist;
    vec2 dir = normalize(center + 0.0001) * ca;

    float r = texture2D(uSceneTex, clamp(vUv + dir, 0.001, 0.999)).r;
    float g = texture2D(uSceneTex, vUv).g;
    float b = texture2D(uSceneTex, clamp(vUv - dir, 0.001, 0.999)).b;
    vec3 col = vec3(r, g, b);

    vec2 o = uTexel * 5.0;
    vec3 bloomTap = (
      texture2D(uSceneTex, clamp(vUv + vec2(o.x, o.y), 0.001, 0.999)).rgb +
      texture2D(uSceneTex, clamp(vUv + vec2(-o.x, o.y), 0.001, 0.999)).rgb +
      texture2D(uSceneTex, clamp(vUv + vec2(o.x, -o.y), 0.001, 0.999)).rgb +
      texture2D(uSceneTex, clamp(vUv + vec2(-o.x, -o.y), 0.001, 0.999)).rgb
    ) * 0.25;
    float luma = dot(bloomTap, vec3(0.299, 0.587, 0.114));
    col += mix(bloomTap, uRimColor, 0.4) * smoothstep(0.28, 0.92, luma) * 0.36;

    // Luminous fluid smoke curl wake
    vec4 fl = texture2D(uFluidTex, vUv);
    col += mix(uRimColor, vec3(1.0, 0.92, 0.78), 0.25) * fl.r * 0.22;

    col += (grain(vUv * 800.0) - 0.5) * 0.028;
    col = mix(uBaseColor * 0.85, col, smoothstep(1.3, 0.38, edgeDist * 1.15));
    gl_FragColor = vec4(col, 1.0);
  }
`;

// Camera flight path across the 5 spatial chambers
const FLIGHT_KEYFRAMES = [
  { p: 0.0, pos: new THREE.Vector3(0.0, 0.15, 6.2), look: new THREE.Vector3(0.0, 0.0, 0.0) },
  { p: 0.25, pos: new THREE.Vector3(-2.1, 0.85, 4.4), look: new THREE.Vector3(-0.35, 0.1, 0.0) },
  { p: 0.5, pos: new THREE.Vector3(1.9, -0.4, 5.2), look: new THREE.Vector3(0.2, 0.0, 0.0) },
  { p: 0.75, pos: new THREE.Vector3(-0.4, 1.85, 4.7), look: new THREE.Vector3(0.0, 0.05, 0.0) },
  { p: 1.0, pos: new THREE.Vector3(0.0, 0.1, 7.2), look: new THREE.Vector3(0.0, 0.0, 0.0) },
];

function sampleFlight(progress, outPos, outLook) {
  const c = gsap.utils.clamp(0, 1, progress);
  for (let i = 0; i < FLIGHT_KEYFRAMES.length - 1; i++) {
    const a = FLIGHT_KEYFRAMES[i];
    const b = FLIGHT_KEYFRAMES[i + 1];
    if (c >= a.p && c <= b.p) {
      const t = (c - a.p) / Math.max(0.0001, b.p - a.p);
      const st = t * t * (3 - 2 * t);
      outPos.lerpVectors(a.pos, b.pos, st);
      outLook.lerpVectors(a.look, b.look, st);
      return;
    }
  }
  outPos.copy(FLIGHT_KEYFRAMES[FLIGHT_KEYFRAMES.length - 1].pos);
  outLook.copy(FLIGHT_KEYFRAMES[FLIGHT_KEYFRAMES.length - 1].look);
}

export function initSpatialUniverseWebGL({ canvas, lenis, getHorizontalState, getDocProgress }) {
  if (!canvas) return null;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, alpha: false, antialias: false, powerPreference: 'high-performance' });
  } catch {
    return null;
  }

  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  renderer.setPixelRatio(dpr);
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.autoClear = false;

  const rtOpts = {
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    format: THREE.RGBAFormat,
    type: THREE.UnsignedByteType,
    depthBuffer: false,
    stencilBuffer: false,
  };

  let fluidA = new THREE.WebGLRenderTarget(384, 216, rtOpts);
  let fluidB = new THREE.WebGLRenderTarget(384, 216, rtOpts);
  const sceneRT = new THREE.WebGLRenderTarget(
    Math.max(1, Math.round(window.innerWidth * dpr)),
    Math.max(1, Math.round(window.innerHeight * dpr)),
    rtOpts
  );

  // Pass 1: Fluid
  const fluidCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quadGeo = new THREE.PlaneGeometry(2, 2);
  const fluidUniforms = {
    uPrev: { value: fluidA.texture },
    uTexel: { value: new THREE.Vector2(1 / 384, 1 / 216) },
    uPointer: { value: new THREE.Vector2(0.5, 0.5) },
    uPointerDelta: { value: new THREE.Vector2(0, 0) },
    uTime: { value: 0 },
    uScrollVelocity: { value: 0 },
    uShockwave: { value: 0 },
  };
  const fluidScene = new THREE.Scene();
  const fluidMat = new THREE.ShaderMaterial({ vertexShader: FULL_VERT, fragmentShader: FLUID_FRAG, uniforms: fluidUniforms, depthWrite: false, depthTest: false });
  fluidScene.add(new THREE.Mesh(quadGeo, fluidMat));

  // Pass 2: 3D Sculpture World
  const bg3dScene = new THREE.Scene();
  const perspCam = new THREE.PerspectiveCamera(42, window.innerWidth / Math.max(1, window.innerHeight), 0.1, 80);
  perspCam.position.copy(FLIGHT_KEYFRAMES[0].pos);
  const camTarget = FLIGHT_KEYFRAMES[0].pos.clone();
  const lookTarget = FLIGHT_KEYFRAMES[0].look.clone();
  const curLook = FLIGHT_KEYFRAMES[0].look.clone();

  const targetBase = new THREE.Color('#050507');
  const targetCrest = new THREE.Color('#2c1d15');
  const targetRim = new THREE.Color('#e6c38a');
  let targetTwist = 0.25;
  let currentTwist = 0.25;

  // High-subdivision Sculptural TorusKnot Crema/Brass Vortex
  const sculptGeo = new THREE.TorusKnotGeometry(1.45, 0.34, 180, 32, 2, 3);
  const sculptUniforms = {
    uTime: { value: 0 },
    uTwist: { value: 0.25 },
    uScrollVelocity: { value: 0 },
    uShockwave: { value: 0 },
    uBaseColor: { value: new THREE.Color('#09080c') },
    uCrestColor: { value: new THREE.Color('#2c1d15') },
    uRimColor: { value: new THREE.Color('#e6c38a') },
  };
  const sculptMat = new THREE.ShaderMaterial({
    vertexShader: SCULPT_VERT,
    fragmentShader: SCULPT_FRAG,
    uniforms: sculptUniforms,
  });
  const sculptGroup = new THREE.Group();
  const sculptMesh = new THREE.Mesh(sculptGeo, sculptMat);
  sculptGroup.add(sculptMesh);

  // Outer Precision Gyroscopic Calibration Ring
  const ringGeo = new THREE.TorusGeometry(2.55, 0.012, 16, 128);
  const ringMat = new THREE.MeshBasicMaterial({ color: '#e6c38a', transparent: true, opacity: 0.32 });
  const outerRing = new THREE.Mesh(ringGeo, ringMat);
  outerRing.rotation.x = Math.PI * 0.38;
  sculptGroup.add(outerRing);

  const ringGeo2 = new THREE.TorusGeometry(2.95, 0.008, 12, 128);
  const ringMat2 = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.16 });
  const outerRing2 = new THREE.Mesh(ringGeo2, ringMat2);
  outerRing2.rotation.y = Math.PI * 0.28;
  sculptGroup.add(outerRing2);

  bg3dScene.add(sculptGroup);

  // Volumetric God Rays
  const rayGeo = new THREE.PlaneGeometry(1, 1, 1, 1);
  const rays = [
    { x: -4.8, y: 1.8, z: -5.5, rotZ: -0.45, w: 4.0, h: 20, phase: 0.5, intensity: 0.09 },
    { x: -0.9, y: 2.2, z: -4.5, rotZ: -0.37, w: 3.6, h: 22, phase: 2.0, intensity: 0.10 },
    { x: 2.8, y: 1.6, z: -5.8, rotZ: -0.49, w: 4.4, h: 20, phase: 3.5, intensity: 0.085 },
    { x: 5.5, y: 2.0, z: -5.0, rotZ: -0.41, w: 3.8, h: 22, phase: 5.0, intensity: 0.09 },
  ].map((cfg) => {
    const uniforms = {
      uTime: { value: 0 },
      uScrollVelocity: { value: 0 },
      uMouse: { value: new THREE.Vector2(0.5, 0.5) },
      uPhase: { value: cfg.phase },
      uRayColor: { value: new THREE.Color('#e6c38a') },
      uIntensity: { value: cfg.intensity },
    };
    const mat = new THREE.ShaderMaterial({
      vertexShader: RAY_VERT,
      fragmentShader: RAY_FRAG,
      uniforms,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: THREE.AdditiveBlending,
    });
    const mesh = new THREE.Mesh(rayGeo, mat);
    mesh.scale.set(cfg.w, cfg.h, 1);
    mesh.position.set(cfg.x, cfg.y, cfg.z);
    mesh.rotation.z = cfg.rotZ;
    mesh.renderOrder = -2;
    bg3dScene.add(mesh);
    return { mesh, mat, uniforms };
  });

  // 1,200 Multi-Plane Thermal Bokeh Particles
  const PARTICLE_COUNT = 1200;
  const pPos = new Float32Array(PARTICLE_COUNT * 3);
  const pScales = new Float32Array(PARTICLE_COUNT);
  const pPhases = new Float32Array(PARTICLE_COUNT);
  const pDepth = new Float32Array(PARTICLE_COUNT);
  for (let i = 0; i < PARTICLE_COUNT; i++) {
    const s1 = Math.sin(i * 12.9898) * 43758.5453;
    const s2 = Math.sin(i * 78.233) * 28411.1234;
    const s3 = Math.sin(i * 39.425) * 19341.7654;
    const r1 = s1 - Math.floor(s1);
    const r2 = s2 - Math.floor(s2);
    const r3 = s3 - Math.floor(s3);
    const isFg = i >= PARTICLE_COUNT * 0.9;
    pPos[i * 3] = (r1 - 0.5) * 20.0;
    pPos[i * 3 + 1] = (r2 - 0.5) * 12.0;
    pPos[i * 3 + 2] = isFg ? -0.5 + r3 * 2.5 : -11.5 + r3 * 10.5;
    pScales[i] = isFg ? 1.5 + (i % 5) * 0.35 : 0.42 + (i % 7) * 0.2;
    pPhases[i] = r1 * Math.PI * 2;
    pDepth[i] = isFg ? 0.9 + r3 * 0.2 : 0.25 + r3 * 0.6;
  }
  const bokehGeo = new THREE.BufferGeometry();
  bokehGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  bokehGeo.setAttribute('aScale', new THREE.BufferAttribute(pScales, 1));
  bokehGeo.setAttribute('aPhase', new THREE.BufferAttribute(pPhases, 1));
  bokehGeo.setAttribute('aDepthLayer', new THREE.BufferAttribute(pDepth, 1));

  const bokehUniforms = {
    uTime: { value: 0 },
    uScrollVelocity: { value: 0 },
    uPointerWorld: { value: new THREE.Vector2(0, 0) },
    uDpr: { value: dpr },
    uParticleColor: { value: new THREE.Color('#e6c38a') },
  };
  const bokehMat = new THREE.ShaderMaterial({
    vertexShader: BOKEH_VERT,
    fragmentShader: BOKEH_FRAG,
    uniforms: bokehUniforms,
    transparent: true,
    depthWrite: false,
    depthTest: false,
    blending: THREE.AdditiveBlending,
  });
  const bokehPoints = new THREE.Points(bokehGeo, bokehMat);
  bokehPoints.renderOrder = -1;
  bg3dScene.add(bokehPoints);

  // Pass 3: DOM-Synced Silk Gallery Plates (Chamber 03)
  const mediaScene = new THREE.Scene();
  const orthoCam = new THREE.OrthographicCamera(
    -window.innerWidth / 2,
    window.innerWidth / 2,
    window.innerHeight / 2,
    -window.innerHeight / 2,
    -200,
    200
  );
  orthoCam.position.z = 50;

  const sharedGeo = new THREE.PlaneGeometry(1, 1, 24, 24);
  const texLoader = new THREE.TextureLoader();
  const planes = [];
  const cleanups = [];
  const runwayMap = new Map();
  document.querySelectorAll('.l3-chamber-runway').forEach((rw) => runwayMap.set(rw, { docTop: 0, height: 0 }));

  document.querySelectorAll('[data-l3-webgl-img]').forEach((el) => {
    const src = el.getAttribute('src');
    if (!src) return;
    const frameEl = el.closest('.l3-orb-media') || el.parentElement;
    const runwayEl = el.closest('.l3-chamber-runway');

    const uniforms = {
      uTexture: { value: new THREE.Texture() },
      uScrollVelocity: { value: 0 },
      uHover: { value: 0 },
      uHoverUv: { value: new THREE.Vector2(0.5, 0.5) },
      uTime: { value: 0 },
      uOpacity: { value: 0 },
      uZoom: { value: 1.1 },
      uPan: { value: new THREE.Vector2(0, 0) },
      uPlaneSize: { value: new THREE.Vector2(1, 1) },
      uTexAspect: { value: 1.0 },
      uRadiusPx: { value: 14 },
    };

    const mat = new THREE.ShaderMaterial({
      vertexShader: PLANE_VERT,
      fragmentShader: PLANE_FRAG,
      uniforms,
      transparent: true,
      depthWrite: false,
      depthTest: false,
    });
    const mesh = new THREE.Mesh(sharedGeo, mat);
    mediaScene.add(mesh);

    const rec = {
      el,
      frameEl,
      runwayEl,
      mesh,
      mat,
      uniforms,
      inViewport: true,
      ready: false,
      docTop: 0,
      stageLeft: 0,
      stageTop: 0,
      maxTravel: 0,
      width: 0,
      height: 0,
      chapterAlpha: 0,
      targetHover: 0,
    };

    texLoader.load(src, (tex) => {
      tex.minFilter = THREE.LinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.colorSpace = THREE.NoColorSpace;
      uniforms.uTexture.value = tex;
      if (tex.image?.width && tex.image?.height) {
        uniforms.uTexAspect.value = tex.image.width / tex.image.height;
      }
      renderer.initTexture(tex);
      rec.ready = true;
      uniforms.uOpacity.value = 1;
      el.style.opacity = '0';
    });

    if (frameEl) {
      let cachedBox = null;
      const onEnter = () => {
        cachedBox = frameEl.getBoundingClientRect();
        rec.targetHover = 1;
      };
      const onMove = (e) => {
        if (!cachedBox || !cachedBox.width || !cachedBox.height) return;
        uniforms.uHoverUv.value.set(
          gsap.utils.clamp(0, 1, (e.clientX - cachedBox.left) / cachedBox.width),
          gsap.utils.clamp(0, 1, 1 - (e.clientY - cachedBox.top) / cachedBox.height)
        );
      };
      const onLeave = () => {
        cachedBox = null;
        rec.targetHover = 0;
      };
      frameEl.addEventListener('mouseenter', onEnter);
      frameEl.addEventListener('pointermove', onMove, { passive: true });
      frameEl.addEventListener('mouseleave', onLeave);
      cleanups.push(() => {
        frameEl.removeEventListener('mouseenter', onEnter);
        frameEl.removeEventListener('pointermove', onMove);
        frameEl.removeEventListener('mouseleave', onLeave);
      });
    }

    cleanups.push(
      createViewportGuard(runwayEl || frameEl, {
        onEnter: () => (rec.inViewport = true),
        onLeave: () => (rec.inViewport = false),
      })
    );
    planes.push(rec);
  });

  // Pass 4: Post Processing
  const postUniforms = {
    uSceneTex: { value: sceneRT.texture },
    uFluidTex: { value: fluidB.texture },
    uTexel: { value: new THREE.Vector2(1 / Math.max(1, window.innerWidth), 1 / Math.max(1, window.innerHeight)) },
    uBaseColor: { value: new THREE.Color('#050507') },
    uRimColor: { value: new THREE.Color('#e6c38a') },
    uScrollVelocity: { value: 0 },
    uShockwave: { value: 0 },
    uTime: { value: 0 },
  };
  const postScene = new THREE.Scene();
  const postMat = new THREE.ShaderMaterial({ vertexShader: FULL_VERT, fragmentShader: POST_FRAG, uniforms: postUniforms, depthWrite: false, depthTest: false });
  postScene.add(new THREE.Mesh(quadGeo, postMat));

  const offsetWithin = (el, ancestor) => {
    let left = 0;
    let top = 0;
    let cur = el;
    while (cur && cur !== ancestor) {
      left += cur.offsetLeft;
      top += cur.offsetTop;
      cur = cur.offsetParent;
    }
    return { left, top };
  };

  const measurePlanes = () => {
    const vh = window.innerHeight;
    runwayMap.forEach((m, rw) => {
      m.docTop = rw.offsetTop;
      m.height = rw.offsetHeight;
    });
    planes.forEach((p) => {
      p.width = p.frameEl.offsetWidth;
      p.height = p.frameEl.offsetHeight;
      p.uniforms.uPlaneSize.value.set(Math.max(1, p.width), Math.max(1, p.height));
      if (p.runwayEl) {
        const rm = runwayMap.get(p.runwayEl);
        const stageEl = p.frameEl.closest('.l3-chamber-stage');
        const off = offsetWithin(p.frameEl, stageEl);
        p.stageLeft = off.left;
        p.stageTop = off.top;
        p.docTop = rm ? rm.docTop : 0;
        p.maxTravel = rm ? Math.max(0, rm.height - vh) : 0;
      }
    });
  };

  measurePlanes();
  renderer.compile(fluidScene, fluidCam);
  renderer.compile(bg3dScene, perspCam);
  renderer.compile(mediaScene, orthoCam);
  renderer.compile(postScene, fluidCam);

  let resizeTimer = null;
  const onResize = () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const nextDpr = Math.min(window.devicePixelRatio || 1, 1.5);
      renderer.setPixelRatio(nextDpr);
      renderer.setSize(w, h, false);
      sceneRT.setSize(Math.max(1, Math.round(w * nextDpr)), Math.max(1, Math.round(h * nextDpr)));
      postUniforms.uTexel.value.set(1 / Math.max(1, w), 1 / Math.max(1, h));
      bokehUniforms.uDpr.value = nextDpr;
      perspCam.aspect = w / Math.max(1, h);
      perspCam.updateProjectionMatrix();
      orthoCam.left = -w / 2;
      orthoCam.right = w / 2;
      orthoCam.top = h / 2;
      orthoCam.bottom = -h / 2;
      orthoCam.updateProjectionMatrix();
      measurePlanes();
    }, 60);
  };
  window.addEventListener('resize', onResize, { passive: true });
  const ro = new ResizeObserver(onResize);
  ro.observe(document.body);
  cleanups.push(() => {
    clearTimeout(resizeTimer);
    window.removeEventListener('resize', onResize);
    ro.disconnect();
  });

  const mouse = { tx: 0.5, ty: 0.5, cx: 0.5, cy: 0.5, prevCx: 0.5, prevCy: 0.5, shockwave: 0 };
  const onPM = (e) => {
    mouse.tx = e.clientX / Math.max(1, window.innerWidth);
    mouse.ty = 1 - e.clientY / Math.max(1, window.innerHeight);
  };
  window.addEventListener('pointermove', onPM, { passive: true });
  cleanups.push(() => window.removeEventListener('pointermove', onPM));

  let tabHidden = document.hidden;
  const onVis = () => (tabHidden = document.hidden);
  document.addEventListener('visibilitychange', onVis);
  cleanups.push(() => document.removeEventListener('visibilitychange', onVis));

  let smoothVel = 0;
  let lastY = window.scrollY;
  let active = true;
  const t0 = performance.now();

  const tick = () => {
    if (!active || tabHidden) return;
    const elapsed = (performance.now() - t0) * 0.001;
    const sy = lenis ? lenis.scroll : window.scrollY;
    const deltaY = sy - lastY;
    lastY = sy;

    const rawVel = gsap.utils.clamp(-1, 1, (lenis && Math.abs(lenis.velocity) > 0.01 ? lenis.velocity : deltaY) / 14);
    smoothVel += (rawVel - smoothVel) * 0.1;
    mouse.prevCx = mouse.cx;
    mouse.prevCy = mouse.cy;
    mouse.cx += (mouse.tx - mouse.cx) * 0.14;
    mouse.cy += (mouse.ty - mouse.cy) * 0.14;
    mouse.shockwave *= 0.91;

    // Pass 1: Fluid
    fluidUniforms.uPrev.value = fluidA.texture;
    fluidUniforms.uPointer.value.set(mouse.cx, mouse.cy);
    fluidUniforms.uPointerDelta.value.set(
      mouse.cx - mouse.prevCx + Math.sin(elapsed * 1.4) * 0.0004,
      mouse.cy - mouse.prevCy + Math.cos(elapsed * 1.2) * 0.0004
    );
    fluidUniforms.uTime.value = elapsed;
    fluidUniforms.uScrollVelocity.value = smoothVel;
    fluidUniforms.uShockwave.value = mouse.shockwave;
    renderer.setRenderTarget(fluidB);
    renderer.render(fluidScene, fluidCam);

    const tmp = fluidA;
    fluidA = fluidB;
    fluidB = tmp;
    postUniforms.uFluidTex.value = fluidA.texture;

    // Sculpture & Rings
    currentTwist += (targetTwist - currentTwist) * 0.06;
    sculptUniforms.uTime.value = elapsed;
    sculptUniforms.uTwist.value = currentTwist;
    sculptUniforms.uScrollVelocity.value = smoothVel;
    sculptUniforms.uShockwave.value = mouse.shockwave;
    sculptUniforms.uBaseColor.value.lerp(targetBase, 0.06);
    sculptUniforms.uCrestColor.value.lerp(targetCrest, 0.06);
    sculptUniforms.uRimColor.value.lerp(targetRim, 0.06);
    ringMat.color.lerp(targetRim, 0.06);

    const docProg = getDocProgress ? getDocProgress() : 0;
    sculptGroup.rotation.y = elapsed * 0.18 + docProg * Math.PI * 1.6 + (mouse.cx - 0.5) * 0.85;
    sculptGroup.rotation.x = Math.sin(elapsed * 0.3) * 0.18 + (mouse.cy - 0.5) * 0.55;
    outerRing.rotation.z = elapsed * 0.12;
    outerRing2.rotation.z = -elapsed * 0.08;

    rays.forEach((r) => {
      r.uniforms.uTime.value = elapsed;
      r.uniforms.uScrollVelocity.value = smoothVel;
      r.uniforms.uMouse.value.set(mouse.cx, mouse.cy);
      r.uniforms.uRayColor.value.lerp(targetRim, 0.06);
    });

    bokehUniforms.uTime.value = elapsed;
    bokehUniforms.uScrollVelocity.value = smoothVel;
    bokehUniforms.uPointerWorld.value.set((mouse.cx - 0.5) * 14.0, (mouse.cy - 0.5) * 8.0);
    bokehUniforms.uParticleColor.value.lerp(targetRim, 0.06);

    sampleFlight(docProg, camTarget, lookTarget);
    camTarget.x += (mouse.cx - 0.5) * 0.65;
    camTarget.y += (mouse.cy - 0.5) * 0.42;
    perspCam.position.lerp(camTarget, 0.065);
    curLook.lerp(lookTarget, 0.065);
    perspCam.lookAt(curLook);

    // Media planes inside Chamber 03
    const w = window.innerWidth;
    const h = window.innerHeight;
    const hState = getHorizontalState ? getHorizontalState() : null;

    for (let i = 0; i < planes.length; i++) {
      const p = planes[i];
      if (!p.ready || !p.inViewport || p.width === 0 || p.height === 0) {
        p.mesh.visible = false;
        continue;
      }
      const rel = sy - p.docTop;
      const stickyShift = rel < 0 ? -rel : rel > p.maxTravel ? p.maxTravel - rel : 0;
      const vpLeft = p.stageLeft + (hState ? hState.currentX || 0 : 0);
      const vpTop = p.stageTop + stickyShift;

      if (p.chapterAlpha <= 0.005 || vpLeft + p.width < -140 || vpLeft > w + 140 || vpTop + p.height < -140 || vpTop > h + 140) {
        p.mesh.visible = false;
        continue;
      }

      p.mesh.visible = true;
      p.mesh.scale.set(p.width, p.height, 1);
      p.mesh.position.x = vpLeft + p.width / 2 - w / 2;
      p.mesh.position.y = -(vpTop + p.height / 2 - h / 2);
      p.uniforms.uOpacity.value = p.chapterAlpha;
      p.uniforms.uTime.value = elapsed;
      p.uniforms.uScrollVelocity.value = smoothVel;
      p.uniforms.uHover.value += (p.targetHover - p.uniforms.uHover.value) * 0.12;
    }

    renderer.setRenderTarget(sceneRT);
    renderer.clearColor();
    renderer.render(bg3dScene, perspCam);
    renderer.render(mediaScene, orthoCam);

    postUniforms.uBaseColor.value.lerp(targetBase, 0.06);
    postUniforms.uRimColor.value.lerp(targetRim, 0.06);
    postUniforms.uScrollVelocity.value = smoothVel;
    postUniforms.uShockwave.value = mouse.shockwave;
    postUniforms.uTime.value = elapsed;
    renderer.setRenderTarget(null);
    renderer.clearColor();
    renderer.render(postScene, fluidCam);
  };

  gsap.ticker.add(tick);

  return {
    measure: measurePlanes,
    triggerShockwave: () => (mouse.shockwave = 1.0),
    setChamberAlpha: (runwayEl, alpha) => {
      planes.forEach((p) => {
        if (p.runwayEl === runwayEl) p.chapterAlpha = alpha;
      });
    },
    setHorizontalCardPan: (idx, panX) => {
      if (planes[idx]) planes[idx].uniforms.uPan.value.x = panX;
    },
    setOriginMood: (mood) => {
      if (!mood) return;
      targetBase.set(mood.base);
      targetCrest.set(mood.crest);
      targetRim.set(mood.rim);
      if (typeof mood.twist === 'number') targetTwist = mood.twist;
      mouse.shockwave = 0.85;
    },
    getStats: () => ({
      tier: 3,
      architecture: '3d-sculpture-spatial-universe',
      hasContext: Boolean(renderer.getContext()),
      dpr: renderer.getPixelRatio(),
      fluidSimReady: Boolean(fluidA && fluidB),
      postProcessingReady: Boolean(sceneRT && postScene),
      sculptureReady: Boolean(sculptMesh && sculptGeo.attributes.position.count > 2000),
      godRayCount: rays.length,
      particleCount: PARTICLE_COUNT,
      camPos: [
        Number(perspCam.position.x.toFixed(3)),
        Number(perspCam.position.y.toFixed(3)),
        Number(perspCam.position.z.toFixed(3)),
      ],
      activeColors: [
        `#${targetBase.getHexString()}`,
        `#${sculptUniforms.uCrestColor.value.getHexString()}`,
        `#${sculptUniforms.uRimColor.value.getHexString()}`,
      ],
    }),
    destroy: () => {
      active = false;
      gsap.ticker.remove(tick);
      cleanups.forEach((fn) => fn());
      planes.forEach((p) => {
        p.el.style.opacity = '1';
        p.uniforms.uTexture.value?.dispose?.();
        p.mat.dispose();
      });
      rays.forEach((r) => r.mat.dispose());
      rayGeo.dispose();
      quadGeo.dispose();
      sharedGeo.dispose();
      sculptGeo.dispose();
      sculptMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      ringGeo2.dispose();
      ringMat2.dispose();
      bokehGeo.dispose();
      bokehMat.dispose();
      fluidMat.dispose();
      postMat.dispose();
      fluidA.dispose();
      fluidB.dispose();
      sceneRT.dispose();
      renderer.dispose();
    },
  };
}
