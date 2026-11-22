/* Drafting Icons — standalone, classic script, no dependencies. */
(function (global) {
  'use strict';
  const names = ['select','edit-points','move-view','rectangle','circle','triangle','revision-cloud','line','polyline','arrow','bent-line','freehand-line','pipe','belt-conveyor','text','callout','dimension','construction-line','undo','redo','snap','grid','axes','zero-point','measure','settings'];
  const labels = ['Select','Edit points','Move the view','Rectangle','Circle','Triangle','Revision cloud','Line','Polyline','Arrow','Bent line','Freehand line','Pipe','Belt conveyor','Text','Callout','Dimension','Construction line','Undo','Redo','Snap','Grid','Axes','Zero point','Measure','Settings'];
  const cache = new Map(), mounted = new Map();
  const sizeOf = name => names.indexOf(name) < 18 ? 20 : /^(undo|redo)$/.test(name) ? 18 : 16;

  // Drawing vocabulary: all coordinates below are in PHYSICAL pixels.
  // s() fits an axis to a pixel centre. u() scales a free curve control point.
  function kit(ctx, d, n, color) {
    const s = v => Math.round(v * d - .5) + .5, u = v => v * d;
    const path = (str, options = {}) => {
      const p = new Path2D(str);
      ctx.save(); ctx.lineWidth = 1; ctx.lineCap = options.round ? 'round' : 'butt';
      ctx.lineJoin = options.round ? 'round' : 'miter'; ctx.miterLimit = 3;
      ctx.strokeStyle = options.color || color; ctx.fillStyle = options.color || color;
      if (options.cut) { ctx.globalCompositeOperation = 'destination-out'; ctx.fill(p); ctx.globalCompositeOperation = 'source-over'; }
      if (options.fill) ctx.fill(p); else ctx.stroke(p);
      ctx.restore();
    };
    const line = (x1,y1,x2,y2,options) => path(`M${x1} ${y1}L${x2} ${y2}`,options);
    const rect = (x,y,w,h,cut = false) => path(`M${x} ${y}h${w}v${h}h${-w}Z`,{cut});
    const ring = (x,y,r) => path(`M${x+r} ${y}A${r} ${r} 0 1 0 ${x-r} ${y}A${r} ${r} 0 1 0 ${x+r} ${y}Z`);
    const dot = (x,y,r,colour = color) => path(`M${x+r} ${y}A${r} ${r} 0 1 0 ${x-r} ${y}A${r} ${r} 0 1 0 ${x+r} ${y}Z`,{fill:true,color:colour});
    return {ctx,d,n,s,u,path,line,rect,ring,dot,color};
  }

  // Public name -> drawing object. To add an icon, copy the simplest suitable row.
  const icons = {
    select(k) {
      const {s,path}=k;
      path(`M${s(5.5)} ${s(2.5)}V${s(15.5)}L${s(8.5)} ${s(12.5)}L${s(10.5)} ${s(16.5)}L${s(12.5)} ${s(15.5)}L${s(10.5)} ${s(11.5)}H${s(14.5)}Z`);
    },
    'edit-points'(k) {
      const {s,u,path,rect}=k;
      path(`M${s(4)} ${s(16)}C${s(4)} ${u(9.5)} ${u(9.5)} ${s(4)} ${s(16)} ${s(4)}`);
      for(const [x,y] of [[2.5,14.5],[14.5,2.5]]) rect(s(x),s(y),Math.round(3*k.d),Math.round(3*k.d),true);
      path(`M${s(9.5)} ${s(9)}L${u(17)} ${u(14)}L${u(13.8)} ${u(14.7)}L${u(15.7)} ${u(18.1)}L${u(14.2)} ${u(18.9)}L${u(12.3)} ${u(15.5)}L${s(9.5)} ${u(17.8)}Z`,{fill:true});
    },
    'move-view'(k) {
      const {s,u,path,d}=k, p=Math.round(3*d), x=s(5.5), a=x+p,b=a+p,c=b+p, r=p/2;
      const y=s(6),t=s(4.5),h=s(5),j=s(7), low=s(12), bot=s(17.5);
      path(`M${x} ${s(10.5)}V${y}A${r} ${r} 0 0 1 ${a} ${y}V${t}A${r} ${r} 0 0 1 ${b} ${t}V${h}A${r} ${r} 0 0 1 ${c} ${h}V${j}A${r} ${r} 0 0 1 ${c+p} ${j}V${low}C${c+p} ${u(15.6)} ${u(15.2)} ${bot} ${u(12)} ${bot}C${u(9)} ${bot} ${u(7.2)} ${u(16.4)} ${u(6.2)} ${u(15.3)}L${u(2.9)} ${u(12)}C${u(1.5)} ${u(10.6)} ${u(3.5)} ${u(8.8)} ${u(4.8)} ${u(10)}Z`,{round:true});
      for(const [xx,yy] of [[a,y],[b,h],[c,j]]) path(`M${xx} ${yy}V${s(10)}`,{round:true});
    },
    rectangle({s,rect}) { rect(s(3.5),s(5.5),s(16.5)-s(3.5),s(14.5)-s(5.5)); },
    circle({n,d,ring}) {
      const c=n/2, phase=n%2 ? 0 : .5, r=Math.round(6.5*d-phase)+phase;
      ring(c,c,r);
    },
    triangle({s,u,path}) { path(`M${u(10)} ${s(3.5)}L${s(17.5)} ${s(16.5)}H${s(2.5)}Z`); },
    'revision-cloud'({s,path}) {
      // True semicircles, equal pitch, no doubled line at the closing seam.
      const l=s(4),r=s(16),t=s(6),b=s(14), p=(r-l)/3,q=(b-t)/2;
      let pth=`M${l} ${t}`;
      for(let i=1;i<=3;i++) pth+=`A${p/2} ${p/2} 0 0 1 ${l+i*p} ${t}`;
      for(let i=1;i<=2;i++) pth+=`A${q/2} ${q/2} 0 0 1 ${r} ${t+i*q}`;
      for(let i=1;i<=3;i++) pth+=`A${p/2} ${p/2} 0 0 1 ${r-i*p} ${b}`;
      for(let i=1;i<=2;i++) pth+=`A${q/2} ${q/2} 0 0 1 ${l} ${b-i*q}`;
      path(pth+'Z',{round:true});
    },
    line({s,line}) { line(s(3.5),s(16.5),s(16.5),s(3.5)); },
    polyline({s,path,rect,d}) {
      path(`M${s(2.5)} ${s(16.5)}L${s(6.5)} ${s(6.5)}L${s(12.5)} ${s(13.5)}L${s(17.5)} ${s(3)}`);
      for(const [x,y] of [[4.5,4.5],[10.5,11.5]]) rect(s(x),s(y),Math.round(4*d),Math.round(4*d),true);
    },
    arrow(k) { icons.line(k); k.path(`M${k.s(10.5)} ${k.s(3.5)}H${k.s(16.5)}V${k.s(9.5)}`); },
    'bent-line'({s,path}) { const a=s(3.5),b=s(16.5),r=b-a; path(`M${a} ${b}A${r} ${r} 0 0 1 ${b} ${a}`); },
    'freehand-line'({s,u,path}) { path(`M${s(3.5)} ${s(16)}C${u(4.6)} ${u(11)} ${u(5.6)} ${u(7.5)} ${u(7.5)} ${u(7.5)}C${u(9.5)} ${u(7.5)} ${u(10.5)} ${u(12.5)} ${u(12.5)} ${u(12.5)}C${u(14.5)} ${u(12.5)} ${u(15.5)} ${u(9)} ${s(16.5)} ${s(4)}`,{round:true}); },
    pipe({s,path,ctx,d}) {
      const c=s(12.5),o=s(2.5),i=s(10.5),e=s(17.5),ro=c-o,ri=c-i;
      path(`M${e} ${o}H${c}A${ro} ${ro} 0 0 0 ${o} ${c}V${e}H${i}V${c}A${ri} ${ri} 0 0 1 ${c} ${i}H${e}Z`);
      const a=(o+i)/2,r=c-a;
      ctx.save(); ctx.setLineDash([4*d,1.6*d,1*d,1.6*d]);
      path(`M${s(19)} ${a}H${c}A${r} ${r} 0 0 0 ${a} ${c}V${s(19)}`); ctx.restore();
    },
    'belt-conveyor'({s,u,rect,line,path}) {
      rect(s(2.5),s(6.5),s(17.5)-s(2.5),s(13.5)-s(6.5));
      for(const x of [5.5,14.5]) line(s(x),s(4.5),s(x),s(15.5));
      path(`M${u(8.5)} ${u(8)}L${u(11.5)} ${u(10)}L${u(8.5)} ${u(12)}Z`,{fill:true});
    },
    text({s,path}) { path(`M${s(3.5)} ${s(3.5)}H${s(16.5)}V${s(6.5)}H${s(11.5)}V${s(16.5)}H${s(8.5)}V${s(6.5)}H${s(3.5)}Z`); },
    callout({s,u,ring,path,ctx,d}) {
      const x=s(12.5),y=s(7.5),r=Math.round(4.5*d);
      ring(x,y,r);
      const a=r/Math.sqrt(2); path(`M${x-a} ${y+a}L${s(5.5)} ${s(14.5)}`);
      path(`M${x-u(1.5)} ${y-u(1)}L${x} ${y-u(2.5)}V${y+u(2.5)}`,{round:true});
      ctx.fillStyle=kColor(ctx); ctx.fillRect(Math.round(3*d),Math.round(14*d),Math.round(3*d),Math.round(3*d));
    },
    dimension({s,path}) {
      const a=s(2.5),b=s(17.5),y=s(10.5);
      path(`M${a} ${s(5.5)}V${s(15.5)}M${b} ${s(5.5)}V${s(15.5)}M${a} ${y}H${b}M${s(5.5)} ${s(7.5)}L${a} ${y}L${s(5.5)} ${s(13.5)}M${s(14.5)} ${s(7.5)}L${b} ${y}L${s(14.5)} ${s(13.5)}`);
    },
    'construction-line'({s,u,line,dot}) {
      const a=[s(1.5),s(16.5)],b=[s(17.5),s(4.5)],t=.23;
      line(...a,...b,{color:'#dc2626'}); dot(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,u(1.65));
    },
    undo({s,path}) {
      const y=s(6.5),b=s(14.5),x=s(10.5),r=(b-y)/2;
      path(`M${s(3.5)} ${y}H${x}A${r} ${r} 0 0 1 ${x} ${b}H${s(8)}M${s(6.5)} ${s(3.5)}L${s(3.5)} ${y}L${s(6.5)} ${s(9.5)}`);
    },
    redo(k) { k.ctx.save(); k.ctx.translate(k.n,0); k.ctx.scale(-1,1); icons.undo(k); k.ctx.restore(); },
    snap({s,path}) {
      const l=s(3.5),r=s(12.5),il=s(6.5),ir=s(9.5),y=s(8),t=s(2.5),a=(r-l)/2,b=(ir-il)/2;
      path(`M${l} ${t}V${y}A${a} ${a} 0 0 0 ${r} ${y}V${t}H${ir}V${y}A${b} ${b} 0 0 1 ${il} ${y}V${t}ZM${l} ${s(5.5)}H${il}M${ir} ${s(5.5)}H${r}`);
    },
    grid({s,rect,path}) { const a=s(1.5),b=s(13.5); rect(a,a,b-a,b-a); for(const v of [5.5,9.5]) path(`M${s(v)} ${a}V${b}M${a} ${s(v)}H${b}`); },
    axes({s,path}) {
      const x=s(3.5),y=s(12.5);
      path(`M${x} ${y}H${s(13.5)}M${s(11.5)} ${s(10.5)}L${s(13.5)} ${y}L${s(11.5)} ${s(14.5)}`,{color:'#dc2626'});
      path(`M${x} ${y}V${s(2.5)}M${s(1.5)} ${s(4.5)}L${x} ${s(2.5)}L${s(5.5)} ${s(4.5)}`,{color:'#16a34a'});
    },
    'zero-point'({n,d,ring,line}) {
      const c=Math.floor(n/2)+.5,r=Math.round(3.5*d),e=Math.round(6*d);
      ring(c,c,r); line(c,c-e,c,c-r); line(c,c+r,c,c+e); line(c-e,c,c-r,c); line(c+r,c,c+e,c);
    },
    measure({s,path}) {
      path(`M${s(1.5)} ${s(11.5)}L${s(11.5)} ${s(1.5)}L${s(14.5)} ${s(4.5)}L${s(4.5)} ${s(14.5)}ZM${s(4.5)} ${s(8.5)}L${s(6)} ${s(10)}M${s(7)} ${s(6)}L${s(8)} ${s(7)}M${s(9.5)} ${s(3.5)}L${s(11)} ${s(5)}`);
    },
    settings({n,d,path,ring}) {
      const c=n/2, pts=[];
      for(let i=0;i<8;i++) for(const [a,r] of [[-11,6.4],[11,6.4],[16,4.9],[29,4.9]]) {
        const t=(i*45+a)*Math.PI/180;
        pts.push([c+Math.cos(t)*r*d,c+Math.sin(t)*r*d]);
      }
      path(pts.map((p,i)=>(i?'L':'M')+p.join(' ')).join('')+'Z',{round:true}); ring(c,c,2*d);
    }
  };
  function kColor(ctx) { return ctx.strokeStyle; }

  function bitmap(name, ratio=global.devicePixelRatio || 1, color='#1e1e1e') {
    if(!Object.prototype.hasOwnProperty.call(icons,name)) throw new Error('Unknown icon: '+name);
    const css=sizeOf(name), n=Math.round(css*ratio), d=n/css, key=[name,n,color].join('|');
    if(cache.has(key)) return cache.get(key);
    // 16 samples per axis; area average ONCE, in premultiplied colour.
    const ss=16, hi=document.createElement('canvas'); hi.width=hi.height=n*ss;
    const ctx=hi.getContext('2d',{willReadFrequently:true}); ctx.scale(ss,ss);
    ctx.strokeStyle=ctx.fillStyle=color;
    icons[name](kit(ctx,d,n,color));
    const src=ctx.getImageData(0,0,hi.width,hi.height).data;
    const out=document.createElement('canvas'); out.width=out.height=n;
    const oc=out.getContext('2d'), im=oc.createImageData(n,n), dst=im.data;
    let l=n,t=n,r=-1,b=-1;
    for(let y=0;y<n;y++) for(let x=0;x<n;x++) {
      let a=0,rr=0,g=0,bb=0;
      for(let j=0;j<ss;j++) for(let i=0;i<ss;i++) {
        const q=((y*ss+j)*hi.width+x*ss+i)*4, aa=src[q+3];
        a+=aa; rr+=src[q]*aa; g+=src[q+1]*aa; bb+=src[q+2]*aa;
      }
      const q=(y*n+x)*4; dst[q+3]=Math.round(a/(ss*ss));
      if(a) { dst[q]=Math.round(rr/a); dst[q+1]=Math.round(g/a); dst[q+2]=Math.round(bb/a); }
      if(dst[q+3]) { l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y); }
    }
    // Only an INTEGER translation: it cannot soften an edge or distort a circle.
    const dx=Math.round((n-1-l-r)/2),dy=Math.round((n-1-t-b)/2);
    oc.putImageData(im,dx,dy); out.dataset.ink=JSON.stringify({l:l+dx,t:t+dy,r:r+dx,b:b+dy});
    cache.set(key,out); return out;
  }

  function paint(button,name) {
    const d=global.devicePixelRatio||1, color=getComputedStyle(button).color, img=bitmap(name,d,color);
    let c=button.querySelector('canvas[data-drafting-icon]');
    if(!c) { c=document.createElement('canvas');c.dataset.draftingIcon=name;c.setAttribute('aria-hidden','true');button.append(c); }
    c.width=c.height=img.width;c.getContext('2d').drawImage(img,0,0);
    button.style.position='relative';
    Object.assign(c.style,{position:'absolute',width:img.width/d+'px',height:img.height/d+'px',pointerEvents:'none'});
    const box=button.getBoundingClientRect(), ink=JSON.parse(img.dataset.ink);
    const x=Math.round((box.left+box.width/2)*d-(ink.l+ink.r+1)/2),y=Math.round((box.top+box.height/2)*d-(ink.t+ink.b+1)/2);
    c.style.left=(x/d-box.left-button.clientLeft)+'px';c.style.top=(y/d-box.top-button.clientTop)+'px';
    c.dataset.pixelX=x;c.dataset.pixelY=y;c.dataset.ink=img.dataset.ink;
  }
  function refresh() { for(const [b,n] of mounted) if(b.isConnected) paint(b,n); else { ro.unobserve(b); mounted.delete(b); } }
  let queued=false;
  function schedule() { if(!queued) { queued=true;requestAnimationFrame(()=>{queued=false;refresh();}); } }
  const ro=new ResizeObserver(schedule);
  function mount(button,name) {
    if(!icons[name]) throw new Error('Unknown icon: '+name);
    if(!button.hasAttribute('aria-label')) button.setAttribute('aria-label',labels[names.indexOf(name)]||name);
    mounted.set(button,name);ro.observe(button);paint(button,name);return button;
  }
  function watchDensity() { const mq=matchMedia(`(resolution: ${devicePixelRatio}dppx)`); mq.addEventListener('change',()=>{schedule();watchDensity();},{once:true}); }
  global.addEventListener('resize',schedule);global.addEventListener('scroll',schedule,true);watchDensity();
  global.DraftingIcons={icons,names,labels,sizeOf,bitmap,mount,refresh};
})(window);
