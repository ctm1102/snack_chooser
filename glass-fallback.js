/* CPU optical renderer for browsers where WebGL is disabled/unavailable.
   Draw a moving procedural scene, then sample it through rounded lenses.
   No SVG filters, WebGL, third-party library or readback of private content. */
(() => {
  const motion=matchMedia("(prefers-reduced-motion: reduce)"), transparency=matchMedia("(prefers-reduced-transparency: reduce)");
  if(transparency.matches)return;
  let startTimer=0;
  function start(){
    if(document.body.classList.contains("liquid-live")||document.getElementById("liquid-optics"))return;
    const output=document.createElement("canvas"),base=document.createElement("canvas");
    output.id="liquid-optics";output.setAttribute("aria-hidden","true");document.body.prepend(output);
    const ctx=output.getContext("2d",{alpha:false}),src=base.getContext("2d",{alpha:false});
    if(!ctx||!src){output.remove();return;}
    let rects=[],dirty=true,frame=0,last=-100,w=0,h=0,ratio=1,px=.5,py=.5;
    function invalidate(){dirty=true;if(!frame&&!document.hidden)frame=requestAnimationFrame(draw);}
    function collect(){
      const sel="body > main button,body > main .gh-chip,body > main .allergy-chip,body > main .gh-card,body > main .gh-tabs,body > main .gh-result-card,body > main .gh-snack-item,.gh-header,.gh-header button,.gh-logo,#snack-search,.gh-modal-box,.gh-modal button,.gh-modal .allergy-chip";
      rects=[...new Set(document.querySelectorAll(sel))].filter(el=>!el.closest(".glass-lens-viewport")).map(el=>({el,b:el.getBoundingClientRect()})).filter(({el,b})=>b.width>2&&b.height>2&&b.right>0&&b.left<w&&b.bottom>0&&b.top<h&&getComputedStyle(el).visibility!=="hidden").map(({el,b})=>({x:b.left,y:b.top,w:b.width,h:b.height,r:parseFloat(getComputedStyle(el).borderTopLeftRadius)||16})).sort((a,b)=>b.w*b.h-a.w*a.h);
    }
    function orb(x,y,r,color){const g=src.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,color.replace(/,[^,]+\)$/,",0)"));src.fillStyle=g;src.fillRect(0,0,w,h);}
    function capsule(c,x,y,ww,hh,r){r=Math.min(r,ww/2,hh/2);c.beginPath();c.moveTo(x+r,y);c.arcTo(x+ww,y,x+ww,y+hh,r);c.arcTo(x+ww,y+hh,x,y+hh,r);c.arcTo(x,y+hh,x,y,r);c.arcTo(x,y,x+ww,y,r);c.closePath();}
    function scene(t,dark){
      src.setTransform(ratio,0,0,ratio,0,0);src.fillStyle=dark?"#302326":"#fff6e8";src.fillRect(0,0,w,h);
      let L=Math.max(w,h);
      orb(w*(.15+.14*Math.sin(t*.35)+(px-.5)*.12),h*(.3+.09*Math.cos(t*.3)),L*.75,dark?"rgba(132,62,32,.9)":"rgba(255,182,111,.91)");
      orb(w*(.8+.1*Math.cos(t*.3)),h*(.4+.15*Math.sin(t*.24)+(py-.5)*.12),L*.62,dark?"rgba(104,48,87,.8)":"rgba(252,174,190,.86)");
      orb(w*.42,h*.95,L*.55,dark?"rgba(129,80,32,.83)":"rgba(255,221,140,.87)");
      src.lineWidth=10;src.shadowBlur=22*ratio;src.shadowColor=dark?"rgba(230,159,110,.28)":"rgba(255,255,242,.73)";src.strokeStyle=dark?"rgba(230,159,110,.10)":"rgba(255,255,242,.19)";src.beginPath();
      for(let i=0;i<=30;i++){let x=w*i/30,y=h*(.47+.17*Math.sin(i/30*5+t*.43));if(i)src.lineTo(x,y);else src.moveTo(x,y);}src.stroke();src.shadowBlur=0;
    }
    function lens(b,t,dark){
      const {x,y,w:ww,h:hh,r}=b;ctx.save();capsule(ctx,x,y,ww,hh,r);ctx.clip();
      // Banded lens sampling: non-linear displacement increases at the rim.
      const bands=Math.max(9,Math.min(20,Math.ceil(hh/4)));
      for(let i=0;i<bands;i++){
        const band=hh/bands,yy=y+i*band,v=(i+.5)/bands*2-1,edge=Math.pow(Math.abs(v),1.7);
        const shift=-Math.sign(v)*edge*Math.min(16,hh*.23),scale=1+edge*.063;
        const x0=x+(ww-ww/scale)/2,sy=yy+shift;
        const sx=Math.max(0,x0),sy0=Math.max(0,sy),sw=Math.min(w-sx,ww/scale),sh=Math.min(h-sy0,band+1);
        if(sw>0&&sh>0)ctx.drawImage(base,sx*ratio,sy0*ratio,sw*ratio,sh*ratio,x+(sx-x0)*scale,yy+Math.max(0,-sy),sw*scale,sh);
      }
      const g=ctx.createLinearGradient(x,y,x+ww,y+hh);
      g.addColorStop(0,dark?"rgba(220,231,255,.21)":"rgba(255,255,255,.46)");g.addColorStop(.46,"rgba(255,255,255,0)");g.addColorStop(1,dark?"rgba(0,0,0,.24)":"rgba(68,80,98,.13)");
      ctx.strokeStyle=g;ctx.lineWidth=2;capsule(ctx,x+1,y+1,Math.max(1,ww-2),Math.max(1,hh-2),r);ctx.stroke();ctx.restore();
    }
    function draw(now){
      frame=0;if(document.hidden)return;
      if(transparency.matches){document.body.classList.remove("liquid-live");return;}
      if(!dirty&&!motion.matches&&now-last<54){frame=requestAnimationFrame(draw);return;}last=now;
      const nw=output.clientWidth,nh=output.clientHeight;if(!nw||!nh)return;
      if(nw!==w||nh!==h){w=nw;h=nh;ratio=Math.min(1,Math.sqrt(350000/(w*h)));output.width=base.width=Math.ceil(w*ratio);output.height=base.height=Math.ceil(h*ratio);dirty=true;}
      if(dirty){collect();dirty=false;}
      const t=motion.matches?0:now*.001,dark=document.body.classList.contains("dark");
      scene(t,dark);ctx.setTransform(ratio,0,0,ratio,0,0);ctx.drawImage(base,0,0,w,h);rects.forEach(b=>lens(b,t,dark));
      if(!document.body.classList.contains("liquid-cpu"))document.body.classList.add("liquid-live","liquid-cpu");
      if(!motion.matches)frame=requestAnimationFrame(draw);
    }
    window.addEventListener("scroll",invalidate,{passive:true});window.addEventListener("resize",invalidate,{passive:true});
    window.addEventListener("pointermove",e=>{px=e.clientX/Math.max(1,w);py=e.clientY/Math.max(1,h);},{passive:true});
    document.addEventListener("visibilitychange",invalidate);
    motion.addEventListener?.("change",invalidate);transparency.addEventListener?.("change",invalidate);
    new MutationObserver(records=>{if(records.some(r=>r.target!==output&&!r.target.closest?.(".glass-lens-viewport")))invalidate();}).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:["class","style","hidden"]});
    invalidate();
  }
  // The GPU renderer starts first; only take over if its canvas is absent.
  startTimer=setTimeout(start,200);
  setInterval(()=>{if(!document.hidden&&!document.body.classList.contains("liquid-live")&&!document.getElementById("liquid-optics"))start();},2000);
})();
