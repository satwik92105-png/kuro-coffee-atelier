import{S as e,_ as t,a as n,b as r,c as i,d as a,f as o,g as s,h as c,i as l,l as u,m as d,n as f,o as p,p as ee,r as te,s as m,t as ne,u as re,v as ie,w as h,x as g,y as ae}from"./three-vendor-DvGNKKqJ.js";import{i as _}from"./motion-vendor-CsJyFloR.js";import{t as oe}from"./motion-core-CP8w3fAH.js";var se=`
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`,ce=`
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
`,le=`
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
`,ue=`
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
`,de=`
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
`,fe=`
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
`,pe=`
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
`,me=`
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
`,he=`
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
`,ge=`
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
`,_e=`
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
`,v=[{p:0,pos:new e(0,.15,6.2),look:new e(0,0,0)},{p:.25,pos:new e(-2.1,.85,4.4),look:new e(-.35,.1,0)},{p:.5,pos:new e(1.9,-.4,5.2),look:new e(.2,0,0)},{p:.75,pos:new e(-.4,1.85,4.7),look:new e(0,.05,0)},{p:1,pos:new e(0,.1,7.2),look:new e(0,0,0)}];function ve(e,t,n){let r=_.utils.clamp(0,1,e);for(let e=0;e<v.length-1;e++){let i=v[e],a=v[e+1];if(r>=i.p&&r<=a.p){let e=(r-i.p)/Math.max(1e-4,a.p-i.p),o=e*e*(3-2*e);t.lerpVectors(i.pos,a.pos,o),n.lerpVectors(i.look,a.look,o);return}}t.copy(v[v.length-1].pos),n.copy(v[v.length-1].look)}function y({canvas:e,lenis:y,getHorizontalState:ye,getDocProgress:be}){if(!e)return null;let b;try{b=new ne({canvas:e,alpha:!1,antialias:!1,powerPreference:`high-performance`})}catch{return null}let x=Math.min(window.devicePixelRatio||1,1.5);b.setPixelRatio(x),b.setSize(window.innerWidth,window.innerHeight,!1),b.autoClear=!1;let S={minFilter:p,magFilter:p,format:ee,type:r,depthBuffer:!1,stencilBuffer:!1},C=new h(384,216,S),w=new h(384,216,S),T=new h(Math.max(1,Math.round(window.innerWidth*x)),Math.max(1,Math.round(window.innerHeight*x)),S),E=new u(-1,1,1,-1,0,1),D=new a(2,2),O={uPrev:{value:C.texture},uTexel:{value:new g(1/384,1/216)},uPointer:{value:new g(.5,.5)},uPointerDelta:{value:new g(0,0)},uTime:{value:0},uScrollVelocity:{value:0},uShockwave:{value:0}},k=new d,xe=new c({vertexShader:se,fragmentShader:ce,uniforms:O,depthWrite:!1,depthTest:!1});k.add(new m(D,xe));let A=new d,j=new re(42,window.innerWidth/Math.max(1,window.innerHeight),.1,80);j.position.copy(v[0].pos);let M=v[0].pos.clone(),Se=v[0].look.clone(),Ce=v[0].look.clone(),N=new l(`#050507`),we=new l(`#2c1d15`),P=new l(`#e6c38a`),Te=.25,F=.25,I=new ae(1.45,.34,180,32,2,3),L={uTime:{value:0},uTwist:{value:.25},uScrollVelocity:{value:0},uShockwave:{value:0},uBaseColor:{value:new l(`#09080c`)},uCrestColor:{value:new l(`#2c1d15`)},uRimColor:{value:new l(`#e6c38a`)}},Ee=new c({vertexShader:le,fragmentShader:ue,uniforms:L}),R=new n,De=new m(I,Ee);R.add(De);let Oe=new ie(2.55,.012,16,128),z=new i({color:`#e6c38a`,transparent:!0,opacity:.32}),B=new m(Oe,z);B.rotation.x=Math.PI*.38,R.add(B);let ke=new ie(2.95,.008,12,128),Ae=new i({color:`#ffffff`,transparent:!0,opacity:.16}),V=new m(ke,Ae);V.rotation.y=Math.PI*.28,R.add(V),A.add(R);let je=new a(1,1,1,1),Me=[{x:-4.8,y:1.8,z:-5.5,rotZ:-.45,w:4,h:20,phase:.5,intensity:.09},{x:-.9,y:2.2,z:-4.5,rotZ:-.37,w:3.6,h:22,phase:2,intensity:.1},{x:2.8,y:1.6,z:-5.8,rotZ:-.49,w:4.4,h:20,phase:3.5,intensity:.085},{x:5.5,y:2,z:-5,rotZ:-.41,w:3.8,h:22,phase:5,intensity:.09}].map(e=>{let t={uTime:{value:0},uScrollVelocity:{value:0},uMouse:{value:new g(.5,.5)},uPhase:{value:e.phase},uRayColor:{value:new l(`#e6c38a`)},uIntensity:{value:e.intensity}},n=new c({vertexShader:de,fragmentShader:fe,uniforms:t,transparent:!0,depthWrite:!1,depthTest:!1,blending:2}),r=new m(je,n);return r.scale.set(e.w,e.h,1),r.position.set(e.x,e.y,e.z),r.rotation.z=e.rotZ,r.renderOrder=-2,A.add(r),{mesh:r,mat:n,uniforms:t}}),H=1200,U=new Float32Array(H*3),Ne=new Float32Array(H),Pe=new Float32Array(H),Fe=new Float32Array(H);for(let e=0;e<H;e++){let t=Math.sin(e*12.9898)*43758.5453,n=Math.sin(e*78.233)*28411.1234,r=Math.sin(e*39.425)*19341.7654,i=t-Math.floor(t),a=n-Math.floor(n),o=r-Math.floor(r),s=e>=H*.9;U[e*3]=(i-.5)*20,U[e*3+1]=(a-.5)*12,U[e*3+2]=s?-.5+o*2.5:-11.5+o*10.5,Ne[e]=s?1.5+e%5*.35:.42+e%7*.2,Pe[e]=i*Math.PI*2,Fe[e]=s?.9+o*.2:.25+o*.6}let W=new te;W.setAttribute(`position`,new f(U,3)),W.setAttribute(`aScale`,new f(Ne,1)),W.setAttribute(`aPhase`,new f(Pe,1)),W.setAttribute(`aDepthLayer`,new f(Fe,1));let G={uTime:{value:0},uScrollVelocity:{value:0},uPointerWorld:{value:new g(0,0)},uDpr:{value:x},uParticleColor:{value:new l(`#e6c38a`)}},Ie=new c({vertexShader:pe,fragmentShader:me,uniforms:G,transparent:!0,depthWrite:!1,depthTest:!1,blending:2}),Le=new o(W,Ie);Le.renderOrder=-1,A.add(Le);let Re=new d,K=new u(-window.innerWidth/2,window.innerWidth/2,window.innerHeight/2,-window.innerHeight/2,-200,200);K.position.z=50;let ze=new a(1,1,24,24),Be=new t,q=[],J=[],Ve=new Map;document.querySelectorAll(`.l3-chamber-runway`).forEach(e=>Ve.set(e,{docTop:0,height:0})),document.querySelectorAll(`[data-l3-webgl-img]`).forEach(e=>{let t=e.getAttribute(`src`);if(!t)return;let n=e.closest(`.l3-orb-media`)||e.parentElement,r=e.closest(`.l3-chamber-runway`),i={uTexture:{value:new s},uScrollVelocity:{value:0},uHover:{value:0},uHoverUv:{value:new g(.5,.5)},uTime:{value:0},uOpacity:{value:0},uZoom:{value:1.1},uPan:{value:new g(0,0)},uPlaneSize:{value:new g(1,1)},uTexAspect:{value:1},uRadiusPx:{value:14}},a=new c({vertexShader:he,fragmentShader:ge,uniforms:i,transparent:!0,depthWrite:!1,depthTest:!1}),o=new m(ze,a);Re.add(o);let l={el:e,frameEl:n,runwayEl:r,mesh:o,mat:a,uniforms:i,inViewport:!0,ready:!1,docTop:0,stageLeft:0,stageTop:0,maxTravel:0,width:0,height:0,chapterAlpha:0,targetHover:0};if(Be.load(t,t=>{t.minFilter=p,t.magFilter=p,t.colorSpace=``,i.uTexture.value=t,t.image?.width&&t.image?.height&&(i.uTexAspect.value=t.image.width/t.image.height),b.initTexture(t),l.ready=!0,i.uOpacity.value=1,e.style.opacity=`0`}),n){let e=null,t=()=>{e=n.getBoundingClientRect(),l.targetHover=1},r=t=>{e&&e.width&&e.height&&i.uHoverUv.value.set(_.utils.clamp(0,1,(t.clientX-e.left)/e.width),_.utils.clamp(0,1,1-(t.clientY-e.top)/e.height))},a=()=>{e=null,l.targetHover=0};n.addEventListener(`mouseenter`,t),n.addEventListener(`pointermove`,r,{passive:!0}),n.addEventListener(`mouseleave`,a),J.push(()=>{n.removeEventListener(`mouseenter`,t),n.removeEventListener(`pointermove`,r),n.removeEventListener(`mouseleave`,a)})}J.push(oe(r||n,{onEnter:()=>l.inViewport=!0,onLeave:()=>l.inViewport=!1})),q.push(l)});let Y={uSceneTex:{value:T.texture},uFluidTex:{value:w.texture},uTexel:{value:new g(1/Math.max(1,window.innerWidth),1/Math.max(1,window.innerHeight))},uBaseColor:{value:new l(`#050507`)},uRimColor:{value:new l(`#e6c38a`)},uScrollVelocity:{value:0},uShockwave:{value:0},uTime:{value:0}},X=new d,He=new c({vertexShader:se,fragmentShader:_e,uniforms:Y,depthWrite:!1,depthTest:!1});X.add(new m(D,He));let Ue=(e,t)=>{let n=0,r=0,i=e;for(;i&&i!==t;)n+=i.offsetLeft,r+=i.offsetTop,i=i.offsetParent;return{left:n,top:r}},We=()=>{let e=window.innerHeight;Ve.forEach((e,t)=>{e.docTop=t.offsetTop,e.height=t.offsetHeight}),q.forEach(t=>{if(t.width=t.frameEl.offsetWidth,t.height=t.frameEl.offsetHeight,t.uniforms.uPlaneSize.value.set(Math.max(1,t.width),Math.max(1,t.height)),t.runwayEl){let n=Ve.get(t.runwayEl),r=t.frameEl.closest(`.l3-chamber-stage`),i=Ue(t.frameEl,r);t.stageLeft=i.left,t.stageTop=i.top,t.docTop=n?n.docTop:0,t.maxTravel=n?Math.max(0,n.height-e):0}})};We(),b.compile(k,E),b.compile(A,j),b.compile(Re,K),b.compile(X,E);let Ge=null,Z=()=>{clearTimeout(Ge),Ge=setTimeout(()=>{let e=window.innerWidth,t=window.innerHeight,n=Math.min(window.devicePixelRatio||1,1.5);b.setPixelRatio(n),b.setSize(e,t,!1),T.setSize(Math.max(1,Math.round(e*n)),Math.max(1,Math.round(t*n))),Y.uTexel.value.set(1/Math.max(1,e),1/Math.max(1,t)),G.uDpr.value=n,j.aspect=e/Math.max(1,t),j.updateProjectionMatrix(),K.left=-e/2,K.right=e/2,K.top=t/2,K.bottom=-t/2,K.updateProjectionMatrix(),We()},60)};window.addEventListener(`resize`,Z,{passive:!0});let Ke=new ResizeObserver(Z);Ke.observe(document.body),J.push(()=>{clearTimeout(Ge),window.removeEventListener(`resize`,Z),Ke.disconnect()});let Q={tx:.5,ty:.5,cx:.5,cy:.5,prevCx:.5,prevCy:.5,shockwave:0},qe=e=>{Q.tx=e.clientX/Math.max(1,window.innerWidth),Q.ty=1-e.clientY/Math.max(1,window.innerHeight)};window.addEventListener(`pointermove`,qe,{passive:!0}),J.push(()=>window.removeEventListener(`pointermove`,qe));let Je=document.hidden,Ye=()=>Je=document.hidden;document.addEventListener(`visibilitychange`,Ye),J.push(()=>document.removeEventListener(`visibilitychange`,Ye));let $=0,Xe=window.scrollY,Ze=!0,Qe=performance.now(),$e=()=>{if(!Ze||Je)return;let e=(performance.now()-Qe)*.001,t=y?y.scroll:window.scrollY,n=t-Xe;Xe=t;let r=_.utils.clamp(-1,1,(y&&Math.abs(y.velocity)>.01?y.velocity:n)/14);$+=(r-$)*.1,Q.prevCx=Q.cx,Q.prevCy=Q.cy,Q.cx+=(Q.tx-Q.cx)*.14,Q.cy+=(Q.ty-Q.cy)*.14,Q.shockwave*=.91,O.uPrev.value=C.texture,O.uPointer.value.set(Q.cx,Q.cy),O.uPointerDelta.value.set(Q.cx-Q.prevCx+Math.sin(e*1.4)*4e-4,Q.cy-Q.prevCy+Math.cos(e*1.2)*4e-4),O.uTime.value=e,O.uScrollVelocity.value=$,O.uShockwave.value=Q.shockwave,b.setRenderTarget(w),b.render(k,E);let i=C;C=w,w=i,Y.uFluidTex.value=C.texture,F+=(Te-F)*.06,L.uTime.value=e,L.uTwist.value=F,L.uScrollVelocity.value=$,L.uShockwave.value=Q.shockwave,L.uBaseColor.value.lerp(N,.06),L.uCrestColor.value.lerp(we,.06),L.uRimColor.value.lerp(P,.06),z.color.lerp(P,.06);let a=be?be():0;R.rotation.y=e*.18+a*Math.PI*1.6+(Q.cx-.5)*.85,R.rotation.x=Math.sin(e*.3)*.18+(Q.cy-.5)*.55,B.rotation.z=e*.12,V.rotation.z=-e*.08,Me.forEach(t=>{t.uniforms.uTime.value=e,t.uniforms.uScrollVelocity.value=$,t.uniforms.uMouse.value.set(Q.cx,Q.cy),t.uniforms.uRayColor.value.lerp(P,.06)}),G.uTime.value=e,G.uScrollVelocity.value=$,G.uPointerWorld.value.set((Q.cx-.5)*14,(Q.cy-.5)*8),G.uParticleColor.value.lerp(P,.06),ve(a,M,Se),M.x+=(Q.cx-.5)*.65,M.y+=(Q.cy-.5)*.42,j.position.lerp(M,.065),Ce.lerp(Se,.065),j.lookAt(Ce);let o=window.innerWidth,s=window.innerHeight,c=ye?ye():null;for(let n=0;n<q.length;n++){let r=q[n];if(!r.ready||!r.inViewport||r.width===0||r.height===0){r.mesh.visible=!1;continue}let i=t-r.docTop,a=i<0?-i:i>r.maxTravel?r.maxTravel-i:0,l=r.stageLeft+(c&&c.currentX||0),u=r.stageTop+a;r.chapterAlpha<=.005||l+r.width<-140||l>o+140||u+r.height<-140||u>s+140?r.mesh.visible=!1:(r.mesh.visible=!0,r.mesh.scale.set(r.width,r.height,1),r.mesh.position.x=l+r.width/2-o/2,r.mesh.position.y=-(u+r.height/2-s/2),r.uniforms.uOpacity.value=r.chapterAlpha,r.uniforms.uTime.value=e,r.uniforms.uScrollVelocity.value=$,r.uniforms.uHover.value+=(r.targetHover-r.uniforms.uHover.value)*.12)}b.setRenderTarget(T),b.clearColor(),b.render(A,j),b.render(Re,K),Y.uBaseColor.value.lerp(N,.06),Y.uRimColor.value.lerp(P,.06),Y.uScrollVelocity.value=$,Y.uShockwave.value=Q.shockwave,Y.uTime.value=e,b.setRenderTarget(null),b.clearColor(),b.render(X,E)};return _.ticker.add($e),{measure:We,triggerShockwave:()=>Q.shockwave=1,setChamberAlpha:(e,t)=>{q.forEach(n=>{n.runwayEl===e&&(n.chapterAlpha=t)})},setHorizontalCardPan:(e,t)=>{q[e]&&(q[e].uniforms.uPan.value.x=t)},setOriginMood:e=>{e&&(N.set(e.base),we.set(e.crest),P.set(e.rim),typeof e.twist==`number`&&(Te=e.twist),Q.shockwave=.85)},getStats:()=>({tier:3,architecture:`3d-sculpture-spatial-universe`,hasContext:!!b.getContext(),dpr:b.getPixelRatio(),fluidSimReady:!!(C&&w),postProcessingReady:!!(T&&X),sculptureReady:!!(De&&I.attributes.position.count>2e3),godRayCount:Me.length,particleCount:H,camPos:[Number(j.position.x.toFixed(3)),Number(j.position.y.toFixed(3)),Number(j.position.z.toFixed(3))],activeColors:[`#${N.getHexString()}`,`#${L.uCrestColor.value.getHexString()}`,`#${L.uRimColor.value.getHexString()}`]}),destroy:()=>{Ze=!1,_.ticker.remove($e),J.forEach(e=>e()),q.forEach(e=>{e.el.style.opacity=`1`,e.uniforms.uTexture.value?.dispose?.(),e.mat.dispose()}),Me.forEach(e=>e.mat.dispose()),je.dispose(),D.dispose(),ze.dispose(),I.dispose(),Ee.dispose(),Oe.dispose(),z.dispose(),ke.dispose(),Ae.dispose(),W.dispose(),Ie.dispose(),xe.dispose(),He.dispose(),C.dispose(),w.dispose(),T.dispose(),b.dispose()}}}export{y as initSpatialUniverseWebGL};