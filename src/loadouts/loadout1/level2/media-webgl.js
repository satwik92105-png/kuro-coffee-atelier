import * as THREE from 'three';
import gsap from 'gsap';
import { createViewportGuard } from '../../../shared/motion-core.js';

// Subtle Flat Liquid-Gradient Canvas (2D Shader ONLY — reserves 3D spatial space for Level 3)
const BACKDROP_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.999, 1.0);
  }
`;

const BACKDROP_FRAG = /* glsl */ `
  precision highp float;
  uniform float uTime;
  uniform vec2 uMouse;
  uniform float uScrollVelocity;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  varying vec2 vUv;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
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
    vec2 uv = vUv;
    float d = distance(uv, uMouse);
    float glow = smoothstep(0.55, 0.0, d) * 0.12;
    float wave = noise(uv * 2.6 + vec2(uTime * 0.05, -uTime * 0.03 + abs(uScrollVelocity) * 0.06));
    vec3 col = mix(uColorA, uColorB, smoothstep(0.2, 0.9, wave * 0.65 + glow));
    float grain = (hash(uv * 700.0 + uTime * 3.1) - 0.5) * 0.024;
    gl_FragColor = vec4(col + grain, 1.0);
  }
`;

// DOM-Synced 28x28 Silk Cloth Distortion Shaders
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

    gl_FragColor = vec4(rgb, uOpacity * cornerAlpha);
  }
`;

export function initMediaWebGL({ canvas, lenis, getHorizontalState, getParallaxY }) {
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

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(
    -window.innerWidth / 2,
    window.innerWidth / 2,
    window.innerHeight / 2,
    -window.innerHeight / 2,
    -200,
    200
  );
  camera.position.z = 50;

  const targetA = new THREE.Color('#0A0908');
  const targetB = new THREE.Color('#221811');
  const bgUniforms = {
    uTime: { value: 0 },
    uMouse: { value: new THREE.Vector2(0.5, 0.5) },
    uScrollVelocity: { value: 0 },
    uColorA: { value: new THREE.Color('#0A0908') },
    uColorB: { value: new THREE.Color('#221811') },
  };
  const bgGeo = new THREE.PlaneGeometry(2, 2);
  const bgMat = new THREE.ShaderMaterial({
    vertexShader: BACKDROP_VERT,
    fragmentShader: BACKDROP_FRAG,
    uniforms: bgUniforms,
    depthWrite: false,
    depthTest: false,
  });
  const bgMesh = new THREE.Mesh(bgGeo, bgMat);
  bgMesh.frustumCulled = false;
  bgMesh.renderOrder = -10;
  scene.add(bgMesh);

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
    scene.add(mesh);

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
  renderer.compile(scene, camera);

  let resizeTimer = null;
  const onResize = () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      renderer.setSize(w, h, false);
      camera.left = -w / 2;
      camera.right = w / 2;
      camera.top = h / 2;
      camera.bottom = -h / 2;
      camera.updateProjectionMatrix();
      measurePlanes();
      renderer.compile(scene, camera);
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

  const mouse = { tx: 0.5, ty: 0.5, cx: 0.5, cy: 0.5 };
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
    mouse.cx += (mouse.tx - mouse.cx) * 0.08;
    mouse.cy += (mouse.ty - mouse.cy) * 0.08;

    bgUniforms.uTime.value = elapsed;
    bgUniforms.uMouse.value.set(mouse.cx, mouse.cy);
    bgUniforms.uScrollVelocity.value = smoothVel;
    bgUniforms.uColorA.value.lerp(targetA, 0.06);
    bgUniforms.uColorB.value.lerp(targetB, 0.06);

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

    renderer.render(scene, camera);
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
    setThemeColors: (hexA, hexB) => {
      targetA.set(hexA);
      targetB.set(hexB);
    },
    getStats: () => ({
      tier: 2,
      hasContext: Boolean(renderer.getContext()),
      dpr: renderer.getPixelRatio(),
      planeCount: planes.length,
      visiblePlanes: planes.filter((p) => p.mesh.visible).length,
      activeColors: [`#${bgUniforms.uColorA.value.getHexString()}`, `#${bgUniforms.uColorB.value.getHexString()}`],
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
      sharedGeo.dispose();
      bgGeo.dispose();
      bgMat.dispose();
      renderer.dispose();
    },
  };
}
