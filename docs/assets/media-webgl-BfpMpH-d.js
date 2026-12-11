import{S as e,_ as t,d as n,g as r,h as i,i as a,l as o,o as s,s as c,t as l,v as u,w as d}from"./three-vendor-C7F5VFI6.js";import{i as f}from"./motion-vendor-CsJyFloR.js";import{t as p}from"./motion-core-CP8w3fAH.js";var m=`
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.999, 1.0);
  }
`,h=`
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
`,g=`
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
`,_=`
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
`;function v({canvas:v,lenis:y,getHorizontalState:b,getParallaxY:x}){if(!v)return null;let S;try{S=new l({canvas:v,alpha:!0,antialias:!1,powerPreference:`high-performance`})}catch{return null}let C=Math.min(window.devicePixelRatio||1,1.5);S.setPixelRatio(C),S.setSize(window.innerWidth,window.innerHeight,!1);let w=new i,T=new o(-window.innerWidth/2,window.innerWidth/2,window.innerHeight/2,-window.innerHeight/2,-200,200);T.position.z=50;let E=new a(`#0A0908`),D=new a(`#221811`),O={uTime:{value:0},uMouse:{value:new e(.5,.5)},uScrollVelocity:{value:0},uColorA:{value:new a(`#0A0908`)},uColorB:{value:new a(`#221811`)}},k=new n(2,2),A=new r({vertexShader:m,fragmentShader:h,uniforms:O,depthWrite:!1,depthTest:!1}),j=new c(k,A);j.frustumCulled=!1,j.renderOrder=-10,w.add(j);let M=new n(1,1,28,28),N=new u,P=[],F=[],I=new Map;document.querySelectorAll(`.chapter-runway`).forEach(e=>I.set(e,{docTop:0,height:0})),document.querySelectorAll(`[data-webgl-img]`).forEach(n=>{let i=n.getAttribute(`src`);if(!i)return;let a=n.dataset.webglImg||`default`,o=a===`hero`,l=a===`story`,u=a===`gallery`,m=a===`parallax`,h=m?Number(n.dataset.parallaxIdx||0):-1,v=n.closest(`.hero-curtain-shell, .story-bg-frame, .h-card-media-box, .parallax-media-wrap`)||n.parentElement,y=n.closest(`.chapter-runway`),b={uTexture:{value:new t},uScrollVelocity:{value:0},uHover:{value:0},uHoverUv:{value:new e(.5,.5)},uTime:{value:0},uOpacity:{value:0},uZoom:{value:o?1.24:l?1.06:u?1.18:1.14},uPan:{value:new e(0,0)},uPlaneSize:{value:new e(1,1)},uTexAspect:{value:1},uRadiusPx:{value:u||m?14:0},uClipInset:{value:new d(0,0,0,0)}},x=new r({vertexShader:g,fragmentShader:_,uniforms:b,transparent:!0,depthWrite:!1,depthTest:!1}),C=new c(M,x);C.renderOrder=o?2:l?3:u?4:5,w.add(C);let T={el:n,frameEl:v,runwayEl:y,isHero:o,isStory:l,isHorizontal:u,isParallax:m,parallaxIdx:h,mesh:C,mat:x,uniforms:b,inViewport:!0,ready:!1,baseLeft:0,docTop:0,stageLeft:0,stageTop:0,maxTravel:0,width:0,height:0,chapterAlpha:+!!o,targetHover:0};N.load(i,e=>{e.minFilter=s,e.magFilter=s,e.colorSpace=``,b.uTexture.value=e,e.image?.width&&e.image?.height&&(b.uTexAspect.value=e.image.width/e.image.height),S.initTexture(e),T.ready=!0,b.uOpacity.value=1,n.style.opacity=`0`});let E=n.closest(`[data-webgl-hover]`)||v;if(E){let e=null,t=()=>{e=E.getBoundingClientRect(),T.targetHover=1},n=t=>{e&&e.width&&e.height&&b.uHoverUv.value.set(f.utils.clamp(0,1,(t.clientX-e.left)/e.width),f.utils.clamp(0,1,1-(t.clientY-e.top)/e.height))},r=()=>{e=null,T.targetHover=0};E.addEventListener(`mouseenter`,t),E.addEventListener(`pointermove`,n,{passive:!0}),E.addEventListener(`mouseleave`,r),F.push(()=>{E.removeEventListener(`mouseenter`,t),E.removeEventListener(`pointermove`,n),E.removeEventListener(`mouseleave`,r)})}F.push(p(y||v,{onEnter:()=>T.inViewport=!0,onLeave:()=>T.inViewport=!1})),P.push(T)});let L=(e,t)=>{let n=0,r=0,i=e;for(;i&&i!==t;)n+=i.offsetLeft,r+=i.offsetTop,i=i.offsetParent;return{left:n,top:r}},R=()=>{let e=window.scrollY,t=window.scrollX,n=window.innerHeight;I.forEach((e,t)=>{e.docTop=t.offsetTop,e.height=t.offsetHeight}),P.forEach(r=>{if(r.width=r.frameEl.offsetWidth,r.height=r.frameEl.offsetHeight,r.uniforms.uPlaneSize.value.set(Math.max(1,r.width),Math.max(1,r.height)),r.runwayEl){let e=I.get(r.runwayEl),t=r.frameEl.closest(`.sticky-stage`),i=L(r.frameEl,t);r.stageLeft=i.left,r.stageTop=i.top,r.docTop=e?e.docTop:0,r.maxTravel=e?Math.max(0,e.height-n):0}else{let n=r.frameEl.getBoundingClientRect(),i=r.isParallax&&x?x(r.parallaxIdx):0;r.baseLeft=n.left+t,r.docTop=n.top+e-i}})};R(),S.compile(w,T);let z=null,B=()=>{clearTimeout(z),z=setTimeout(()=>{let e=window.innerWidth,t=window.innerHeight;S.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5)),S.setSize(e,t,!1),T.left=-e/2,T.right=e/2,T.top=t/2,T.bottom=-t/2,T.updateProjectionMatrix(),R(),S.compile(w,T)},60)};window.addEventListener(`resize`,B,{passive:!0});let V=new ResizeObserver(B);V.observe(document.body),F.push(()=>{clearTimeout(z),window.removeEventListener(`resize`,B),V.disconnect()});let H={tx:.5,ty:.5,cx:.5,cy:.5},U=e=>{H.tx=e.clientX/Math.max(1,window.innerWidth),H.ty=1-e.clientY/Math.max(1,window.innerHeight)};window.addEventListener(`pointermove`,U,{passive:!0}),F.push(()=>window.removeEventListener(`pointermove`,U));let W=document.hidden,G=()=>W=document.hidden;document.addEventListener(`visibilitychange`,G),F.push(()=>document.removeEventListener(`visibilitychange`,G));let K=0,q=window.scrollY,J=!0,Y=performance.now(),X=()=>{if(!J||W)return;let e=(performance.now()-Y)*.001,t=y?y.scroll:window.scrollY,n=t-q;q=t;let r=f.utils.clamp(-1,1,(y&&Math.abs(y.velocity)>.01?y.velocity:n)/14);K+=(r-K)*.1,H.cx+=(H.tx-H.cx)*.08,H.cy+=(H.ty-H.cy)*.08,O.uTime.value=e,O.uMouse.value.set(H.cx,H.cy),O.uScrollVelocity.value=K,O.uColorA.value.lerp(E,.06),O.uColorB.value.lerp(D,.06);let i=window.innerWidth,a=window.innerHeight,o=b?b():null;for(let n=0;n<P.length;n++){let r=P[n];if(!r.ready||!r.inViewport||r.width===0||r.height===0){r.mesh.visible=!1;continue}let s=r.baseLeft,c=0;if(r.runwayEl){let e=t-r.docTop,n=e<0?-e:e>r.maxTravel?r.maxTravel-e:0;s=r.stageLeft+(r.isHorizontal&&o&&o.currentX||0),c=r.stageTop+n}else{let e=r.isParallax&&x?x(r.parallaxIdx):0;c=r.docTop-t+e}let l=r.runwayEl?r.chapterAlpha:1;l<=.005||s+r.width<-140||s>i+140||c+r.height<-140||c>a+140?r.mesh.visible=!1:(r.mesh.visible=!0,r.mesh.scale.set(r.width,r.height,1),r.mesh.position.x=s+r.width/2-i/2,r.mesh.position.y=-(c+r.height/2-a/2),r.uniforms.uOpacity.value=l,r.uniforms.uTime.value=e,r.uniforms.uScrollVelocity.value=K,r.uniforms.uHover.value+=(r.targetHover-r.uniforms.uHover.value)*.12)}S.render(w,T)};return f.ticker.add(X),{measure:R,setHeroUniforms:({zoom:e,clipInset:t,radiusPx:n})=>{let r=P.find(e=>e.isHero);r&&(typeof e==`number`&&(r.uniforms.uZoom.value=e),t&&r.uniforms.uClipInset.value.set(t[0],t[1],t[2],t[3]),typeof n==`number`&&(r.uniforms.uRadiusPx.value=n))},setStoryUniforms:({zoom:e,panY:t})=>{let n=P.find(e=>e.isStory);n&&(typeof e==`number`&&(n.uniforms.uZoom.value=e),typeof t==`number`&&(n.uniforms.uPan.value.y=t))},setHorizontalCardPan:(e,t)=>{let n=P.filter(e=>e.isHorizontal);n[e]&&(n[e].uniforms.uPan.value.x=t)},setParallaxPan:(e,t)=>{let n=P.find(t=>t.isParallax&&t.parallaxIdx===e);n&&(n.uniforms.uPan.value.y=t)},setRunwayAlpha:(e,t)=>{P.forEach(n=>{n.runwayEl===e&&(n.chapterAlpha=t)})},setThemeColors:(e,t)=>{E.set(e),D.set(t)},getStats:()=>({tier:2,hasContext:!!S.getContext(),dpr:S.getPixelRatio(),planeCount:P.length,visiblePlanes:P.filter(e=>e.mesh.visible).length,activeColors:[`#${O.uColorA.value.getHexString()}`,`#${O.uColorB.value.getHexString()}`]}),destroy:()=>{J=!1,f.ticker.remove(X),F.forEach(e=>e()),P.forEach(e=>{e.el.style.opacity=`1`,e.uniforms.uTexture.value?.dispose?.(),e.mat.dispose()}),M.dispose(),k.dispose(),A.dispose(),S.dispose()}}}export{v as initMediaWebGL};