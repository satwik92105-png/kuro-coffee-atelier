import{_ as e,a as t,c as n,d as r,f as i,g as a,h as o,i as s,l as c,m as l,n as u,o as d,p as ee,r as te,s as f,t as p,u as m}from"./three-vendor-B4DfDXUI.js";import{i as h}from"./motion-vendor-CsJyFloR.js";import{t as ne}from"./motion-core-BVxrpJq1.js";var g=8,_=`
  uniform float uTime;
  uniform float uScrollVelocity;
  uniform vec3 uTrail[${g}];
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
    for (int i = 0; i < ${g}; i++) {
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
`,v=`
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
`,y=`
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
`,re=`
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
`,ie=`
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
`,ae=`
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
`,oe=`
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
`,se=`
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
`,b=[{p:0,pos:new a(0,.6,6.2)},{p:.25,pos:new a(-.9,1.1,4.9)},{p:.5,pos:new a(1.1,.3,4.4)},{p:.75,pos:new a(-.5,1.8,5.5)},{p:1,pos:new a(0,.4,6.8)}];function ce(e,t){let n=h.utils.clamp(0,1,e);for(let e=0;e<b.length-1;e++){let r=b[e],i=b[e+1];if(n>=r.p&&n<=i.p){let e=(n-r.p)/Math.max(1e-4,i.p-r.p);t.lerpVectors(r.pos,i.pos,e*e*(3-2*e));return}}t.copy(b[b.length-1].pos)}function x({canvas:x,lenis:S,getHorizontalState:C,getParallaxY:w,getDocProgress:le}){if(!x)return null;let T;try{T=new p({canvas:x,alpha:!0,antialias:!1,powerPreference:`high-performance`})}catch{return null}let E=Math.min(window.devicePixelRatio||1,1.5);T.setPixelRatio(E),T.setSize(window.innerWidth,window.innerHeight,!1),T.autoClear=!1;let D=new r,O=new n(42,window.innerWidth/Math.max(1,window.innerHeight),.1,80);O.position.copy(b[0].pos);let k=b[0].pos.clone(),A=new a,j=new s(`#0A0908`),ue=new s(`#382314`),M=new s(`#C8A87E`),N=Array.from({length:g},()=>new a(.5,.5,0)),P={uTime:{value:0},uScrollVelocity:{value:0},uTrail:{value:N},uBaseColor:{value:new s(`#0A0908`)},uCrestColor:{value:new s(`#382314`)},uRimColor:{value:new s(`#C8A87E`)},uFogDensity:{value:.062}},F=new c(36,26,64,64),de=new i({vertexShader:_,fragmentShader:v,uniforms:P,depthWrite:!1,depthTest:!1}),I=new d(F,de);I.renderOrder=-3,I.rotation.x=-Math.PI*.34,I.position.set(0,-1.4,-5.8),D.add(I);let fe=[{x:-5.2,y:2.2,z:-6.5,rotZ:-.44,w:4.2,h:22,phase:.4,intensity:.085},{x:-1.1,y:2.6,z:-5,rotZ:-.38,w:3.8,h:24,phase:1.9,intensity:.095},{x:2.8,y:2,z:-6.8,rotZ:-.49,w:4.6,h:22,phase:3.4,intensity:.08},{x:6,y:2.4,z:-5.8,rotZ:-.41,w:4,h:24,phase:5.1,intensity:.085}],L=new c(1,1,1,1),R=fe.map(e=>{let t={uTime:{value:0},uScrollVelocity:{value:0},uMouse:{value:new o(.5,.5)},uPhase:{value:e.phase},uRayColor:{value:new s(`#DCC8B0`)},uIntensity:{value:e.intensity}},n=new i({vertexShader:y,fragmentShader:re,uniforms:t,transparent:!0,depthWrite:!1,depthTest:!1,blending:2}),r=new d(L,n);return r.scale.set(e.w,e.h,1),r.position.set(e.x,e.y,e.z),r.rotation.z=e.rotZ,r.renderOrder=-2,D.add(r),{mesh:r,mat:n,uniforms:t}}),z=new Float32Array(2760),B=new Float32Array(920),V=new Float32Array(920),pe=new Float32Array(920);for(let e=0;e<920;e++){let t=Math.sin(e*12.9898)*43758.5453,n=Math.sin(e*78.233)*28411.1234,r=Math.sin(e*39.425)*19341.7654,i=t-Math.floor(t),a=n-Math.floor(n),o=r-Math.floor(r),s=e>=920*.92;z[e*3]=(i-.5)*22,z[e*3+1]=(a-.5)*12.5,z[e*3+2]=s?-.6+o*2.8:-12+o*11.2,B[e]=s?1.55+e%5*.35:.45+e%7*.2,V[e]=i*Math.PI*2,pe[e]=s?.9+o*.2:.25+o*.6}let H=new te;H.setAttribute(`position`,new u(z,3)),H.setAttribute(`aScale`,new u(B,1)),H.setAttribute(`aPhase`,new u(V,1)),H.setAttribute(`aDepthLayer`,new u(pe,1));let U={uTime:{value:0},uScrollVelocity:{value:0},uTrail:{value:N.slice(0,4)},uDpr:{value:E},uParticleColor:{value:new s(`#DCC8B0`)}},me=new i({vertexShader:ie,fragmentShader:ae,uniforms:U,transparent:!0,depthWrite:!1,depthTest:!1,blending:2}),he=new m(H,me);he.renderOrder=-1,D.add(he);let W=new r,G=new f(-window.innerWidth/2,window.innerWidth/2,window.innerHeight/2,-window.innerHeight/2,-200,200);G.position.z=50;let ge=new c(1,1,28,28),_e=new l,K=[],q=[],J=new Map;document.querySelectorAll(`.chapter-runway`).forEach(e=>J.set(e,{docTop:0,height:0})),document.querySelectorAll(`[data-webgl-img]`).forEach(n=>{let r=n.getAttribute(`src`);if(!r)return;let a=n.dataset.webglImg||`default`,s=a===`hero`,c=a===`story`,l=a===`gallery`,u=a===`parallax`,te=u?Number(n.dataset.parallaxIdx||0):-1,f=n.closest(`.hero-curtain-shell, .story-bg-frame, .h-card-media-box, .parallax-media-wrap`)||n.parentElement,p=n.closest(`.chapter-runway`),m={uTexture:{value:new ee},uScrollVelocity:{value:0},uHover:{value:0},uHoverUv:{value:new o(.5,.5)},uTime:{value:0},uOpacity:{value:0},uZoom:{value:s?1.24:c?1.06:l?1.18:1.14},uPan:{value:new o(0,0)},uPlaneSize:{value:new o(1,1)},uTexAspect:{value:1},uRadiusPx:{value:l||u?14:0},uEdgeBlend:{value:s||c?1:0},uClipInset:{value:new e(0,0,0,0)}},g=new i({vertexShader:oe,fragmentShader:se,uniforms:m,transparent:!0,depthWrite:!1,depthTest:!1}),_=new d(ge,g);_.renderOrder=s?2:c?3:l?4:5,W.add(_);let v={el:n,frameEl:f,runwayEl:p,isHero:s,isStory:c,isHorizontal:l,isParallax:u,parallaxIdx:te,mesh:_,mat:g,uniforms:m,inViewport:!0,ready:!1,baseLeft:0,docTop:0,stageLeft:0,stageTop:0,maxTravel:0,width:0,height:0,chapterAlpha:+!!s,targetHover:0};_e.load(r,e=>{e.minFilter=t,e.magFilter=t,e.colorSpace=``,m.uTexture.value=e,e.image?.width&&e.image?.height&&(m.uTexAspect.value=e.image.width/e.image.height),T.initTexture(e),v.ready=!0,m.uOpacity.value=1,n.style.opacity=`0`});let y=n.closest(`[data-webgl-hover]`)||f;if(y){let e=null,t=()=>{e=y.getBoundingClientRect(),v.targetHover=1},n=t=>{e&&e.width&&e.height&&m.uHoverUv.value.set(h.utils.clamp(0,1,(t.clientX-e.left)/e.width),h.utils.clamp(0,1,1-(t.clientY-e.top)/e.height))},r=()=>{e=null,v.targetHover=0};y.addEventListener(`mouseenter`,t),y.addEventListener(`pointermove`,n,{passive:!0}),y.addEventListener(`mouseleave`,r),q.push(()=>{y.removeEventListener(`mouseenter`,t),y.removeEventListener(`pointermove`,n),y.removeEventListener(`mouseleave`,r)})}q.push(ne(p||f,{onEnter:()=>v.inViewport=!0,onLeave:()=>v.inViewport=!1})),K.push(v)});let ve=(e,t)=>{let n=0,r=0,i=e;for(;i&&i!==t;)n+=i.offsetLeft,r+=i.offsetTop,i=i.offsetParent;return{left:n,top:r}},Y=()=>{let e=window.scrollY,t=window.scrollX,n=window.innerHeight;J.forEach((e,t)=>{e.docTop=t.offsetTop,e.height=t.offsetHeight}),K.forEach(r=>{if(r.width=r.frameEl.offsetWidth,r.height=r.frameEl.offsetHeight,r.uniforms.uPlaneSize.value.set(Math.max(1,r.width),Math.max(1,r.height)),r.runwayEl){let e=J.get(r.runwayEl),t=r.frameEl.closest(`.sticky-stage`),i=ve(r.frameEl,t);r.stageLeft=i.left,r.stageTop=i.top,r.docTop=e?e.docTop:0,r.maxTravel=e?Math.max(0,e.height-n):0}else{let n=r.frameEl.getBoundingClientRect(),i=r.isParallax&&w?w(r.parallaxIdx):0;r.baseLeft=n.left+t,r.docTop=n.top+e-i}})};Y(),T.compile(D,O),T.compile(W,G);let X=null,Z=()=>{clearTimeout(X),X=setTimeout(()=>{let e=window.innerWidth,t=window.innerHeight,n=Math.min(window.devicePixelRatio||1,1.5);T.setPixelRatio(n),T.setSize(e,t,!1),U.uDpr.value=n,O.aspect=e/Math.max(1,t),O.updateProjectionMatrix(),G.left=-e/2,G.right=e/2,G.top=t/2,G.bottom=-t/2,G.updateProjectionMatrix(),Y(),T.compile(D,O),T.compile(W,G)},60)};window.addEventListener(`resize`,Z,{passive:!0});let ye=new ResizeObserver(Z);ye.observe(document.body),q.push(()=>{clearTimeout(X),window.removeEventListener(`resize`,Z),ye.disconnect()});let Q={tx:.5,ty:.5,cx:.5,cy:.5,wakeBoost:0},be=e=>{let t=e.clientX/Math.max(1,window.innerWidth),n=1-e.clientY/Math.max(1,window.innerHeight),r=Math.hypot(t-Q.tx,n-Q.ty);Q.tx=t,Q.ty=n,Q.wakeBoost=Math.min(1,Q.wakeBoost+h.utils.clamp(.18,.7,r*14))};window.addEventListener(`pointermove`,be,{passive:!0}),q.push(()=>window.removeEventListener(`pointermove`,be));let xe=document.hidden,Se=()=>xe=document.hidden;document.addEventListener(`visibilitychange`,Se),q.push(()=>document.removeEventListener(`visibilitychange`,Se));let $=0,Ce=window.scrollY,we=!0,Te=performance.now(),Ee=()=>{if(!we||xe)return;let e=(performance.now()-Te)*.001,t=S?S.scroll:window.scrollY,n=t-Ce;Ce=t;let r=h.utils.clamp(-1,1,(S&&Math.abs(S.velocity)>.01?S.velocity:n)/14);$+=(r-$)*.1,Q.cx+=(Q.tx-Q.cx)*.12,Q.cy+=(Q.ty-Q.cy)*.12,Q.wakeBoost*=.91;for(let e=7;e>0;e--)N[e].copy(N[e-1]),N[e].z*=.92;N[0].set(Q.cx,Q.cy,Q.wakeBoost),P.uBaseColor.value.lerp(j,.06),P.uCrestColor.value.lerp(ue,.06),P.uRimColor.value.lerp(M,.06),P.uTime.value=e,P.uScrollVelocity.value=$,R.forEach(t=>{t.uniforms.uTime.value=e,t.uniforms.uScrollVelocity.value=$,t.uniforms.uMouse.value.set(Q.cx,Q.cy),t.uniforms.uRayColor.value.lerp(M,.06)}),U.uTime.value=e,U.uScrollVelocity.value=$,U.uParticleColor.value.lerp(M,.06),ce(le?le():0,A),k.x=A.x+(Q.cx-.5)*.7,k.y=A.y+(Q.cy-.5)*.44,k.z=A.z,O.position.lerp(k,.06),O.lookAt((Q.cx-.5)*.45,-.25+(Q.cy-.5)*.2,-4.5);let i=window.innerWidth,a=window.innerHeight,o=C?C():null;for(let n=0;n<K.length;n++){let r=K[n];if(!r.ready||!r.inViewport||r.width===0||r.height===0){r.mesh.visible=!1;continue}let s=r.baseLeft,c=0;if(r.runwayEl){let e=t-r.docTop,n=e<0?-e:e>r.maxTravel?r.maxTravel-e:0;s=r.stageLeft+(r.isHorizontal&&o&&o.currentX||0),c=r.stageTop+n}else{let e=r.isParallax&&w?w(r.parallaxIdx):0;c=r.docTop-t+e}let l=r.runwayEl?r.chapterAlpha:1;l<=.005||s+r.width<-140||s>i+140||c+r.height<-140||c>a+140?r.mesh.visible=!1:(r.mesh.visible=!0,r.mesh.scale.set(r.width,r.height,1),r.mesh.position.x=s+r.width/2-i/2,r.mesh.position.y=-(c+r.height/2-a/2),r.uniforms.uOpacity.value=l,r.uniforms.uTime.value=e,r.uniforms.uScrollVelocity.value=$,r.uniforms.uHover.value+=(r.targetHover-r.uniforms.uHover.value)*.12)}T.clearColor(),T.render(D,O),T.render(W,G)};return h.ticker.add(Ee),{measure:Y,setHeroUniforms:({zoom:e,clipInset:t,radiusPx:n})=>{let r=K.find(e=>e.isHero);r&&(typeof e==`number`&&(r.uniforms.uZoom.value=e),t&&r.uniforms.uClipInset.value.set(t[0],t[1],t[2],t[3]),typeof n==`number`&&(r.uniforms.uRadiusPx.value=n))},setStoryUniforms:({zoom:e,panY:t})=>{let n=K.find(e=>e.isStory);n&&(typeof e==`number`&&(n.uniforms.uZoom.value=e),typeof t==`number`&&(n.uniforms.uPan.value.y=t))},setHorizontalCardPan:(e,t)=>{let n=K.filter(e=>e.isHorizontal);n[e]&&(n[e].uniforms.uPan.value.x=t)},setParallaxPan:(e,t)=>{let n=K.find(t=>t.isParallax&&t.parallaxIdx===e);n&&(n.uniforms.uPan.value.y=t)},setRunwayAlpha:(e,t)=>{K.forEach(n=>{n.runwayEl===e&&(n.chapterAlpha=t)})},setThemeColors:(e,t,n=`#C8A87E`)=>{j.set(e),ue.set(t),n&&M.set(n)},getStats:()=>({tier:3,hasContext:!!T.getContext(),dpr:T.getPixelRatio(),landscapeReady:!!(I&&F.attributes.position.count>=4225),godRayCount:R.length,trailActive:N.length===g,wakeEnergy:Number(N.reduce((e,t)=>e+t.z,0).toFixed(4)),particleCount:920,camPos:[Number(O.position.x.toFixed(3)),Number(O.position.y.toFixed(3)),Number(O.position.z.toFixed(3))],planeCount:K.length,visiblePlanes:K.filter(e=>e.mesh.visible).length,activeColors:[`#${P.uBaseColor.value.getHexString()}`,`#${P.uCrestColor.value.getHexString()}`,`#${P.uRimColor.value.getHexString()}`]}),destroy:()=>{we=!1,h.ticker.remove(Ee),q.forEach(e=>e()),K.forEach(e=>{e.el.style.opacity=`1`,e.uniforms.uTexture.value?.dispose?.(),e.mat.dispose()}),R.forEach(e=>e.mat.dispose()),L.dispose(),ge.dispose(),F.dispose(),de.dispose(),H.dispose(),me.dispose(),T.dispose()}}}export{x as initSpatial3DWebGL};