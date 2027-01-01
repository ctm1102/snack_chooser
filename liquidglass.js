/* GPU-rendered animated optical background. Native DOM remains accessible. */
(() => {
  const motion=matchMedia("(prefers-reduced-motion: reduce)");
  const transparency=matchMedia("(prefers-reduced-transparency: reduce)");
  if(transparency.matches) return;
  const canvas=document.createElement("canvas");
  canvas.id="liquid-optics"; canvas.setAttribute("aria-hidden","true");
  document.body.prepend(canvas);
  const gl=canvas.getContext("webgl",{alpha:false,preserveDrawingBuffer:true,antialias:false,depth:false,stencil:false,powerPreference:"low-power"});
  if(!gl || !gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER,gl.HIGH_FLOAT).precision){canvas.remove();return;}
  const limit=Math.min(64,Math.floor((gl.getParameter(gl.MAX_FRAGMENT_UNIFORM_VECTORS)-10)/2));
  if(limit<4){canvas.remove();return;}
  const vertex="attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}";
  const fragment="precision highp float;\n#define N "+limit+"\n"+[
    "uniform vec2 res,pixels,mouse; uniform float tm,dark; uniform int num;",
    "uniform vec4 rect[N]; uniform vec2 meta[N];",
    "float blob(vec2 p,vec2 c,vec2 s){vec2 d=(p-c)/s;return exp(-1.7*dot(d,d));}",
    "vec3 scene(vec2 p){",
    " vec2 uv=p/res+(mouse-.5)*.07;",
    " vec3 c=mix(vec3(.965,.970,.978),vec3(.095,.105,.13),dark);",
    " c=mix(c,mix(vec3(.79,.85,.93),vec3(.17,.22,.30),dark),.66*blob(uv,vec2(.13+.14*sin(tm*.25),.24+.12*cos(tm*.22)),vec2(.49,.44)));",
    " c=mix(c,mix(vec3(.92,.89,.86),vec3(.22,.19,.22),dark),.60*blob(uv,vec2(.83+.12*cos(tm*.22),.3+.14*sin(tm*.26)),vec2(.5,.47)));",
    " c=mix(c,mix(vec3(.88,.92,.96),vec3(.15,.22,.27),dark),.40*blob(uv,vec2(.4+.2*cos(tm*.18),.84),vec2(.48,.41)));",
    " float w=uv.y-.47-.19*sin(uv.x*5.+tm*.28)-.06*cos(uv.x*10.-tm*.24);",
    " c=mix(c,mix(vec3(1.,1.,1.),vec3(.31,.35,.42),dark),.20*exp(-abs(w)*25.));",
    " float w2=uv.y-.77-.12*cos(uv.x*6.-tm*.23);",
    " return mix(c,mix(vec3(.93,.95,.98),vec3(.21,.25,.31),dark),.17*exp(-abs(w2)*19.));",
    "}",
    "void main(){",
    " vec2 p=vec2(gl_FragCoord.x/pixels.x,1.-gl_FragCoord.y/pixels.y)*res;",
    " vec3 c=scene(p);",
    " for(int i=0;i<N;i++){",
    "  if(i>=num)break;",
    "  vec4 b=rect[i];vec2 h=b.zw*.5;vec2 v=p-b.xy-h;",
    "  if(abs(v.x)>h.x+.5||abs(v.y)>h.y+.5)continue;",
    "  float r=clamp(meta[i].x,2.,min(h.x,h.y));vec2 q=abs(v)-h+r;vec2 o=max(q,vec2(0.));",
    "  float d=length(o)+min(max(q.x,q.y),0.)-r;",
    "  if(d>.5)continue;",
    "  vec2 n=length(o)>.001?normalize(o)*sign(v):(q.x>q.y?vec2(sign(v.x),0.):vec2(0.,sign(v.y)));",
    "  float band=min(25.,min(h.x,h.y)*.9);float edge=1.-clamp(-d/band,0.,1.);",
    "  float s=pow(edge,1.55);",
    "  vec2 rp=p-n*s*band*1.92*(1.+.12*sin(tm*1.1+v.x*.015+v.y*.02))-v*.029;",
    "  vec2 ca=n*s*1.15;vec3 g=scene(rp);g.r=scene(rp+ca).r;g.b=scene(rp-ca).b;",
    "  float up=max(0.,dot(n,normalize(vec2(-.45,-.9))));float down=max(0.,dot(n,normalize(vec2(.4,.9))));",
    "  float rim=exp(-abs(d)*.72);g=mix(g,mix(vec3(1.,1.,1.),vec3(.57,.62,.70),dark),rim*(.17+.38*up));",
    "  g*=1.-rim*down*.12;c=mix(c,g,1.-smoothstep(-.5,.5,d));",
    " }gl_FragColor=vec4(clamp(c,0.,1.),1.);",
    "}"
  ].join("\n");
  function shader(type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){console.warn("Liquid Glass:",gl.getShaderInfoLog(s));gl.deleteShader(s);return null;}return s;}
  const vs=shader(gl.VERTEX_SHADER,vertex),fs=shader(gl.FRAGMENT_SHADER,fragment);
  if(!vs||!fs){canvas.remove();return;}
  const program=gl.createProgram();gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);gl.deleteShader(vs);gl.deleteShader(fs);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)){canvas.remove();return;}
  gl.useProgram(program);
  const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]),gl.STATIC_DRAW);
  const a=gl.getAttribLocation(program,"a");gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
  const u={};["res","pixels","mouse","tm","dark","num","rect[0]","meta[0]"].forEach(k=>u[k]=gl.getUniformLocation(program,k));
  const rects=new Float32Array(limit*4),meta=new Float32Array(limit*2);
  const selectors=["button, [role=button], .gh-chip, .allergy-chip, .gh-logo, #snack-search", ".gh-modal-box,.gh-popover:not([hidden]),.gh-header,.gh-result-card,.gh-card,.gh-tabs,.gh-snack-item"];
  let w=0,h=0,frame=0,last=-100,dirty=true,scan=true,dead=false,els=[],mx=.5,my=.5,sx=.5,sy=.5;
  function invalidate(rebuild=false){dirty=true;scan=scan||rebuild;if(!frame&&!dead&&!document.hidden)frame=requestAnimationFrame(draw);}
  function draw(now){
    frame=0;if(dead||document.hidden)return;
    if(transparency.matches){document.body.classList.remove("liquid-live");return;}
    if(!dirty&&!motion.matches&&now-last<40){frame=requestAnimationFrame(draw);return;}
    last=now;dirty=false;
    const nw=Math.max(1,canvas.clientWidth),nh=Math.max(1,canvas.clientHeight);
    if(nw!==w||nh!==h){w=nw;h=nh;const ratio=Math.min(devicePixelRatio||1,1,Math.sqrt(520000/(w*h)));canvas.width=Math.max(1,Math.round(w*ratio));canvas.height=Math.max(1,Math.round(h*ratio));gl.viewport(0,0,canvas.width,canvas.height);}
    if(scan){els=[...new Set(selectors.flatMap(s=>Array.from(document.querySelectorAll(s)).filter(el=>!el.closest(".glass-lens-viewport"))))];scan=false;}
    let count=0; const visible=[];
    for(const el of els){
      if(count>=limit)break;
      if(!el.isConnected)continue;
      const r=el.getBoundingClientRect();
      if(r.width<2||r.height<2||r.bottom<=0||r.top>=h||r.right<=0||r.left>=w)continue;
      const style=getComputedStyle(el);if(style.visibility==="hidden"||style.display==="none")continue;
      visible.push({r,radius:parseFloat(style.borderTopLeftRadius)||14});count++;
    }
    visible.sort((a,b)=>b.r.width*b.r.height-a.r.width*a.r.height);visible.forEach(({r,radius},i)=>{rects.set([r.left,r.top,r.width,r.height],i*4);meta[i*2]=radius;});
    sx+=(mx-sx)*.09;sy+=(my-sy)*.09;
    gl.uniform2f(u.res,w,h);gl.uniform2f(u.pixels,canvas.width,canvas.height);
    gl.uniform2f(u.mouse,motion.matches ? .5 : sx,motion.matches ? .5 : sy);
    gl.uniform1f(u.tm,motion.matches?0:now*.001);gl.uniform1f(u.dark,document.body.classList.contains("dark")?1:0);gl.uniform1i(u.num,count);
    gl.uniform4fv(u["rect[0]"],rects);gl.uniform2fv(u["meta[0]"],meta);gl.drawArrays(gl.TRIANGLES,0,6);
    if(!document.body.classList.contains("liquid-live"))document.body.classList.add("liquid-live");
    if(!motion.matches)frame=requestAnimationFrame(draw);
  }
  window.addEventListener("pointermove",e=>{mx=e.clientX/Math.max(1,w);my=e.clientY/Math.max(1,h);},{passive:true});
  window.addEventListener("resize",()=>invalidate(true),{passive:true});window.addEventListener("scroll",()=>invalidate(),{passive:true});
  document.addEventListener("visibilitychange",()=>invalidate(true));
  motion.addEventListener?.("change",()=>invalidate(true));transparency.addEventListener?.("change",()=>invalidate(true));
  new MutationObserver(records=>{if(records.some(r=>r.target!==canvas&&!r.target.closest?.(".glass-lens-viewport")))invalidate(true);}).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:["class","style","hidden"]});
  canvas.addEventListener("webglcontextlost",e=>{e.preventDefault();dead=true;cancelAnimationFrame(frame);document.body.classList.remove("liquid-live");canvas.remove();});
  invalidate(true);
})();

