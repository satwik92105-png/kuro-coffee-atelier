import * as THREE from 'three';
import gsap from 'gsap';
import { createViewportGuard } from '../../../shared/motion-core.js';

// Level 2 — Clean 2D Silk & Paper Ink-Ripple Media Distortion (Zero 3D scene clutter)
const PLANE_VERT = /* glsl */ `
  uniform float uScrollVelocity;
  uniform float uHover;
  uniform vec2 uHoverUv;
  varying vec2 vUv;

  void main() {
    vUv = uv;
    vec3 pos = position;
    float wave = sin(uv.x * 3.14159265) * uScrollVelocity * 0.055;
    float dist = distance(uv, uHoverUv);
    float bulge = smoothstep(0.45, 0.0, dist) * uHover * 0.024;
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

    float rgbShift = abs(uScrollVelocity) * 0.0055 + uHover * 0.0018;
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

export function initMediaWebGL({ canvas, lenis, getHorizontalState }) {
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

  const sharedGeo = new THREE.PlaneGeometry(1, 1, 24, 24);
  const texLoader = new THREE.TextureLoader();
  const planes = [];
  const cleanups = [];

  document.querySelectorAll('[data-l2-webgl-img]').forEach((el) => {
    const src = el.getAttribute('src');
    if (!src) return;
    const kind = el.dataset.l2WebglImg || 'default';
    const isAperture = kind === 'aperture';
    const isHorizontal = kind === 'gallery';
    const frameEl = el.closest('.l2-inline-aperture, .l2-plate-box') || el.parentElement;
    const runwayEl = el.closest('.l2-horiz-runway');

    const uniforms = {
      uTexture: { value: new THREE.Texture() },
      uScrollVelocity: { value: 0 },
      uHover: { value: 0 },
      uHoverUv: { value: new THREE.Vector2(0.5, 0.5) },
      uTime: { value: 0 },
      uOpacity: { value: 0 },
      uZoom: { value: isAperture ? 1.22 : 1.08 },
      uPan: { value: new THREE.Vector2(0, 0) },
      uPlaneSize: { value: new THREE.Vector2(1, 1) },
      uTexAspect: { value: 1.0 },
      uRadiusPx: { value: isAperture ? 14 : 12 },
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
    scene.add(mesh);

    const rec = {
      el,
      frameEl,
      runwayEl,
      isAperture,
      isHorizontal,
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
    planes.forEach((p) => {
      p.width = p.frameEl.offsetWidth;
      p.height = p.frameEl.offsetHeight;
      p.uniforms.uPlaneSize.value.set(Math.max(1, p.width), Math.max(1, p.height));
      if (p.runwayEl) {
        const stickyEl = p.frameEl.closest('.l2-horiz-sticky');
        const off = offsetWithin(p.frameEl, stickyEl);
        p.stageLeft = off.left;
        p.stageTop = off.top;
        p.docTop = p.runwayEl.offsetTop;
        p.maxTravel = Math.max(0, p.runwayEl.offsetHeight - vh);
      } else {
        const r = p.frameEl.getBoundingClientRect();
        p.baseLeft = r.left + sx;
        p.docTop = r.top + sy;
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

  let smoothVel = 0;
  let lastY = window.scrollY;
  let active = true;
  let tabHidden = document.hidden;
  const onVis = () => (tabHidden = document.hidden);
  document.addEventListener('visibilitychange', onVis);
  cleanups.push(() => document.removeEventListener('visibilitychange', onVis));
  const t0 = performance.now();

  const tick = () => {
    if (!active || tabHidden) return;
    const elapsed = (performance.now() - t0) * 0.001;
    const sy = lenis ? lenis.scroll : window.scrollY;
    const deltaY = sy - lastY;
    lastY = sy;

    const rawVel = gsap.utils.clamp(-1, 1, (lenis && Math.abs(lenis.velocity) > 0.01 ? lenis.velocity : deltaY) / 14);
    smoothVel += (rawVel - smoothVel) * 0.1;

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
        vpLeft = p.stageLeft + (hState ? hState.currentX || 0 : 0);
        vpTop = p.stageTop + stickyShift;
      } else {
        vpTop = p.docTop - sy;
      }

      if (vpLeft + p.width < -140 || vpLeft > w + 140 || vpTop + p.height < -140 || vpTop > h + 140) {
        p.mesh.visible = false;
        continue;
      }

      p.mesh.visible = true;
      p.mesh.scale.set(p.width, p.height, 1);
      p.mesh.position.x = vpLeft + p.width / 2 - w / 2;
      p.mesh.position.y = -(vpTop + p.height / 2 - h / 2);

      p.uniforms.uTime.value = elapsed;
      p.uniforms.uScrollVelocity.value = smoothVel;
      p.uniforms.uHover.value += (p.targetHover - p.uniforms.uHover.value) * 0.12;
    }

    renderer.render(scene, camera);
  };

  gsap.ticker.add(tick);

  return {
    measure: measurePlanes,
    setApertureUniforms: ({ zoom, clipInset }) => {
      const ap = planes.find((p) => p.isAperture);
      if (!ap) return;
      if (typeof zoom === 'number') ap.uniforms.uZoom.value = zoom;
      if (clipInset) ap.uniforms.uClipInset.value.set(clipInset[0], clipInset[1], clipInset[2], clipInset[3]);
    },
    setHorizontalCardPan: (idx, panX) => {
      const hp = planes.filter((p) => p.isHorizontal);
      if (hp[idx]) hp[idx].uniforms.uPan.value.x = panX;
    },
    getStats: () => ({
      tier: 2,
      style: 'travertine-2d-silk-planes',
      hasContext: Boolean(renderer.getContext()),
      dpr: renderer.getPixelRatio(),
      planeCount: planes.length,
      visiblePlanes: planes.filter((p) => p.mesh.visible).length,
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
      renderer.dispose();
    },
  };
}
