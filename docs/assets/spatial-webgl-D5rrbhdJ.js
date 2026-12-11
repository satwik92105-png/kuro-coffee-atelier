import{C as e,S as t,T as n,_ as r,d as i,f as a,g as o,h as s,i as c,l,n as u,o as d,p as f,r as ee,s as p,t as m,u as te,v as h,w as ne,x as g}from"./three-vendor-C7F5VFI6.js";import{i as _}from"./motion-vendor-CsJyFloR.js";import{t as re}from"./motion-core-CP8w3fAH.js";var v=`
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`,ie=`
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

    // 5-tap mild advection + diffusion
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
    density = clamp(density + splat * 0.58 + abs(uScrollVelocity) * 0.012 * n1, 0.0, 1.0);
    flow = clamp(flow + normalize(uPointerDelta + 0.0001) * splat * 0.48, -0.5, 0.5);

    if (uShockwave > 0.005) {
      float ring = exp(-pow(abs(d - (1.0 - uShockwave) * 0.72) * 18.0, 2.0)) * uShockwave;
      density = clamp(density + ring * 0.65, 0.0, 1.0);
    }

    gl_FragColor = vec4(density, flow.x + 0.5, flow.y + 0.5, clamp(splat + uShockwave * 0.5, 0.0, 1.0));
  }
`,ae=`
  uniform float uTime;
  uniform float uScrollVelocity;
  uniform sampler2D uFluidTex;
  varying vec3 vNormalView;
  varying vec3 vViewPos;
  varying float vElevation;
  varying float vFluid;
  varying vec2 vSurfUv;

  void main() {
    vec3 pos = position;
    float surge = 1.0 + clamp(abs(uScrollVelocity) * 0.4, 0.0, 1.15);
    float px = pos.x * 0.4 + uTime * 0.24 * surge;
    float py = pos.y * 0.34 - uTime * 0.19;
    float pz = (pos.x * 0.55 - pos.y * 0.45) * 0.28 + uTime * 0.14;

    float sPx = sin(px);
    float cPx = cos(px);
    float sPy = sin(py);
    float cPy = cos(py);
    float sPz = sin(pz);
    float cPz = cos(pz);

    vec2 fluidUv = clamp(pos.xy * vec2(0.032, 0.044) + 0.5, 0.01, 0.99);
    float fluid = texture2D(uFluidTex, fluidUv).r;

    float h = (sPx * cPy + sPz * 0.42) * 0.92 + fluid * 0.72;
    float dhdx = (cPx * 0.4 * cPy + cPz * 0.154 * 0.42) * 0.92;
    float dhdy = (-sPx * sPy * 0.34 - cPz * 0.126 * 0.42) * 0.92;
    pos.z += h;

    vec3 objNormal = normalize(vec3(-dhdx, -dhdy, 1.0));
    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    vNormalView = normalize(normalMatrix * objNormal);
    vViewPos = -mvPos.xyz;
    vElevation = h;
    vFluid = fluid;
    vSurfUv = pos.xy;
    gl_Position = projectionMatrix * mvPos;
  }
`,oe=`
  precision highp float;
  uniform vec3 uBaseColor;
  uniform vec3 uCrestColor;
  uniform vec3 uRimColor;
  uniform float uFogDensity;
  uniform float uTime;
  varying vec3 vNormalView;
  varying vec3 vViewPos;
  varying float vElevation;
  varying float vFluid;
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

    float f1 = clamp(1.0 - max(dot(N, V), 0.0), 0.0, 1.0);
    float fresnel = f1 * f1 * f1;
    float ridge = clamp(vElevation * 0.52 + 0.45, 0.0, 1.0);

    float veinWave = abs(fract(vElevation * 2.5 + vSurfUv.x * 0.055 - uTime * 0.06) - 0.5);
    float caustic = smoothstep(0.065, 0.0, veinWave) * (0.28 + ridge * 0.48);

    vec3 col = mix(uBaseColor, uCrestColor, ridge * 0.85);
    col += uRimColor * fresnel * (0.68 + ridge * 0.55);
    col += uRimColor * caustic * 0.52;
    col += mix(uRimColor, vec3(0.98, 0.95, 0.90), 0.55) * spec1 * 0.52;
    col += mix(uRimColor, vec3(1.0, 0.94, 0.84), 0.45) * vFluid * 0.48;

    float depthSq = dot(vViewPos, vViewPos);
    float fogFactor = clamp(depthSq * uFogDensity * uFogDensity * 0.5, 0.0, 0.92);
    col = mix(col, uBaseColor, fogFactor);
    gl_FragColor = vec4(col, 1.0);
  }
`,se=`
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
`,ce=`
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
`,le=`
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
    float t = uTime * 0.26 + aPhase;
    pos.x += sin(t + pos.y * 0.38) * 0.46;
    pos.y += cos(t * 0.82 + pos.x * 0.34) * 0.36;
    pos.z += uScrollVelocity * aDepthLayer * 1.15;

    vec2 d = pos.xy - uPointerWorld;
    float inf = exp(-dot(d, d) * 0.24);
    vec2 tangent = vec2(-d.y, d.x);
    pos.xy += normalize(d + tangent * 0.75 + vec2(0.0001)) * inf * 0.78;

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    float distToCam = max(0.85, -mvPos.z);
    float isFg = step(0.88, aDepthLayer);
    float sizeMul = mix(96.0, 145.0, isFg);
    gl_PointSize = clamp(aScale * uDpr * (sizeMul / distToCam), 2.5, mix(15.0, 24.0, isFg));
    float baseA = mix(0.45 + 0.32 * sin(t * 1.4), 0.18 + 0.08 * sin(t), isFg);
    vAlpha = clamp((19.0 - distToCam) * 0.062, 0.0, 1.0) * (baseA + inf * 0.32);
    vStretch = clamp(abs(uScrollVelocity) * 1.85, 0.0, 0.7);
    gl_Position = projectionMatrix * mvPos;
  }
`,ue=`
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
`,de=`
  uniform float uScrollVelocity;
  uniform float uHover;
  uniform vec2 uHoverUv;
  varying vec2 vUv;

  void main() {
    vUv = uv;
    vec3 pos = position;
    float wave = sin(uv.x * 3.14159265) * uScrollVelocity * 0.072;
    float dist = distance(uv, uHoverUv);
    float bulge = smoothstep(0.45, 0.0, dist) * uHover * 0.032;
    pos.y += wave;
    pos.z += bulge;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`,fe=`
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
      float ripple = sin(dist * 24.0 - uTime * 4.5) * smoothstep(0.42, 0.0, dist) * uHover * 0.012;
      vec2 dir = normalize(vUv - uHoverUv + 0.0001);
      uv += dir * ripple;
    }

    float rgbShift = abs(uScrollVelocity) * 0.008 + uHover * 0.0026;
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
`,pe=`
  precision highp float;
  uniform sampler2D uSceneTex;
  uniform sampler2D uFluidTex;
  uniform vec2 uTexel;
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
    float ca = (abs(uScrollVelocity) * 0.0042 + uShockwave * 0.012) * edgeDist;
    vec2 dir = normalize(center + 0.0001) * ca;

    float r = texture2D(uSceneTex, clamp(vUv + dir, 0.001, 0.999)).r;
    float g = texture2D(uSceneTex, vUv).g;
    float b = texture2D(uSceneTex, clamp(vUv - dir, 0.001, 0.999)).b;
    vec3 col = vec3(r, g, b);

    // 4-tap Diagonal Cinema Halation Bloom
    vec2 o = uTexel * 4.5;
    vec3 bloomTap = (
      texture2D(uSceneTex, clamp(vUv + vec2(o.x, o.y), 0.001, 0.999)).rgb +
      texture2D(uSceneTex, clamp(vUv + vec2(-o.x, o.y), 0.001, 0.999)).rgb +
      texture2D(uSceneTex, clamp(vUv + vec2(o.x, -o.y), 0.001, 0.999)).rgb +
      texture2D(uSceneTex, clamp(vUv + vec2(-o.x, -o.y), 0.001, 0.999)).rgb
    ) * 0.25;
    float luma = dot(bloomTap, vec3(0.299, 0.587, 0.114));
    float bloomMask = smoothstep(0.32, 0.95, luma);
    col += mix(bloomTap, uRimColor, 0.35) * bloomMask * 0.32;

    // Live Fluid Smoke / Pointer Wake Glow Composite
    vec4 fl = texture2D(uFluidTex, vUv);
    col += uRimColor * fl.r * 0.16;

    // Subtle analog film grain + warm optical vignette
    float n = (grain(vUv * 800.0) - 0.5) * 0.032;
    col += n;
    col *= smoothstep(1.22, 0.35, edgeDist * 1.15);

    gl_FragColor = vec4(col, 1.0);
  }
`,y=[{p:0,pos:new e(0,.65,6.1)},{p:.25,pos:new e(-.95,1.15,4.85)},{p:.5,pos:new e(1.15,.32,4.35)},{p:.75,pos:new e(-.52,1.75,5.45)},{p:1,pos:new e(0,.42,6.75)}];function me(e,t){let n=_.utils.clamp(0,1,e);for(let e=0;e<y.length-1;e++){let r=y[e],i=y[e+1];if(n>=r.p&&n<=i.p){let e=(n-r.p)/Math.max(1e-4,i.p-r.p);t.lerpVectors(r.pos,i.pos,e*e*(3-2*e));return}}t.copy(y[y.length-1].pos)}function b({canvas:b,lenis:x,getHorizontalState:he,getParallaxY:S,getDocProgress:ge}){if(!b)return null;let C;try{C=new m({canvas:b,alpha:!1,antialias:!1,powerPreference:`high-performance`})}catch{return null}let w=Math.min(window.devicePixelRatio||1,1.5);C.setPixelRatio(w),C.setSize(window.innerWidth,window.innerHeight,!1),C.autoClear=!1;let _e={minFilter:d,magFilter:d,format:f,type:g,depthBuffer:!1,stencilBuffer:!1},T=new n(384,216,_e),E=new n(384,216,_e),D=new n(Math.max(1,Math.round(window.innerWidth*w)),Math.max(1,Math.round(window.innerHeight*w)),_e),O=new l(-1,1,1,-1,0,1),ve=new i(2,2),k={uPrev:{value:T.texture},uTexel:{value:new t(1/384,1/216)},uPointer:{value:new t(.5,.5)},uPointerDelta:{value:new t(0,0)},uTime:{value:0},uScrollVelocity:{value:0},uShockwave:{value:0}},ye=new s,be=new o({vertexShader:v,fragmentShader:ie,uniforms:k,depthWrite:!1,depthTest:!1});ye.add(new p(ve,be));let A=new s,j=new te(42,window.innerWidth/Math.max(1,window.innerHeight),.1,80);j.position.copy(y[0].pos);let M=y[0].pos.clone(),N=new e,P=`#0A0908`,F=`#382314`,I=`#C8A87E`,L=null,xe=new c(P),Se=new c(F),R=new c(I),z={uTime:{value:0},uScrollVelocity:{value:0},uFluidTex:{value:E.texture},uBaseColor:{value:new c(P)},uCrestColor:{value:new c(F)},uRimColor:{value:new c(I)},uFogDensity:{value:.058}},B=new i(36,26,64,64),Ce=new o({vertexShader:ae,fragmentShader:oe,uniforms:z,depthWrite:!1,depthTest:!1}),V=new p(B,Ce);V.renderOrder=-3,V.rotation.x=-Math.PI*.34,V.position.set(0,-1.4,-5.8),A.add(V);let we=[{x:-5.2,y:2.2,z:-6.5,rotZ:-.44,w:4.2,h:22,phase:.4,intensity:.095},{x:-1.1,y:2.6,z:-5,rotZ:-.38,w:3.8,h:24,phase:1.9,intensity:.105},{x:2.8,y:2,z:-6.8,rotZ:-.49,w:4.6,h:22,phase:3.4,intensity:.088},{x:6,y:2.4,z:-5.8,rotZ:-.41,w:4,h:24,phase:5.1,intensity:.095}],Te=new i(1,1,1,1),Ee=we.map(e=>{let n={uTime:{value:0},uScrollVelocity:{value:0},uMouse:{value:new t(.5,.5)},uPhase:{value:e.phase},uRayColor:{value:new c(`#DCC8B0`)},uIntensity:{value:e.intensity}},r=new o({vertexShader:se,fragmentShader:ce,uniforms:n,transparent:!0,depthWrite:!1,depthTest:!1,blending:2}),i=new p(Te,r);return i.scale.set(e.w,e.h,1),i.position.set(e.x,e.y,e.z),i.rotation.z=e.rotZ,i.renderOrder=-2,A.add(i),{mesh:i,mat:r,uniforms:n}}),H=1e3,U=new Float32Array(H*3),De=new Float32Array(H),Oe=new Float32Array(H),ke=new Float32Array(H);for(let e=0;e<H;e++){let t=Math.sin(e*12.9898)*43758.5453,n=Math.sin(e*78.233)*28411.1234,r=Math.sin(e*39.425)*19341.7654,i=t-Math.floor(t),a=n-Math.floor(n),o=r-Math.floor(r),s=e>=H*.9;U[e*3]=(i-.5)*22,U[e*3+1]=(a-.5)*12.5,U[e*3+2]=s?-.6+o*2.8:-12+o*11.2,De[e]=s?1.55+e%5*.35:.45+e%7*.2,Oe[e]=i*Math.PI*2,ke[e]=s?.9+o*.2:.25+o*.6}let W=new ee;W.setAttribute(`position`,new u(U,3)),W.setAttribute(`aScale`,new u(De,1)),W.setAttribute(`aPhase`,new u(Oe,1)),W.setAttribute(`aDepthLayer`,new u(ke,1));let G={uTime:{value:0},uScrollVelocity:{value:0},uPointerWorld:{value:new t(0,0)},uDpr:{value:w},uParticleColor:{value:new c(`#DCC8B0`)}},Ae=new o({vertexShader:le,fragmentShader:ue,uniforms:G,transparent:!0,depthWrite:!1,depthTest:!1,blending:2}),je=new a(W,Ae);je.renderOrder=-1,A.add(je);let Me=new s,K=new l(-window.innerWidth/2,window.innerWidth/2,window.innerHeight/2,-window.innerHeight/2,-200,200);K.position.z=50;let Ne=new i(1,1,28,28),Pe=new h,q=[],J=[],Fe=new Map;document.querySelectorAll(`.chapter-runway`).forEach(e=>Fe.set(e,{docTop:0,height:0})),document.querySelectorAll(`[data-webgl-img]`).forEach(e=>{let n=e.getAttribute(`src`);if(!n)return;let i=e.dataset.webglImg||`default`,a=i===`hero`,s=i===`story`,c=i===`gallery`,l=i===`parallax`,u=l?Number(e.dataset.parallaxIdx||0):-1,f=e.closest(`.hero-curtain-shell, .story-bg-frame, .h-card-media-box, .parallax-media-wrap`)||e.parentElement,ee=e.closest(`.chapter-runway`),m={uTexture:{value:new r},uScrollVelocity:{value:0},uHover:{value:0},uHoverUv:{value:new t(.5,.5)},uTime:{value:0},uOpacity:{value:0},uZoom:{value:a?1.24:s?1.06:c?1.18:1.14},uPan:{value:new t(0,0)},uPlaneSize:{value:new t(1,1)},uTexAspect:{value:1},uRadiusPx:{value:c||l?14:0},uEdgeBlend:{value:a||s?1:0},uClipInset:{value:new ne(0,0,0,0)}},te=new o({vertexShader:de,fragmentShader:fe,uniforms:m,transparent:!0,depthWrite:!1,depthTest:!1}),h=new p(Ne,te);h.renderOrder=a?2:s?3:c?4:5,Me.add(h);let g={el:e,frameEl:f,runwayEl:ee,isHero:a,isStory:s,isHorizontal:c,isParallax:l,parallaxIdx:u,mesh:h,mat:te,uniforms:m,inViewport:!0,ready:!1,baseLeft:0,docTop:0,stageLeft:0,stageTop:0,maxTravel:0,width:0,height:0,chapterAlpha:+!!a,targetHover:0};Pe.load(n,t=>{t.minFilter=d,t.magFilter=d,t.colorSpace=``,m.uTexture.value=t,t.image?.width&&t.image?.height&&(m.uTexAspect.value=t.image.width/t.image.height),C.initTexture(t),g.ready=!0,m.uOpacity.value=1,e.style.opacity=`0`});let v=e.closest(`[data-webgl-hover]`)||f;if(v){let e=null,t=()=>{e=v.getBoundingClientRect(),g.targetHover=1},n=t=>{e&&e.width&&e.height&&m.uHoverUv.value.set(_.utils.clamp(0,1,(t.clientX-e.left)/e.width),_.utils.clamp(0,1,1-(t.clientY-e.top)/e.height))},r=()=>{e=null,g.targetHover=0};v.addEventListener(`mouseenter`,t),v.addEventListener(`pointermove`,n,{passive:!0}),v.addEventListener(`mouseleave`,r),J.push(()=>{v.removeEventListener(`mouseenter`,t),v.removeEventListener(`pointermove`,n),v.removeEventListener(`mouseleave`,r)})}J.push(re(ee||f,{onEnter:()=>g.inViewport=!0,onLeave:()=>g.inViewport=!1})),q.push(g)});let Y={uSceneTex:{value:D.texture},uFluidTex:{value:E.texture},uTexel:{value:new t(1/Math.max(1,window.innerWidth),1/Math.max(1,window.innerHeight))},uRimColor:{value:new c(I)},uScrollVelocity:{value:0},uShockwave:{value:0},uTime:{value:0}},X=new s,Ie=new o({vertexShader:v,fragmentShader:pe,uniforms:Y,depthWrite:!1,depthTest:!1});X.add(new p(ve,Ie));let Le=(e,t)=>{let n=0,r=0,i=e;for(;i&&i!==t;)n+=i.offsetLeft,r+=i.offsetTop,i=i.offsetParent;return{left:n,top:r}},Re=()=>{let e=window.scrollY,t=window.scrollX,n=window.innerHeight;Fe.forEach((e,t)=>{e.docTop=t.offsetTop,e.height=t.offsetHeight}),q.forEach(r=>{if(r.width=r.frameEl.offsetWidth,r.height=r.frameEl.offsetHeight,r.uniforms.uPlaneSize.value.set(Math.max(1,r.width),Math.max(1,r.height)),r.runwayEl){let e=Fe.get(r.runwayEl),t=r.frameEl.closest(`.sticky-stage`),i=Le(r.frameEl,t);r.stageLeft=i.left,r.stageTop=i.top,r.docTop=e?e.docTop:0,r.maxTravel=e?Math.max(0,e.height-n):0}else{let n=r.frameEl.getBoundingClientRect(),i=r.isParallax&&S?S(r.parallaxIdx):0;r.baseLeft=n.left+t,r.docTop=n.top+e-i}})};Re(),C.compile(ye,O),C.compile(A,j),C.compile(Me,K),C.compile(X,O);let ze=null,Z=()=>{clearTimeout(ze),ze=setTimeout(()=>{let e=window.innerWidth,t=window.innerHeight,n=Math.min(window.devicePixelRatio||1,1.5);C.setPixelRatio(n),C.setSize(e,t,!1),D.setSize(Math.max(1,Math.round(e*n)),Math.max(1,Math.round(t*n))),Y.uTexel.value.set(1/Math.max(1,e),1/Math.max(1,t)),G.uDpr.value=n,j.aspect=e/Math.max(1,t),j.updateProjectionMatrix(),K.left=-e/2,K.right=e/2,K.top=t/2,K.bottom=-t/2,K.updateProjectionMatrix(),Re()},60)};window.addEventListener(`resize`,Z,{passive:!0});let Be=new ResizeObserver(Z);Be.observe(document.body),J.push(()=>{clearTimeout(ze),window.removeEventListener(`resize`,Z),Be.disconnect()});let Q={tx:.5,ty:.5,cx:.5,cy:.5,prevCx:.5,prevCy:.5,wakeSeed:.35,shockwave:0},Ve=e=>{Q.tx=e.clientX/Math.max(1,window.innerWidth),Q.ty=1-e.clientY/Math.max(1,window.innerHeight),Q.wakeSeed=1};window.addEventListener(`pointermove`,Ve,{passive:!0}),J.push(()=>window.removeEventListener(`pointermove`,Ve));let He=document.hidden,Ue=()=>He=document.hidden;document.addEventListener(`visibilitychange`,Ue),J.push(()=>document.removeEventListener(`visibilitychange`,Ue));let $=0,We=window.scrollY,Ge=!0,Ke=performance.now(),qe=()=>{xe.set(L?L.base:P),Se.set(L?L.crest:F),R.set(L?L.rim:I)},Je=()=>{if(!Ge||He)return;let e=(performance.now()-Ke)*.001,t=x?x.scroll:window.scrollY,n=t-We;We=t;let r=_.utils.clamp(-1,1,(x&&Math.abs(x.velocity)>.01?x.velocity:n)/14);$+=(r-$)*.1,Q.prevCx=Q.cx,Q.prevCy=Q.cy,Q.cx+=(Q.tx-Q.cx)*.14,Q.cy+=(Q.ty-Q.cy)*.14;let i=Q.cx-Q.prevCx,a=Q.cy-Q.prevCy;Q.shockwave*=.91,k.uPrev.value=T.texture,k.uPointer.value.set(Q.cx,Q.cy),k.uPointerDelta.value.set(i+Math.sin(e*1.3)*5e-4*Q.wakeSeed,a+Math.cos(e*1.1)*5e-4*Q.wakeSeed),k.uTime.value=e,k.uScrollVelocity.value=$,k.uShockwave.value=Q.shockwave,C.setRenderTarget(E),C.render(ye,O);let o=T;T=E,E=o,z.uFluidTex.value=T.texture,Y.uFluidTex.value=T.texture,z.uBaseColor.value.lerp(xe,.065),z.uCrestColor.value.lerp(Se,.065),z.uRimColor.value.lerp(R,.065),z.uTime.value=e,z.uScrollVelocity.value=$,Ee.forEach(t=>{t.uniforms.uTime.value=e,t.uniforms.uScrollVelocity.value=$,t.uniforms.uMouse.value.set(Q.cx,Q.cy),t.uniforms.uRayColor.value.lerp(R,.065)}),G.uTime.value=e,G.uScrollVelocity.value=$,G.uPointerWorld.value.set((Q.cx-.5)*14,(Q.cy-.5)*8),G.uParticleColor.value.lerp(R,.065),me(ge?ge():0,N),M.x=N.x+(Q.cx-.5)*.72,M.y=N.y+(Q.cy-.5)*.45,M.z=N.z,j.position.lerp(M,.065),j.lookAt((Q.cx-.5)*.45,-.25+(Q.cy-.5)*.2,-4.5);let s=window.innerWidth,c=window.innerHeight,l=he?he():null;for(let n=0;n<q.length;n++){let r=q[n];if(!r.ready||!r.inViewport||r.width===0||r.height===0){r.mesh.visible=!1;continue}let i=r.baseLeft,a=0;if(r.runwayEl){let e=t-r.docTop,n=e<0?-e:e>r.maxTravel?r.maxTravel-e:0;i=r.stageLeft+(r.isHorizontal&&l&&l.currentX||0),a=r.stageTop+n}else{let e=r.isParallax&&S?S(r.parallaxIdx):0;a=r.docTop-t+e}let o=r.runwayEl?r.chapterAlpha:1;o<=.005||i+r.width<-140||i>s+140||a+r.height<-140||a>c+140?r.mesh.visible=!1:(r.mesh.visible=!0,r.mesh.scale.set(r.width,r.height,1),r.mesh.position.x=i+r.width/2-s/2,r.mesh.position.y=-(a+r.height/2-c/2),r.uniforms.uOpacity.value=o,r.uniforms.uTime.value=e,r.uniforms.uScrollVelocity.value=$,r.uniforms.uHover.value+=(r.targetHover-r.uniforms.uHover.value)*.12)}C.setRenderTarget(D),C.clearColor(),C.render(A,j),C.render(Me,K),Y.uRimColor.value.lerp(R,.065),Y.uScrollVelocity.value=$,Y.uShockwave.value=Q.shockwave,Y.uTime.value=e,C.setRenderTarget(null),C.clearColor(),C.render(X,O)};return _.ticker.add(Je),{measure:Re,triggerShockwave:()=>{Q.shockwave=1},setHeroUniforms:({zoom:e,clipInset:t,radiusPx:n})=>{let r=q.find(e=>e.isHero);r&&(typeof e==`number`&&(r.uniforms.uZoom.value=e),t&&r.uniforms.uClipInset.value.set(t[0],t[1],t[2],t[3]),typeof n==`number`&&(r.uniforms.uRadiusPx.value=n))},setStoryUniforms:({zoom:e,panY:t})=>{let n=q.find(e=>e.isStory);n&&(typeof e==`number`&&(n.uniforms.uZoom.value=e),typeof t==`number`&&(n.uniforms.uPan.value.y=t))},setHorizontalCardPan:(e,t)=>{let n=q.filter(e=>e.isHorizontal);n[e]&&(n[e].uniforms.uPan.value.x=t)},setParallaxPan:(e,t)=>{let n=q.find(t=>t.isParallax&&t.parallaxIdx===e);n&&(n.uniforms.uPan.value.y=t)},setRunwayAlpha:(e,t)=>{q.forEach(n=>{n.runwayEl===e&&(n.chapterAlpha=t)})},setThemeColors:(e,t,n=`#C8A87E`)=>{P=e,F=t,I=n,qe()},setOriginMood:e=>{L=e||null,qe(),Q.shockwave=Math.max(Q.shockwave,.72)},getStats:()=>({tier:3,hasContext:!!C.getContext(),dpr:C.getPixelRatio(),fluidSimReady:!!(T&&E&&k),postProcessingReady:!!(D&&X),landscapeReady:!!(V&&B.attributes.position.count>=4225),godRayCount:Ee.length,particleCount:H,camPos:[Number(j.position.x.toFixed(3)),Number(j.position.y.toFixed(3)),Number(j.position.z.toFixed(3))],planeCount:q.length,visiblePlanes:q.filter(e=>e.mesh.visible).length,activeColors:[`#${z.uBaseColor.value.getHexString()}`,`#${z.uCrestColor.value.getHexString()}`,`#${z.uRimColor.value.getHexString()}`]}),destroy:()=>{Ge=!1,_.ticker.remove(Je),J.forEach(e=>e()),q.forEach(e=>{e.el.style.opacity=`1`,e.uniforms.uTexture.value?.dispose?.(),e.mat.dispose()}),Ee.forEach(e=>e.mat.dispose()),Te.dispose(),ve.dispose(),Ne.dispose(),B.dispose(),Ce.dispose(),W.dispose(),Ae.dispose(),be.dispose(),Ie.dispose(),T.dispose(),E.dispose(),D.dispose(),C.dispose()}}}export{b as initSpatial3DWebGL};