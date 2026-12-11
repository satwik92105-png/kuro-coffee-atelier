import * as THREE from 'three';
import gsap from 'gsap';
import { createViewportGuard } from '../shared/motion-core.js';

const TRAIL_LEN = 8;

// Layer 1 + Layer 3: Sculptural 64x64 Fresnel Obsidian & Specular Silk Terrain + Lusion 8-Point Wake
const LANDSCAPE_VERT = /* glsl */ `
  uniform float uTime;
  uniform float uScrollVelocity;
  uniform vec3 uTrail[${TRAIL_LEN}];
  varying vec3 vNormalView;
  varying vec3 vViewPos;
  varying float vElevation;
  varying float vWake;
  varying vec2 vSurfUv;

  void main() {
    vec3 pos = position;
    float surge = 1.0 + clamp(abs(uScrollVelocity) * 0.42, 0.0, 1.25);
    float px = pos.x * 0.4 + uTime * 0.24 * surge;
    float py = pos.y * 0.34 - uTime * 0.19;
    float pz = (pos.x * 0.55 - pos.y * 0.45) * 0.28 + uTime * 0.14;

    float sPx = sin(px);
    float cPx = cos(px);
    float sPy = sin(py);
    float cPy = cos(py);
    float sPz = sin(pz);
    float cPz = cos(pz);

    vec2 surfN = pos.xy * vec2(0.028, 0.038) + 0.5;
    float wake = 0.0;
    for (int i = 0; i < ${TRAIL_LEN}; i++) {
      vec3 tr = uTrail[i];
      if (tr.z > 0.005) {
        vec2 d = surfN - tr.xy;
        wake += exp(-dot(d, d) * 44.0) * tr.z;
      }
    }
    wake = clamp(wake, 0.0, 1.4);

    float h = (sPx * cPy + sPz * 0.42) * 0.88 + wake * 0.55;
    float dhdx = (cPx * 0.4 * cPy + cPz * 0.154 * 0.42) * 0.88;
    float dhdy = (-sPx * sPy * 0.34 - cPz * 0.126 * 0.42) * 0.88;
    pos.z += h;

    vec3 objNormal = normalize(vec3(-dhdx, -dhdy, 1.0));
    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    vNormalView = normalize(normalMatrix * objNormal);
    vViewPos = -mvPos.xyz;
    vElevation = h;
    vWake = wake;
    vSurfUv = pos.xy;
    gl_Position = projectionMatrix * mvPos;
  }
`;

const LANDSCAPE_FRAG = /* glsl */ `
  precision highp float;
  uniform vec3 uBaseColor;
  uniform vec3 uCrestColor;
  uniform vec3 uRimColor;
  uniform float uFogDensity;
  uniform float uTime;
  varying vec3 vNormalView;
  varying vec3 vViewPos;
  varying float vElevation;
  varying float vWake;
  varying vec2 vSurfUv;

  void main() {
    vec3 N = normalize(vNormalView);
    vec3 V = normalize(vViewPos);

    vec3 L1 = normalize(vec3(0.45 * cos(uTime * 0.22), 0.72, 0.55));
    vec3 H1 = normalize(L1 + V);
    float nh1 = max(dot(N, H1), 0.0);
    float nh1_4 = nh1 * nh1;
    nh1_4 *= nh1_4;
    float spec1 = nh1_4 * nh1_4 * nh1_4;

    vec3 L2 = normalize(vec3(-0.65, 0.35, 0.65));
    vec3 H2 = normalize(L2 + V);
    float nh2 = max(dot(N, H2), 0.0);
    float spec2 = nh2 * nh2 * nh2 * nh2;

    float f1 = clamp(1.0 - max(dot(N, V), 0.0), 0.0, 1.0);
    float fresnel = f1 * f1 * f1;
    float ridge = clamp(vElevation * 0.52 + 0.45, 0.0, 1.0);

    float veinWave = abs(fract(vElevation * 2.4 + vSurfUv.x * 0.055 - uTime * 0.055) - 0.5);
    float caustic = smoothstep(0.06, 0.0, veinWave) * (0.24 + ridge * 0.44);

    vec3 col = mix(uBaseColor, uCrestColor, ridge * 0.84);
    col += uRimColor * fresnel * (0.64 + ridge * 0.5);
    col += uRimColor * caustic * 0.48;
    col += mix(uRimColor, vec3(0.96, 0.94, 0.90), 0.55) * (spec1 * 0.46 + spec2 * 0.18);
    col += mix(uRimColor, vec3(0.98, 0.95, 0.88), 0.4) * vWake * 0.44;

    float depthSq = dot(vViewPos, vViewPos);
    float fogFactor = clamp(depthSq * uFogDensity * uFogDensity * 0.52, 0.0, 0.94);
    col = mix(col, uBaseColor, fogFactor);
    gl_FragColor = vec4(col, 1.0);
  }
`;

// Layer 2: Volumetric Light Shafts (God Rays)
const RAY_VERT = /* glsl */ `
  uniform float uScrollVelocity;
  uniform vec2 uMouse;
  uniform float uPhase;
  varying vec2 vUv;

  void main() {
    vUv = uv;
    vec3 pos = position;
    float sway = (uv.y - 0.5) * (uScrollVelocity * 0.9 + (uMouse.x - 0.5) * 1.15);
    pos.x += sway * (0.7 + 0.3 * sin(uPhase));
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
    float vMask = smoothstep(0.0, 0.28, vUv.y) * smoothstep(1.0, 0.06, vUv.y);
    float ribbons = 0.55 + 0.45 * sin(vUv.x * 14.0 + uTime * 0.35 + uPhase);
    float ribbons2 = 0.65 + 0.35 * cos(vUv.x * 23.0 - uTime * 0.22 + uPhase * 1.7);
    float alpha = hMask * vMask * ribbons * ribbons2 * uIntensity;
    gl_FragColor = vec4(uRayColor, alpha);
  }
`;

// Layer 4: Multi-Plane Depth Bokeh + Scroll Kinetic Streaks + Pointer Aroma Swirl
const BOKEH_VERT = /* glsl */ `
  attribute float aScale;
  attribute float aPhase;
  attribute float aDepthLayer;
  uniform float uTime;
  uniform float uScrollVelocity;
  uniform vec3 uTrail[4];
  uniform float uDpr;
  varying float vAlpha;
  varying float vStretch;

  void main() {
    vec3 pos = position;
    float t = uTime * 0.26 + aPhase;
    pos.x += sin(t + pos.y * 0.38) * 0.46;
    pos.y += cos(t * 0.82 + pos.x * 0.34) * 0.36;
    pos.z += uScrollVelocity * aDepthLayer * 1.15;

    float swirlGlow = 0.0;
    for (int i = 0; i < 4; i++) {
      vec3 tr = uTrail[i];
      vec2 pw = (tr.xy - 0.5) * vec2(16.0, 9.0);
      vec2 d = pos.xy - pw;
      float inf = exp(-dot(d, d) * 0.32) * tr.z;
      vec2 tangent = vec2(-d.y, d.x);
      pos.xy += normalize(d + tangent * 0.8 + vec2(0.0001)) * inf * 0.72;
      swirlGlow += inf;
    }

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    float distToCam = max(0.85, -mvPos.z);
    float isFg = step(0.88, aDepthLayer);
    float sizeMul = mix(96.0, 155.0, isFg);
    gl_PointSize = clamp(aScale * uDpr * (sizeMul / distToCam), 2.5, mix(15.0, 24.0, isFg));
    float baseA = mix(0.42 + 0.32 * sin(t * 1.4), 0.17 + 0.08 * sin(t), isFg);
    vAlpha = clamp((19.0 - distToCam) * 0.062, 0.0, 1.0) * (baseA + clamp(swirlGlow * 0.35, 0.0, 0.35));
    vStretch = clamp(abs(uScrollVelocity) * 1.85, 0.0, 0.7);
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

// DOM-Synced 28x28 Silk Cloth Media Planes (Spotlight-Faded for 3D Background Visibility)
const PLANE_VERT = /* glsl */ `
  uniform float uScrollVelocity;
  uniform float uHover;
  uniform vec2 uHoverUv;
  varying vec2 vUv;

  void main() {
    vUv = uv;
    vec3 pos = position;
    float wave = sin(uv.x * 3.14159265) * uScrollVelocity * 0.065;
    float dist = distance(uv, uHoverUv);
    float bulge = smoothstep(0.45, 0.0, dist) * uHover * 0.028;
    pos.y += wave;
    pos.z += bulge;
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
  uniform float uEdgeBlend;
  uniform vec4 uClipInset;
  varying vec2 vUv;

  vec2 coverUv(vec2 uv, float planeAspect, float texAspect) {
    vec2 s = vec2(1.0);
    if (planeAspect > texAspect) {
      s.y = texAspect / planeAspect;
    } else {
      s.x = planeAspect / texAspect;
    }
    return (uv - 0.5) * s + 0.5;
  }

  void main() {
    float cornerAlpha = 1.0;
    if (uRadiusPx > 0.5 || uClipInset.x > 0.0005 || uClipInset.y > 0.0005) {
      vec2 pPx = (vUv - 0.5) * uPlaneSize;
      vec2 insetH = vec2(uClipInset.w + uClipInset.y, uClipInset.x + uClipInset.z);
      vec2 centerShift = vec2(uClipInset.w - uClipInset.y, uClipInset.z - uClipInset.x) * 0.5 * uPlaneSize;
      vec2 activeSize = max(vec2(2.0), uPlaneSize * (1.0 - insetH));
      float maxR = min(uRadiusPx, min(activeSize.x, activeSize.y) * 0.5);
      vec2 halfSize = activeSize * 0.5 - vec2(maxR);
      vec2 d = abs(pPx - centerShift) - halfSize;
      float sdf = length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - maxR;
      cornerAlpha = 1.0 - smoothstep(-1.0, 1.0, sdf);
      if (cornerAlpha <= 0.001 || uOpacity <= 0.001) discard;
    }

    float planeAspect = uPlaneSize.x / max(1.0, uPlaneSize.y);
    vec2 uv = coverUv(vUv, planeAspect, max(0.01, uTexAspect));
    uv = (uv - 0.5) / max(0.01, uZoom) + 0.5 + uPan;

    if (uHover > 0.005) {
      float dist = distance(vUv, uHoverUv);
      float ripple = sin(dist * 24.0 - uTime * 4.5) * smoothstep(0.42, 0.0, dist) * uHover * 0.01;
      vec2 dir = normalize(vUv - uHoverUv + 0.0001);
      uv += dir * ripple;
    }

    float rgbShift = abs(uScrollVelocity) * 0.007 + uHover * 0.0022;
    vec3 rgb;
    if (rgbShift > 0.0005) {
      rgb.r = texture2D(uTexture, clamp(uv + vec2(rgbShift, 0.0), 0.001, 0.999)).r;
      rgb.g = texture2D(uTexture, clamp(uv, 0.001, 0.999)).g;
      rgb.b = texture2D(uTexture, clamp(uv - vec2(rgbShift, 0.0), 0.001, 0.999)).b;
    } else {
      rgb = texture2D(uTexture, clamp(uv, 0.001, 0.999)).rgb;
    }

    vec2 dv = vUv - vec2(0.5);
    float radFade = mix(1.0, clamp(1.0 - dot(dv, dv) * 1.45, 0.24, 1.0), uEdgeBlend);
    gl_FragColor = vec4(rgb, uOpacity * cornerAlpha * radFade);
  }
`;

const CAMERA_KEYFRAMES = [
  { p: 0.0, pos: new THREE.Vector3(0.0, 0.6, 6.2) },
  { p: 0.25, pos: new THREE.Vector3(-0.9, 1.1, 4.9) },
  { p: 0.5, pos: new THREE.Vector3(1.1, 0.3, 4.4) },
  { p: 0.75, pos: new THREE.Vector3(-0.5, 1.8, 5.5) },
  { p: 1.0, pos: new THREE.Vector3(0.0, 0.4, 6.8) },
];

function sampleCameraSpline(progress, outVec) {
  const clamped = gsap.utils.clamp(0, 1, progress);
  for (let i = 0; i < CAMERA_KEYFRAMES.length - 1; i++) {
    const a = CAMERA_KEYFRAMES[i];
    const b = CAMERA_KEYFRAMES[i + 1];
    if (clamped >= a.p && clamped <= b.p) {
      const t = (clamped - a.p) / Math.max(0.0001, b.p - a.p);
      outVec.lerpVectors(a.pos, b.pos, t * t * (3 - 2 * t));
      return;
    }
  }
  outVec.copy(CAMERA_KEYFRAMES[CAMERA_KEYFRAMES.length - 1].pos);
}

export function initSpatial3DWebGL({ canvas, lenis, getHorizontalState, getParallaxY, getDocProgress }) {
  if (!canvas) return null;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false, powerPreference: 'high-performance' });
  } catch {
    return null;
  }

  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  renderer.setPixelRatio(dpr);
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.autoClear = false;

  const bg3dScene = new THREE.Scene();
  const perspCam = new THREE.PerspectiveCamera(42, window.innerWidth / Math.max(1, window.innerHeight), 0.1, 80);
  perspCam.position.copy(CAMERA_KEYFRAMES[0].pos);
  const camTarget = CAMERA_KEYFRAMES[0].pos.clone();
  const splineTarget = new THREE.Vector3();

  const targetBase = new THREE.Color('#0A0908');
  const targetCrest = new THREE.Color('#382314');
  const targetRim = new THREE.Color('#C8A87E');
  const trailArray = Array.from({ length: TRAIL_LEN }, () => new THREE.Vector3(0.5, 0.5, 0));

  const landscapeUniforms = {
    uTime: { value: 0 },
    uScrollVelocity: { value: 0 },
    uTrail: { value: trailArray },
    uBaseColor: { value: new THREE.Color('#0A0908') },
    uCrestColor: { value: new THREE.Color('#382314') },
    uRimColor: { value: new THREE.Color('#C8A87E') },
    uFogDensity: { value: 0.062 },
  };
  const landscapeGeo = new THREE.PlaneGeometry(36, 26, 64, 64);
  const landscapeMat = new THREE.ShaderMaterial({
    vertexShader: LANDSCAPE_VERT,
    fragmentShader: LANDSCAPE_FRAG,
    uniforms: landscapeUniforms,
    depthWrite: false,
    depthTest: false,
  });
  const landscapeMesh = new THREE.Mesh(landscapeGeo, landscapeMat);
  landscapeMesh.renderOrder = -3;
  landscapeMesh.rotation.x = -Math.PI * 0.34;
  landscapeMesh.position.set(0, -1.4, -5.8);
  bg3dScene.add(landscapeMesh);

  const rayConfigs = [
    { x: -5.2, y: 2.2, z: -6.5, rotZ: -0.44, w: 4.2, h: 22, phase: 0.4, intensity: 0.085 },
    { x: -1.1, y: 2.6, z: -5.0, rotZ: -0.38, w: 3.8, h: 24, phase: 1.9, intensity: 0.095 },
    { x: 2.8, y: 2.0, z: -6.8, rotZ: -0.49, w: 4.6, h: 22, phase: 3.4, intensity: 0.08 },
    { x: 6.0, y: 2.4, z: -5.8, rotZ: -0.41, w: 4.0, h: 24, phase: 5.1, intensity: 0.085 },
  ];
  const rayGeo = new THREE.PlaneGeometry(1, 1, 1, 1);
  const rays = rayConfigs.map((cfg) => {
    const uniforms = {
      uTime: { value: 0 },
      uScrollVelocity: { value: 0 },
      uMouse: { value: new THREE.Vector2(0.5, 0.5) },
      uPhase: { value: cfg.phase },
      uRayColor: { value: new THREE.Color('#DCC8B0') },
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

  const PARTICLE_COUNT = 920;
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
    const isFg = i >= PARTICLE_COUNT * 0.92;
    pPos[i * 3] = (r1 - 0.5) * 22.0;
    pPos[i * 3 + 1] = (r2 - 0.5) * 12.5;
    pPos[i * 3 + 2] = isFg ? -0.6 + r3 * 2.8 : -12.0 + r3 * 11.2;
    pScales[i] = isFg ? 1.55 + (i % 5) * 0.35 : 0.45 + (i % 7) * 0.2;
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
    uTrail: { value: trailArray.slice(0, 4) },
    uDpr: { value: dpr },
    uParticleColor: { value: new THREE.Color('#DCC8B0') },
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

  // PASS 2: Orthographic Media Planes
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

  const sharedGeo = new THREE.PlaneGeometry(1, 1, 28, 28);
  const texLoader = new THREE.TextureLoader();
  const planes = [];
  const cleanups = [];
  const runwayMap = new Map();
  document.querySelectorAll('.chapter-runway').forEach((rw) => runwayMap.set(rw, { docTop: 0, height: 0 }));

  document.querySelectorAll('[data-webgl-img]').forEach((el) => {
    const src = el.getAttribute('src');
    if (!src) return;
    const kind = el.dataset.webglImg || 'default';
    const isHero = kind === 'hero';
    const isStory = kind === 'story';
    const isHorizontal = kind === 'gallery';
    const isParallax = kind === 'parallax';
    const parallaxIdx = isParallax ? Number(el.dataset.parallaxIdx || 0) : -1;

    const frameEl =
      el.closest('.hero-curtain-shell, .story-bg-frame, .h-card-media-box, .parallax-media-wrap') || el.parentElement;
    const runwayEl = el.closest('.chapter-runway');

    const uniforms = {
      uTexture: { value: new THREE.Texture() },
      uScrollVelocity: { value: 0 },
      uHover: { value: 0 },
      uHoverUv: { value: new THREE.Vector2(0.5, 0.5) },
      uTime: { value: 0 },
      uOpacity: { value: 0 },
      uZoom: { value: isHero ? 1.24 : isStory ? 1.06 : isHorizontal ? 1.18 : 1.14 },
      uPan: { value: new THREE.Vector2(0, 0) },
      uPlaneSize: { value: new THREE.Vector2(1, 1) },
      uTexAspect: { value: 1.0 },
      uRadiusPx: { value: isHorizontal || isParallax ? 14 : 0 },
      uEdgeBlend: { value: isHero || isStory ? 1.0 : 0.0 },
      uClipInset: { value: new THREE.Vector4(0, 0, 0, 0) },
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
    mesh.renderOrder = isHero ? 2 : isStory ? 3 : isHorizontal ? 4 : 5;
    mediaScene.add(mesh);

    const rec = {
      el,
      frameEl,
      runwayEl,
      isHero,
      isStory,
      isHorizontal,
      isParallax,
      parallaxIdx,
      mesh,
      mat,
      uniforms,
      inViewport: true,
      ready: false,
      baseLeft: 0,
      docTop: 0,
      stageLeft: 0,
      stageTop: 0,
      maxTravel: 0,
      width: 0,
      height: 0,
      chapterAlpha: isHero ? 1 : 0,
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

    const hoverTarget = el.closest('[data-webgl-hover]') || frameEl;
    if (hoverTarget) {
      let cachedBox = null;
      const onEnter = () => {
        cachedBox = hoverTarget.getBoundingClientRect();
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
      hoverTarget.addEventListener('mouseenter', onEnter);
      hoverTarget.addEventListener('pointermove', onMove, { passive: true });
      hoverTarget.addEventListener('mouseleave', onLeave);
      cleanups.push(() => {
        hoverTarget.removeEventListener('mouseenter', onEnter);
        hoverTarget.removeEventListener('pointermove', onMove);
        hoverTarget.removeEventListener('mouseleave', onLeave);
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
    const sy = window.scrollY;
    const sx = window.scrollX;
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
        const stageEl = p.frameEl.closest('.sticky-stage');
        const off = offsetWithin(p.frameEl, stageEl);
        p.stageLeft = off.left;
        p.stageTop = off.top;
        p.docTop = rm ? rm.docTop : 0;
        p.maxTravel = rm ? Math.max(0, rm.height - vh) : 0;
      } else {
        const r = p.frameEl.getBoundingClientRect();
        const extraY = p.isParallax && getParallaxY ? getParallaxY(p.parallaxIdx) : 0;
        p.baseLeft = r.left + sx;
        p.docTop = r.top + sy - extraY;
      }
    });
  };

  measurePlanes();
  renderer.compile(bg3dScene, perspCam);
  renderer.compile(mediaScene, orthoCam);

  let resizeTimer = null;
  const onResize = () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const nextDpr = Math.min(window.devicePixelRatio || 1, 1.5);
      renderer.setPixelRatio(nextDpr);
      renderer.setSize(w, h, false);
      bokehUniforms.uDpr.value = nextDpr;
      perspCam.aspect = w / Math.max(1, h);
      perspCam.updateProjectionMatrix();
      orthoCam.left = -w / 2;
      orthoCam.right = w / 2;
      orthoCam.top = h / 2;
      orthoCam.bottom = -h / 2;
      orthoCam.updateProjectionMatrix();
      measurePlanes();
      renderer.compile(bg3dScene, perspCam);
      renderer.compile(mediaScene, orthoCam);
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

  const mouse = { tx: 0.5, ty: 0.5, cx: 0.5, cy: 0.5, wakeBoost: 0 };
  const onPM = (e) => {
    const nx = e.clientX / Math.max(1, window.innerWidth);
    const ny = 1 - e.clientY / Math.max(1, window.innerHeight);
    const sp = Math.hypot(nx - mouse.tx, ny - mouse.ty);
    mouse.tx = nx;
    mouse.ty = ny;
    mouse.wakeBoost = Math.min(1.0, mouse.wakeBoost + gsap.utils.clamp(0.18, 0.7, sp * 14.0));
  };
  window.addEventListener('pointermove', onPM, { passive: true });
  cleanups.push(() => window.removeEventListener('pointermove', onPM));

  let tabHidden = document.hidden;
  const onVis = () => (tabHidden = document.hidden);
  document.addEventListener('visibilitychange', onVis);
  cleanups.push(() => document.removeEventListener('visibilitychange', onVis));

  let smoothVel = 0;
  let lastNativeY = window.scrollY;
  let active = true;
  const t0 = performance.now();

  const tick = () => {
    if (!active || tabHidden) return;
    const elapsed = (performance.now() - t0) * 0.001;
    const sy = lenis ? lenis.scroll : window.scrollY;
    const nativeDelta = sy - lastNativeY;
    lastNativeY = sy;

    const rawVel = gsap.utils.clamp(
      -1,
      1,
      (lenis && Math.abs(lenis.velocity) > 0.01 ? lenis.velocity : nativeDelta) / 14
    );
    smoothVel += (rawVel - smoothVel) * 0.1;
    mouse.cx += (mouse.tx - mouse.cx) * 0.12;
    mouse.cy += (mouse.ty - mouse.cy) * 0.12;
    mouse.wakeBoost *= 0.91;

    for (let i = TRAIL_LEN - 1; i > 0; i--) {
      trailArray[i].copy(trailArray[i - 1]);
      trailArray[i].z *= 0.92;
    }
    trailArray[0].set(mouse.cx, mouse.cy, mouse.wakeBoost);

    landscapeUniforms.uBaseColor.value.lerp(targetBase, 0.06);
    landscapeUniforms.uCrestColor.value.lerp(targetCrest, 0.06);
    landscapeUniforms.uRimColor.value.lerp(targetRim, 0.06);
    landscapeUniforms.uTime.value = elapsed;
    landscapeUniforms.uScrollVelocity.value = smoothVel;

    rays.forEach((r) => {
      r.uniforms.uTime.value = elapsed;
      r.uniforms.uScrollVelocity.value = smoothVel;
      r.uniforms.uMouse.value.set(mouse.cx, mouse.cy);
      r.uniforms.uRayColor.value.lerp(targetRim, 0.06);
    });

    bokehUniforms.uTime.value = elapsed;
    bokehUniforms.uScrollVelocity.value = smoothVel;
    bokehUniforms.uParticleColor.value.lerp(targetRim, 0.06);

    const docProg = getDocProgress ? getDocProgress() : 0;
    sampleCameraSpline(docProg, splineTarget);
    camTarget.x = splineTarget.x + (mouse.cx - 0.5) * 0.7;
    camTarget.y = splineTarget.y + (mouse.cy - 0.5) * 0.44;
    camTarget.z = splineTarget.z;
    perspCam.position.lerp(camTarget, 0.06);
    perspCam.lookAt((mouse.cx - 0.5) * 0.45, -0.25 + (mouse.cy - 0.5) * 0.2, -4.5);

    const w = window.innerWidth;
    const h = window.innerHeight;
    const hState = getHorizontalState ? getHorizontalState() : null;

    for (let i = 0; i < planes.length; i++) {
      const p = planes[i];
      if (!p.ready || !p.inViewport || p.width === 0 || p.height === 0) {
        p.mesh.visible = false;
        continue;
      }

      let vpLeft = p.baseLeft;
      let vpTop = 0;
      if (p.runwayEl) {
        const rel = sy - p.docTop;
        const stickyShift = rel < 0 ? -rel : rel > p.maxTravel ? p.maxTravel - rel : 0;
        vpLeft = p.stageLeft + (p.isHorizontal && hState ? hState.currentX || 0 : 0);
        vpTop = p.stageTop + stickyShift;
      } else {
        const extraY = p.isParallax && getParallaxY ? getParallaxY(p.parallaxIdx) : 0;
        vpTop = p.docTop - sy + extraY;
      }

      const stageOpacity = p.runwayEl ? p.chapterAlpha : 1.0;
      if (
        stageOpacity <= 0.005 ||
        vpLeft + p.width < -140 ||
        vpLeft > w + 140 ||
        vpTop + p.height < -140 ||
        vpTop > h + 140
      ) {
        p.mesh.visible = false;
        continue;
      }

      p.mesh.visible = true;
      p.mesh.scale.set(p.width, p.height, 1);
      p.mesh.position.x = vpLeft + p.width / 2 - w / 2;
      p.mesh.position.y = -(vpTop + p.height / 2 - h / 2);

      p.uniforms.uOpacity.value = stageOpacity;
      p.uniforms.uTime.value = elapsed;
      p.uniforms.uScrollVelocity.value = smoothVel;
      p.uniforms.uHover.value += (p.targetHover - p.uniforms.uHover.value) * 0.12;
    }

    renderer.clearColor();
    renderer.render(bg3dScene, perspCam);
    renderer.render(mediaScene, orthoCam);
  };

  gsap.ticker.add(tick);

  return {
    measure: measurePlanes,
    setHeroUniforms: ({ zoom, clipInset, radiusPx }) => {
      const hp = planes.find((p) => p.isHero);
      if (!hp) return;
      if (typeof zoom === 'number') hp.uniforms.uZoom.value = zoom;
      if (clipInset) hp.uniforms.uClipInset.value.set(clipInset[0], clipInset[1], clipInset[2], clipInset[3]);
      if (typeof radiusPx === 'number') hp.uniforms.uRadiusPx.value = radiusPx;
    },
    setStoryUniforms: ({ zoom, panY }) => {
      const sp = planes.find((p) => p.isStory);
      if (!sp) return;
      if (typeof zoom === 'number') sp.uniforms.uZoom.value = zoom;
      if (typeof panY === 'number') sp.uniforms.uPan.value.y = panY;
    },
    setHorizontalCardPan: (idx, panX) => {
      const hp = planes.filter((p) => p.isHorizontal);
      if (hp[idx]) hp[idx].uniforms.uPan.value.x = panX;
    },
    setParallaxPan: (idx, panY) => {
      const pp = planes.find((p) => p.isParallax && p.parallaxIdx === idx);
      if (pp) pp.uniforms.uPan.value.y = panY;
    },
    setRunwayAlpha: (runwayEl, alpha) => {
      planes.forEach((p) => {
        if (p.runwayEl === runwayEl) p.chapterAlpha = alpha;
      });
    },
    setThemeColors: (hexBase, hexCrest, hexRim = '#C8A87E') => {
      targetBase.set(hexBase);
      targetCrest.set(hexCrest);
      if (hexRim) targetRim.set(hexRim);
    },
    getStats: () => ({
      tier: 3,
      hasContext: Boolean(renderer.getContext()),
      dpr: renderer.getPixelRatio(),
      landscapeReady: Boolean(landscapeMesh && landscapeGeo.attributes.position.count >= 65 * 65),
      godRayCount: rays.length,
      trailActive: trailArray.length === TRAIL_LEN,
      wakeEnergy: Number(trailArray.reduce((sum, v) => sum + v.z, 0).toFixed(4)),
      particleCount: PARTICLE_COUNT,
      camPos: [
        Number(perspCam.position.x.toFixed(3)),
        Number(perspCam.position.y.toFixed(3)),
        Number(perspCam.position.z.toFixed(3)),
      ],
      planeCount: planes.length,
      visiblePlanes: planes.filter((p) => p.mesh.visible).length,
      activeColors: [
        `#${landscapeUniforms.uBaseColor.value.getHexString()}`,
        `#${landscapeUniforms.uCrestColor.value.getHexString()}`,
        `#${landscapeUniforms.uRimColor.value.getHexString()}`,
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
      sharedGeo.dispose();
      landscapeGeo.dispose();
      landscapeMat.dispose();
      bokehGeo.dispose();
      bokehMat.dispose();
      renderer.dispose();
    },
  };
}
