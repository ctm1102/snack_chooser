/* Live DOM optical lens. Mirror only content behind sticky header, then apply
   a generated two-axis refraction field to that entire rasterized layer.
   The interactive original header is kept sharp and above it. */
(() => {
  const header=document.querySelector(".gh-header"), main=document.querySelector(".gh-main-container");
  if(!header||!main||!window.SVGElement)return;
  const reduced=matchMedia("(prefers-reduced-transparency: reduce)"), motion=matchMedia("(prefers-reduced-motion: reduce)");
  if(reduced.matches)return;
  const NS="http://www.w3.org/2000/svg", XL="http://www.w3.org/1999/xlink";
  const svg=document.createElementNS(NS,"svg");
  svg.setAttribute("width","0");svg.setAttribute("height","0");svg.setAttribute("aria-hidden","true");
  svg.style.cssText="position:absolute;pointer-events:none;overflow:hidden";
  const def=document.createElementNS(NS,"defs"), f=document.createElementNS(NS,"filter");
  f.id="snack-liquid-refraction";f.setAttribute("filterUnits","userSpaceOnUse");f.setAttribute("primitiveUnits","userSpaceOnUse");
  f.setAttribute("color-interpolation-filters","sRGB");
  const image=document.createElementNS(NS,"feImage"); image.setAttribute("result","map");image.setAttribute("preserveAspectRatio","none");
  const displacement=document.createElementNS(NS,"feDisplacementMap");displacement.setAttribute("in","SourceGraphic");displacement.setAttribute("in2","map");
  displacement.setAttribute("scale","110");displacement.setAttribute("xChannelSelector","R");displacement.setAttribute("yChannelSelector","G");
  f.append(image,displacement);def.append(f);svg.append(def);document.body.append(svg);
  const viewport=document.createElement("div");viewport.className="glass-lens-viewport";viewport.setAttribute("aria-hidden","true");viewport.inert=true;
  const field=document.createElement("div");field.className="glass-lens-field";
  const bg=document.createElement("canvas");bg.className="glass-lens-backdrop";const ctx=bg.getContext("2d",{alpha:false});
  if(!ctx){svg.remove();return;}
  const reflection=document.createElement("div");reflection.className="glass-lens-reflection";reflection.setAttribute("aria-hidden","true");
  field.append(bg);viewport.append(field,reflection);header.prepend(viewport);
  const controls=".gh-theme-button,.gh-account-trigger,.gh-search-toggle,.gh-btn-signup,#snack-search";
  const map=document.createElement("canvas"), mapCtx=map.getContext("2d");
  if(!mapCtx){viewport.remove();svg.remove();return;}
  const PAD=56;let copy=null,rebuild=true,frame=0,last=0,mapKey="",W=0,H=0;
  function mirror(){
    const next=main.cloneNode(true);
    next.classList.add("glass-lens-copy");next.setAttribute("aria-hidden","true");next.inert=true;
    next.querySelectorAll("[id]").forEach(el=>el.removeAttribute("id"));
    next.querySelectorAll("button,input,a,textarea,select").forEach(el=>{el.tabIndex=-1;el.removeAttribute("onclick");el.removeAttribute("href");});
    if(copy)copy.remove();field.append(next);copy=next;rebuild=false;
  }
  // Rounded rectangular optical surface: derive the surface normal from its
  // signed-distance field and refract by the increasing slope near its rim.
  function bend(px,py,b,strength){
    const x=px-b.x-b.w/2,y=py-b.y-b.h/2,hw=b.w/2,hh=b.h/2;
    const r=Math.min(b.r,hw,hh),qx=Math.abs(x)-hw+r,qy=Math.abs(y)-hh+r;
    const ox=Math.max(qx,0),oy=Math.max(qy,0),len=Math.hypot(ox,oy);
    const d=len+Math.min(Math.max(qx,qy),0)-r;
    if(d>0)return [0,0];
    const nx=len>0.001?ox/len*Math.sign(x):qx>qy?Math.sign(x):0;
    const ny=len>0.001?oy/len*Math.sign(y):qy>=qx?Math.sign(y):0;
    const band=Math.min(26,hh*.95),edge=1-Math.min(1,-d/band);
    const slope=Math.pow(edge,1.35);
    // Center has a little magnification; outer bevel has the strongest bend.
    return [-nx*strength*slope-x*.016,-ny*strength*slope-y*.055];
  }
  function makeMap(box){
    const childRects=Array.from(header.querySelectorAll(controls)).map(el=>{
      if(el.closest(".glass-lens-viewport"))return null;
      const b=el.getBoundingClientRect();if(b.width<3||b.height<3)return null;
      if(b.bottom<box.top||b.top>box.bottom)return null;
      return {x:b.left-box.left+PAD,y:b.top-box.top+PAD,w:b.width,h:b.height,r:Math.min(b.height/2,parseFloat(getComputedStyle(el).borderRadius)||20)};
    }).filter(Boolean);
    const key=[W,H,...childRects.flatMap(b=>[Math.round(b.x),Math.round(b.y),Math.round(b.w),Math.round(b.h)])].join(",");
    if(key===mapKey)return;mapKey=key;
    map.width=W;map.height=H;
    const values=mapCtx.createImageData(W,H),p=values.data;
    const body={x:PAD,y:PAD,w:box.width,h:box.height,r:Math.min(box.height/2,parseFloat(getComputedStyle(header).borderRadius)||32)};
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){
      let [dx,dy]=bend(x+.5,y+.5,body,38);
      for(const b of childRects){if(x<b.x||x>b.x+b.w||y<b.y||y>b.y+b.h)continue;const z=bend(x+.5,y+.5,b,17);dx+=z[0];dy+=z[1];}
      const i=(y*W+x)*4;p[i]=Math.max(0,Math.min(255,Math.round(127.5+dx*255/110)));p[i+1]=Math.max(0,Math.min(255,Math.round(127.5+dy*255/110)));p[i+2]=128;p[i+3]=255;
    }
    mapCtx.putImageData(values,0,0);
    ["x","y","width","height"].forEach((k,i)=>{const v=[0,0,W,H][i];f.setAttribute(k,v);image.setAttribute(k,v);});
    const url=map.toDataURL("image/png");image.setAttribute("href",url);image.setAttributeNS(XL,"xlink:href",url);
    field.style.filter="url(#snack-liquid-refraction)";
  }
  function draw(t){
    frame=0;if(document.hidden)return;
    if(reduced.matches){header.classList.remove("lens-ready");return;}
    if(!motion.matches&&t-last<32){frame=requestAnimationFrame(draw);return;}last=t;
    const r=viewport.getBoundingClientRect(),source=main.getBoundingClientRect();
    if(!r.width||!r.height){frame=requestAnimationFrame(draw);return;}
    const x=r.left-PAD,y=r.top-PAD,nw=Math.ceil(r.width+2*PAD),nh=Math.ceil(r.height+2*PAD);
    if(W!==nw||H!==nh){W=nw;H=nh;field.style.cssText+=";left:"+(-PAD)+"px;top:"+(-PAD)+"px;width:"+W+"px;height:"+H+"px";bg.width=W;bg.height=H;mapKey="";}
    if(rebuild||!copy)mirror();
    copy.style.width=source.width+"px";copy.style.left=(source.left-x)+"px";copy.style.top=(source.top-y)+"px";
    // Use the real procedural background when available; a local gradient
    // keeps the mirror opaque if WebGL is disabled.
    const dark=document.body.classList.contains("dark");
    const gradient=ctx.createLinearGradient(-x,-y,innerWidth-x,innerHeight-y);
    gradient.addColorStop(0,dark?"#3f2a26":"#fff8e9");gradient.addColorStop(.5,dark?"#462f29":"#ffdbad");gradient.addColorStop(1,dark?"#3c2535":"#f8c6c0");
    ctx.fillStyle=gradient;ctx.fillRect(0,0,W,H);
    const scene=document.getElementById("liquid-optics");
    if(scene&&document.body.classList.contains("liquid-live")&&scene.width>0){
      const cr=scene.getBoundingClientRect();
      try{ctx.drawImage(scene,cr.left-x,cr.top-y,cr.width,cr.height);}catch{}
    }
    // Very light tint to keep labels readable, not an opaque frost.
    ctx.fillStyle=dark?"rgba(30,20,19,.12)":"rgba(255,252,244,.14)";ctx.fillRect(0,0,W,H);
    makeMap(r);
    if(!header.classList.contains("lens-ready"))header.classList.add("lens-ready");
    if(!motion.matches)frame=requestAnimationFrame(draw);
  }
  function schedule(){if(!frame&&!document.hidden)frame=requestAnimationFrame(draw);}
  new MutationObserver(()=>{rebuild=true;schedule();}).observe(main,{subtree:true,childList:true,attributes:true,characterData:true});
  new MutationObserver(schedule).observe(document.body,{attributes:true,attributeFilter:["class"]});
  window.addEventListener("scroll",schedule,{passive:true});window.addEventListener("resize",schedule,{passive:true});document.addEventListener("visibilitychange",schedule);
  motion.addEventListener?.("change",schedule);reduced.addEventListener?.("change",schedule);
  schedule();
})();
