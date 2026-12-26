/* Rounded optical surfaces for live DOM in Chromium. All lengths in CSS pixels. */
(() => {
  'use strict';
  const ns = 'http://www.w3.org/2000/svg';
  const elem = (tag, attrs) => {
    const e = document.createElementNS(ns, tag);
    for (const [key,value] of Object.entries(attrs)) e.setAttribute(key,value);
    return e;
  };
  const clamp = (x,a=0,b=1) => Math.min(b,Math.max(a,x));
  /* Probe only a generated 13 x 13 SVG with a known displacement. The test has
     no external resources. A fractional result, blocked image or unexpected
     colour leaves the standard map intact. */
  async function detectSteps(){
   try{
     const cells=[];
     for(let y=2;y<=5;y++)for(let x=7;x<=10;x++){
        cells.push('<rect x="'+x+'" y="'+y+'" width="1" height="1" fill="rgb('+(x*20)+','+(y*20)+',60)"/>');
     }
     const svg='<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13">'+
      '<filter id="s" filterUnits="userSpaceOnUse" x="0" y="0" width="13" height="13" color-interpolation-filters="sRGB">'+
      '<feFlood flood-color="#c03f00" result="offset"/><feDisplacementMap in="SourceGraphic" in2="offset" scale="10" xChannelSelector="R" yChannelSelector="G"/></filter>'+
      '<g filter="url(#s)" shape-rendering="crispEdges"><rect width="13" height="13"/>'+cells.join('')+'</g></svg>';
     const image=new Image();
     image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
     await image.decode();
     const c=document.createElement('canvas');c.width=c.height=13;
     const p=c.getContext('2d',{willReadFrequently:true});
     p.drawImage(image,0,0);
     const [red,green,blue,alpha]=p.getImageData(6,6,1,1).data;
     if(Math.abs(blue-60)>2||alpha<253||Math.abs(green-80)>2)return '';
     if(Math.abs(red-160)<3)return 'truncate';
     // Do not correct the asymmetric case here. Its benefit changes with
     // fractional placement of the specimen in the page's grid.
   }catch{}
   return '';
  }
  // A single local probe is shared by the three known-image surfaces.
  // Ordinary backdrop filters never request a pixel read.
  let measuredSteps;

  // A 1D height field is revolved around the inset rounded rectangle.
  // The observer looks straight down. Inside the optic the ray walks toward
  // the centre by tan(incidence - transmission) per unit of thickness.
  function profile(t, p=2.5, eta=1.48, base=1.2) {
    if (t>=1) return 0;
    const u=1-clamp(t);
    const h=Math.pow(1-u**p,1/p);
    const angle=Math.atan2(u**(p-1),h**(p-1));
    return (base+h)*Math.tan(angle-Math.asin(Math.sin(angle)/eta));
  }
  function geometry(w,h,opts) {
    const {radius:top,lower:bottom}=opts;
    const width=Math.min(top,bottom,opts.band);
    // Meet only in the straight part of the side walls. A tall arch can
    // have a crown deeper than half the physical height.
    const seam=(top+h-bottom)/2;
    const strength=opts.strength??1;
    const lut=new Float32Array(1025);
    let peak=0;
    for(let i=0;i<=1024;i++){
      const t=i/1024;
      lut[i]=strength*width*profile(t,opts.p,opts.eta,opts.base);
      peak=Math.max(peak,lut[i]);
    }
    const sample=(x,y,out)=>{
      const above=y<seam,r=above?top:bottom;
      const X=x-w/2;
      const dx=Math.abs(X)-(w/2-r),dy=r-(above?y:h-y);
      const nx=Math.max(0,dx), ny=Math.max(0,dy);
      const len=Math.sqrt(nx*nx+ny*ny);
      const d=r-len-Math.min(Math.max(dx,dy),0);
      const k=clamp(d/width)*1024, j=Math.min(k|0,1023);
      const m=lut[j]+(lut[j+1]-lut[j])*(k-j);
      out[0]=-Math.sign(X)*m*(len?nx/len:Number(dx>=dy));
      out[1]=(above?1:-1)*m*(len?ny/len:Number(dy>dx));
      out[2]=d;
    };
    return {w,h,width,sample,peak};
  }
  function map(g,density=1,neutral=false,steps='',unit=1) {
    const canvas=document.createElement('canvas');
    const w=canvas.width=Math.max(1,Math.round(g.w*density));
    const h=canvas.height=Math.max(1,Math.round(g.h*density));
    const ctx=canvas.getContext('2d');
    const pixels=ctx.createImageData(w,h), bytes=pixels.data;
    const v=[0,0,0], gain=126/Math.max(.01,g.peak+(steps?unit:0));
    // Some software rasterizers truncate a signed offset instead of rounding
    // to nearest. Compensate only on a measured path, in device pixels.
    const encode=steps
      ? v=>127.5+gain*(v+clamp(v,-.5*unit,.5*unit))
      : v=>128+gain*v;
    for(let y=0;y<h;y++){
      for(let x=0;x<w;x++){
        g.sample((x+.5)*g.w/w,(y+.5)*g.h/h,v);
        const i=4*(w*y+x);
        bytes[i]=encode(v[0]);
        if(neutral){
          // For a wide-gamut display, a red/green image may be colour-converted
          // on its way through the compositor. Encode X as gray and Y as alpha.
          bytes[i+1]=bytes[i+2]=bytes[i];
          bytes[i+3]=encode(v[1]);
        }else{
          bytes[i+1]=encode(v[1]);
          bytes[i+2]=128;
          bytes[i+3]=255;
        }
      }
    }
    ctx.putImageData(pixels,0,0);
    return {href:canvas.toDataURL(),scale:255/gain};
  }

  // An opt-in compositor for small round controls. No screen capture, canvas
  // readback of the page, per-frame observer or network request.
  const registry=new Map(), mounts=new WeakMap();
  const reduced=matchMedia('(prefers-reduced-transparency: reduce)');
  const forced=matchMedia('(forced-colors: active)');
  const contrast=matchMedia('(prefers-contrast: more)');
  const extended=matchMedia('(color-gamut: p3)');
  const token='prism-'+Math.random().toString(36).slice(2,9)+'-';
  const layer=elem('svg',{'aria-hidden':'true',width:0,height:0,focusable:'false',style:'position:absolute;inset:0;overflow:hidden;pointer-events:none'});
  const defs=elem('defs',{});layer.append(defs);
  let serial=0,pixels=0,created=0,hits=0;
  const allowed=CSS.supports('backdrop-filter','url(#test)')&&
    (/\b(?:Chrome|Chromium|HeadlessChrome)\//.test(navigator.userAgent)&&!/iP(?:ad|hone|od)/.test(navigator.userAgent));
  const opaque=()=>reduced.matches||forced.matches||contrast.matches;
  const num=(value,def,min,max)=>clamp(Number.isFinite(value)?value:def,min,max);
  const rounded=a=>Math.round(a*64)/64;

  function build(spec) {
    const {w,h,density,fringe}=spec;
    const g=geometry(w,h,spec), texture=map(g,density,spec.neutral,spec.steps,spec.unit);
    if(texture.href==='data:,')throw Error('Insufficient canvas storage');
    const id=token+(++serial);
    const fx=elem('filter',{id,filterUnits:'userSpaceOnUse',primitiveUnits:'userSpaceOnUse',
      x:0,y:0,width:w,height:h,'color-interpolation-filters':'sRGB'});
    fx.append(elem('feImage',{href:texture.href,x:0,y:0,width:w,height:h,
      result:'map',preserveAspectRatio:'none'}));
    const bend=(factor,result)=>fx.append(elem('feDisplacementMap',{
      in:'SourceGraphic',in2:'map',xChannelSelector:'R',yChannelSelector:spec.neutral?'A':'G',
      scale:texture.scale*factor,result}));
    if(fringe>0){
      // The alpha of each channel comes from the displaced source. The
      // foreground label is never included in this filter graph.
      for(let i=0;i<3;i++){
        bend(1+(1-i)*fringe,'offset'+i);
        const matrix=new Array(20).fill(0);matrix[i*6]=matrix[18]=1;
        fx.append(elem('feColorMatrix',{in:'offset'+i,type:'matrix',values:matrix.join(' '),result:'channel'+i}));
      }
      fx.append(elem('feBlend',{in:'channel0',in2:'channel1',mode:'screen',result:'rg'}));
      fx.append(elem('feBlend',{in:'rg',in2:'channel2',mode:'screen'}));
    }else bend(1,'lens');
    if(!layer.isConnected)document.body.append(layer);
    defs.append(fx);created++;
    return {fx,id,cost:Math.ceil(w*density)*Math.ceil(h*density),users:0};
  }
  function trim(){
    for(const [key,value] of registry){
      if(registry.size<=16&&pixels<=550000)break;
      if(!value.users){registry.delete(key);pixels-=value.cost;value.fx.remove()}
    }
  }
  function flush(){
    for(const [key,value] of registry)if(!value.users){
      registry.delete(key);pixels-=value.cost;value.fx.remove();
    }
    if(!registry.size)layer.remove();
  }
  function reserve(key,options){
    let value=registry.get(key);
    if(value){registry.delete(key);hits++}
    else{value=build(options);pixels+=value.cost}
    registry.set(key,value);value.users++;trim();
    return value;
  }
  function nestedControl(el) {
    for(let a=el.parentElement;a&&a!==document.documentElement;a=a.parentElement){
      const s=getComputedStyle(a);
      if(+s.opacity<1||s.filter!=='none'||s.clipPath!=='none'||s.mixBlendMode!=='normal'||
        s.maskImage&&s.maskImage!=='none'||s.backdropFilter&&s.backdropFilter!=='none'||
        /(?:^|,\s*)(?:opacity|filter|mask|clip-path|backdrop-filter|mix-blend-mode)\b/.test(s.willChange))return true;
    }
    return false;
  }
  function radiiOf(style,w,h,options){
    // CSS scales all four radii by the same factor if adjacent corners
    // overlap. Independent clamping distorts the foot of narrow arches.
    let top,bottom;
    if(options.radius===undefined){
      const read=pos=>{
        const pair=style['border'+pos+'Radius'].split(' ');
        const size=(v,base)=>/^[\d.]+(?:px|%)$/.test(v)?parseFloat(v)*(v.endsWith('%')?base/100:1):NaN;
        const x=size(pair[0],w),y=size(pair[1]||pair[0],h);
        return Math.abs(x-y)<=.1?x:NaN;
      };
      top=read('TopLeft');bottom=read('BottomLeft');
      if(!(Math.abs(top-read('TopRight'))<=.1&&Math.abs(bottom-read('BottomRight'))<=.1))return [];
    }else{
      top=options.radius;
      bottom=options.lower??top;
    }
    if(!Number.isFinite(top)||!Number.isFinite(bottom)||Math.min(top,bottom)<=0)return [];
    const scale=Math.min(1,w/(2*top),w/(2*bottom),h/(top+bottom));
    return [rounded(top*scale),rounded(bottom*scale)];
  }
  function attach(el,options={}){
    if(!el||el.nodeType!==1)throw TypeError('Prism.attach requires an element');
    const existing=mounts.get(el);
    if(existing){existing.set(options);return existing}
    let opt={...options},active=null,current='',timer=0,destroyed=false;
    let visible=options.observeVisibility===false||!('IntersectionObserver' in window),width=0,height=0;
    const put=v=>{if(el.dataset.prismState!==v)el.dataset.prismState=v};
    function release(status){
      el.style.removeProperty('--prism-warp');
      if(active){active.users--;active=null;current='';trim()}
      if(status)put(status);
    }
    let resolution;
    function watchScale(){
      resolution=matchMedia('(resolution: '+(window.devicePixelRatio||1)+'dppx)');
      resolution.addEventListener('change',scaleChanged,{once:true});
    }
    function scaleChanged(){
      if(!destroyed){watchScale();render()}
    }
    function render(){
      clearTimeout(timer);timer=0;
      if(destroyed)return;
      if(!el.isConnected){destroy();return}
      if(opaque()||opt.mode==='solid')return release('solid');
      if(!visible)return release('idle');
      if(opt.mode==='blur'||(!allowed&&opt.mode!=='force'))return release('blur');
      if(opt.wideGamut==='blur'&&extended.matches)return release('gamut');
      const w=rounded(width||el.offsetWidth),h=rounded(height||el.offsetHeight);
      if(w<6||h<6||w*h>190000||Math.max(w,h)>1280)return release('size');
      const style=getComputedStyle(el);
      const [radius,lower]=radiiOf(style,w,h,opt);
      if(!(radius>=1&&lower>=1))return release('shape');
      if(!opt.allowNested&&nestedControl(el))return release('parent');
      const density=num(opt.density,1,.5,Math.min(2,Math.sqrt(215000/(w*h))));
      const short=Math.min(w,h);
      const limit=Math.min(40,radius,lower,short*num(opt.maxBandRatio,.5,.1,.5));
      if(!allowed&&opt.mode==='force'&&opt.steps===undefined){
        opt.steps='';
        (measuredSteps??=detectSteps()).then(steps=>{
          if(destroyed||!steps||opt.mode!=='force'||opt.steps)return;
          opt.steps=steps;watchScale();render();
        });
      }
      const steps=opt.steps==='truncate'?'truncate':'';
      const spec={w,h,radius,lower,density,neutral:extended.matches||opt.encoding==='gray',
        steps,unit:steps?1/(window.devicePixelRatio||1):1,
        band:num(opt.band,Math.min(22,.29*short),.5,limit),
        strength:num(opt.strength,.85,0,1.8),p:num(opt.p,2.5,1.2,5),
        base:num(opt.base,1.2,0,2),eta:num(opt.eta,1.48,1,2),fringe:num(opt.fringe,0,0,.1)};
      if(spec.strength===0||spec.eta===1)return release('blur');
      const key=JSON.stringify(spec);
      if(current===key)return;
      try{
        const next=reserve(key,spec);
        if(active)active.users--;
        active=next;current=key;trim();
        el.style.setProperty('--prism-warp','url("#'+active.id+'")');put('lens');
      }catch(_){release('blur')}
    }
    const ro='ResizeObserver' in window?new ResizeObserver(([entry])=>{
      const box=entry.borderBoxSize?.[0];
      const vertical=box&&getComputedStyle(el).writingMode.startsWith('vertical');
      const w=box?(vertical?box.blockSize:box.inlineSize):el.offsetWidth;
      const h=box?(vertical?box.inlineSize:box.blockSize):el.offsetHeight;
      if(width===w&&height===h)return;
      const first=!width&&!height;
      width=w;height=h;
      if(first||!visible){render();return}
      // Don't stretch a stale map in a size transition. A moving transform,
      // which does not change layout dimensions, never enters this branch.
      release('resizing');clearTimeout(timer);timer=setTimeout(render,72);
    }):null;
    ro?.observe(el,{box:'border-box'});
    const io='IntersectionObserver' in window&&options.observeVisibility!==false?new IntersectionObserver(entries=>{
      // A resize can queue both an exit and an entry before the main thread
      // runs this callback. This observer owns exactly one element.
      visible=entries[entries.length-1].isIntersecting;render();
    },{rootMargin:'64px'}):null;
    io?.observe(el);
    const settings=[forced,reduced,contrast,extended];
    settings.forEach(m=>m.addEventListener?.('change',render));
    function destroy(){
      if(destroyed)return;
      destroyed=true;clearTimeout(timer);ro?.disconnect();io?.disconnect();
      resolution?.removeEventListener('change',scaleChanged);
      settings.forEach(m=>m.removeEventListener?.('change',render));
      release();delete el.dataset.prismState;mounts.delete(el);
    }
    const handle={set(patch){opt={...opt,...patch};render()},refresh:render,destroy,
      get state(){return el.dataset.prismState||'detached'}};
    mounts.set(el,handle);render();
    return handle;
  }
  window.PrismGlass=Object.freeze({attach,flush,backdrop:allowed,stats:()=>({created,hits,maps:registry.size,pixels,
    attached:[...registry.values()].reduce((n,v)=>n+v.users,0)})});
})();
