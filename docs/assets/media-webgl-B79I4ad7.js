import{C as e,_ as t,d as n,g as r,h as i,l as a,m as o,o as s,s as c,t as l,x as u}from"./three-vendor-DvGNKKqJ.js";import{i as d}from"./motion-vendor-CsJyFloR.js";import{t as f}from"./motion-core-CP8w3fAH.js";var p=`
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
`,m=`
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
`;function h({canvas:h,lenis:g,getHorizontalState:_}){if(!h)return null;let v;try{v=new l({canvas:h,alpha:!0,antialias:!1,powerPreference:`high-performance`})}catch{return null}let y=Math.min(window.devicePixelRatio||1,1.5);v.setPixelRatio(y),v.setSize(window.innerWidth,window.innerHeight,!1);let b=new o,x=new a(-window.innerWidth/2,window.innerWidth/2,window.innerHeight/2,-window.innerHeight/2,-200,200);x.position.z=50;let S=new n(1,1,24,24),C=new t,w=[],T=[];document.querySelectorAll(`[data-l2-webgl-img]`).forEach(t=>{let n=t.getAttribute(`src`);if(!n)return;let a=t.dataset.l2WebglImg||`default`,o=a===`aperture`,l=a===`gallery`,h=t.closest(`.l2-inline-aperture, .l2-plate-box`)||t.parentElement,g=t.closest(`.l2-horiz-runway`),_={uTexture:{value:new r},uScrollVelocity:{value:0},uHover:{value:0},uHoverUv:{value:new u(.5,.5)},uTime:{value:0},uOpacity:{value:0},uZoom:{value:o?1.22:1.08},uPan:{value:new u(0,0)},uPlaneSize:{value:new u(1,1)},uTexAspect:{value:1},uRadiusPx:{value:o?14:12},uClipInset:{value:new e(0,0,0,0)}},y=new i({vertexShader:p,fragmentShader:m,uniforms:_,transparent:!0,depthWrite:!1,depthTest:!1}),x=new c(S,y);b.add(x);let E={el:t,frameEl:h,runwayEl:g,isAperture:o,isHorizontal:l,mesh:x,mat:y,uniforms:_,inViewport:!0,ready:!1,baseLeft:0,docTop:0,stageLeft:0,stageTop:0,maxTravel:0,width:0,height:0,targetHover:0};if(C.load(n,e=>{e.minFilter=s,e.magFilter=s,e.colorSpace=``,_.uTexture.value=e,e.image?.width&&e.image?.height&&(_.uTexAspect.value=e.image.width/e.image.height),v.initTexture(e),E.ready=!0,_.uOpacity.value=1,t.style.opacity=`0`}),h){let e=null,t=()=>{e=h.getBoundingClientRect(),E.targetHover=1},n=t=>{e&&e.width&&e.height&&_.uHoverUv.value.set(d.utils.clamp(0,1,(t.clientX-e.left)/e.width),d.utils.clamp(0,1,1-(t.clientY-e.top)/e.height))},r=()=>{e=null,E.targetHover=0};h.addEventListener(`mouseenter`,t),h.addEventListener(`pointermove`,n,{passive:!0}),h.addEventListener(`mouseleave`,r),T.push(()=>{h.removeEventListener(`mouseenter`,t),h.removeEventListener(`pointermove`,n),h.removeEventListener(`mouseleave`,r)})}T.push(f(g||h,{onEnter:()=>E.inViewport=!0,onLeave:()=>E.inViewport=!1})),w.push(E)});let E=(e,t)=>{let n=0,r=0,i=e;for(;i&&i!==t;)n+=i.offsetLeft,r+=i.offsetTop,i=i.offsetParent;return{left:n,top:r}},D=()=>{let e=window.scrollY,t=window.scrollX,n=window.innerHeight;w.forEach(r=>{if(r.width=r.frameEl.offsetWidth,r.height=r.frameEl.offsetHeight,r.uniforms.uPlaneSize.value.set(Math.max(1,r.width),Math.max(1,r.height)),r.runwayEl){let e=r.frameEl.closest(`.l2-horiz-sticky`),t=E(r.frameEl,e);r.stageLeft=t.left,r.stageTop=t.top,r.docTop=r.runwayEl.offsetTop,r.maxTravel=Math.max(0,r.runwayEl.offsetHeight-n)}else{let n=r.frameEl.getBoundingClientRect();r.baseLeft=n.left+t,r.docTop=n.top+e}})};D(),v.compile(b,x);let O=null,k=()=>{clearTimeout(O),O=setTimeout(()=>{let e=window.innerWidth,t=window.innerHeight;v.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5)),v.setSize(e,t,!1),x.left=-e/2,x.right=e/2,x.top=t/2,x.bottom=-t/2,x.updateProjectionMatrix(),D()},60)};window.addEventListener(`resize`,k,{passive:!0});let A=new ResizeObserver(k);A.observe(document.body),T.push(()=>{clearTimeout(O),window.removeEventListener(`resize`,k),A.disconnect()});let j=0,M=window.scrollY,N=!0,P=document.hidden,F=()=>P=document.hidden;document.addEventListener(`visibilitychange`,F),T.push(()=>document.removeEventListener(`visibilitychange`,F));let I=performance.now(),L=()=>{if(!N||P)return;let e=(performance.now()-I)*.001,t=g?g.scroll:window.scrollY,n=t-M;M=t;let r=d.utils.clamp(-1,1,(g&&Math.abs(g.velocity)>.01?g.velocity:n)/14);j+=(r-j)*.1;let i=window.innerWidth,a=window.innerHeight,o=_?_():null;for(let n=0;n<w.length;n++){let r=w[n];if(!r.ready||!r.inViewport||r.width===0||r.height===0){r.mesh.visible=!1;continue}let s=r.baseLeft,c=0;if(r.runwayEl){let e=t-r.docTop,n=e<0?-e:e>r.maxTravel?r.maxTravel-e:0;s=r.stageLeft+(o&&o.currentX||0),c=r.stageTop+n}else c=r.docTop-t;s+r.width<-140||s>i+140||c+r.height<-140||c>a+140?r.mesh.visible=!1:(r.mesh.visible=!0,r.mesh.scale.set(r.width,r.height,1),r.mesh.position.x=s+r.width/2-i/2,r.mesh.position.y=-(c+r.height/2-a/2),r.uniforms.uTime.value=e,r.uniforms.uScrollVelocity.value=j,r.uniforms.uHover.value+=(r.targetHover-r.uniforms.uHover.value)*.12)}v.render(b,x)};return d.ticker.add(L),{measure:D,setApertureUniforms:({zoom:e,clipInset:t})=>{let n=w.find(e=>e.isAperture);n&&(typeof e==`number`&&(n.uniforms.uZoom.value=e),t&&n.uniforms.uClipInset.value.set(t[0],t[1],t[2],t[3]))},setHorizontalCardPan:(e,t)=>{let n=w.filter(e=>e.isHorizontal);n[e]&&(n[e].uniforms.uPan.value.x=t)},getStats:()=>({tier:2,style:`travertine-2d-silk-planes`,hasContext:!!v.getContext(),dpr:v.getPixelRatio(),planeCount:w.length,visiblePlanes:w.filter(e=>e.mesh.visible).length}),destroy:()=>{N=!1,d.ticker.remove(L),T.forEach(e=>e()),w.forEach(e=>{e.el.style.opacity=`1`,e.uniforms.uTexture.value?.dispose?.(),e.mat.dispose()}),S.dispose(),v.dispose()}}}export{h as initMediaWebGL};