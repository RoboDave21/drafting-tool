// Run from the repository root: node tests/icons/fresh-start/codex/verify.js
// Optional: DTEDGE=<Chrome executable>, ICON_KEEP=1 keeps this process alive for image inspection.
'use strict';
const fs=require('fs'),path=require('path'),os=require('os'),{spawn}=require('child_process');
const root=path.resolve(__dirname,'../../../..');
const round=path.join(os.tmpdir(),'claude','drafting-tool-rounds','round-122');fs.mkdirSync(round,{recursive:true});
process.env.TEMP=process.env.TMP=round;
const {launch,sleep}=require('../../../pixels/cdp.js');
const file='file:///'+path.join(__dirname,'icons.html').replace(/\\/g,'/');
const results=[];
let server;
function staticCheck(){
  const vm=require('vm'),assert=require('assert'),js=fs.readFileSync(path.join(__dirname,'icons.js'),'utf8'),html=fs.readFileSync(path.join(__dirname,'icons.html'),'utf8');
  const scripts=[...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
  assert.equal(scripts.length,2);scripts.forEach((s,i)=>new vm.Script(s,{filename:'inline-'+i}));assert.equal(scripts[0].trim(),js.trim());
  assert(!/(?:src|href)\s*=\s*['"](?:https?:|\/\/)|@import|fetch\(|XMLHttpRequest|WebSocket/.test(html));
  const w={devicePixelRatio:1,addEventListener(){}},cx={window:w,devicePixelRatio:1,ResizeObserver:class{observe(){}unobserve(){}},matchMedia(){return {addEventListener(){}}},requestAnimationFrame(){}};
  vm.runInNewContext(js,cx);const I=w.DraftingIcons;
  assert.equal(I.names.length,26);assert.equal(I.labels.length,26);assert.equal(new Set(I.names).size,26);
  const expected=[...fs.readFileSync(path.join(__dirname,'../icons-reference.svg'),'utf8').matchAll(/<svg id="([^"]+)"/g)].map(m=>m[1]);assert.deepEqual(I.names.slice(),expected);
  let count=0;
  for(const dpr of [1,1.5,1.25])for(const [i,name] of I.names.entries()){
    const css=i<18?20:i<20?18:16;assert.equal(I.sizeOf(name),css);const n=Math.round(css*dpr),d=n/css;
    const finite=(...v)=>v.forEach(x=>assert(Number.isFinite(x),name+' non-finite coordinate'));
    const ctx={save(){},restore(){},translate:finite,scale:finite,setLineDash(v){finite(...v)},fillRect:finite,strokeStyle:'#1e1e1e'};
    const k={n,d,ctx,color:'#1e1e1e',s:v=>Math.round(v*d-.5)+.5,u:v=>v*d,path(str){assert(!/NaN|undefined|Infinity/.test(str),name+' invalid path');assert(/^[MLHVAQCZ0-9e.,\s-]+$/i.test(str),name+' invalid command');count++;},line(a,b,c,e){finite(a,b,c,e)},rect(a,b,c,e){finite(a,b,c,e)},ring(a,b,c){finite(a,b,c)},dot(a,b,c){finite(a,b,c)}};
    I.icons[name](k);
  }
  let unknown=false;try{I.bitmap('does-not-exist')}catch(e){unknown=/Unknown icon/.test(e.message)}assert(unknown);
  console.log('PASS static: two inline scripts; identical engine; no external resources; 26 reference names/sizes; finite geometry at three densities; unknown-name error. Paths:',count);
}
if(process.argv.includes('--static')){staticCheck();process.exit(0);}
async function screenshot(b,p,clip){const r=await b.send('Page.captureScreenshot',{format:'png',captureBeyondViewport:true,...(clip?{clip:{...clip,scale:1}}:{})});fs.writeFileSync(p,Buffer.from(r.data,'base64'));}
async function waitReady(b){for(let i=0;i<100;i++){if(await b.evalJs('document.documentElement.dataset.ready === "true"'))return;await sleep(100);}throw Error('page did not become ready');}
(async()=>{
  server=spawn('python',['-m','http.server','8779','--bind','127.0.0.1'],{cwd:root,stdio:'ignore',windowsHide:true});
  await sleep(400);
  for(const [index,d] of [1,1.5,1.25].entries()){
    const b=await launch(d,9450+index,2560,1440);const errors=[];
    b.handlers.push(e=>{if(e.method==='Runtime.exceptionThrown')errors.push(e.params.exceptionDetails.text);});
    try{
      await b.send('Network.enable');await b.send('Network.setCacheDisabled',{cacheDisabled:true});
      await b.send('Page.navigate',{url:file});await waitReady(b);
      const got=await b.evalJs('devicePixelRatio');if(got!==d)throw Error('wrong DPR '+got);
      await screenshot(b,path.join(round,`toolbars-${d}.png`));
      const before=await b.evalJs("document.querySelector('.tool').getAttribute('aria-pressed')");
      const pt=await b.evalJs("(()=>{const r=document.querySelector('.tool').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};})()");
      await b.send('Input.dispatchMouseEvent',{type:'mousePressed',...pt,button:'left',clickCount:1});await b.send('Input.dispatchMouseEvent',{type:'mouseReleased',...pt,button:'left',clickCount:1});
      if(before===await b.evalJs("document.querySelector('.tool').getAttribute('aria-pressed')"))throw Error('mouse toggle failed');
      await b.send('Input.dispatchKeyEvent',{type:'keyDown',key:' ',code:'Space',windowsVirtualKeyCode:32});await b.send('Input.dispatchKeyEvent',{type:'keyUp',key:' ',code:'Space',windowsVirtualKeyCode:32});
      if(before!==await b.evalJs("document.querySelector('.tool').getAttribute('aria-pressed')"))throw Error('Space toggle failed');
      await b.send('Input.dispatchKeyEvent',{type:'keyDown',key:'Tab',code:'Tab',windowsVirtualKeyCode:9});await b.send('Input.dispatchKeyEvent',{type:'keyUp',key:'Tab',code:'Tab',windowsVirtualKeyCode:9});
      if(!await b.evalJs("document.activeElement === document.querySelectorAll('.tool')[1]"))throw Error('Tab focus failed');
      await b.evalJs("document.activeElement.blur();document.querySelector('#audit').scrollIntoView();DraftingIcons.refresh()");await sleep(100);
      const bounds=await b.evalJs(`(()=>{
        const all=[...document.querySelectorAll('.audit canvas')];
        return all.map(c=>{const r=c.getBoundingClientRect(),b=c.parentElement.getBoundingClientRect();return {name:c.dataset.draftingIcon,ink:JSON.parse(c.dataset.ink),x:r.x,y:r.y,w:r.width,h:r.height,bx:b.x,by:b.y,bw:b.width,bh:b.height};});
      })()`);
      for(const p of bounds){for(const a of ['x','y','w','h'])if(Math.abs(p[a]*d-Math.round(p[a]*d))>.002)throw Error('fractional pixel '+p.name+' '+a);for(const a of ['x','y']){const axis=a==='x'?'w':'h',ends=a==='x'?['l','r']:['t','b'],off=Math.abs(p[a]*d+(p.ink[ends[0]]+p.ink[ends[1]]+1)/2-(p['b'+a]+p['b'+axis]/2)*d);if(off>.501)throw Error('off-centre ink '+p.name+' '+off);}}
      const auditRect=await b.evalJs("(()=>{const r=document.querySelector('#audit').getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height};})()");
      await screenshot(b,path.join(round,`audit-${d}.png`),auditRect);
      fs.writeFileSync(path.join(round,`bounds-${d}.json`),JSON.stringify({d,bounds,auditRect},null,2));
      const metrics=await b.evalJs(`(()=>{
        const I=DraftingIcons;const data=I.names.map(name=>{const c=I.bitmap(name,devicePixelRatio),a=c.getContext('2d').getImageData(0,0,c.width,c.height).data,n=c.width;let l=n,t=n,r=-1,b=-1,area=0;
          for(let y=0;y<n;y++)for(let x=0;x<n;x++){const v=a[(y*n+x)*4+3];area+=v/255;if(v){l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);}}
          return {name,n,ink:[l,t,r,b],error:Math.max(Math.abs((l+r+1-n)/2),Math.abs((t+b+1-n)/2)),area};});
        const c=I.bitmap('circle',devicePixelRatio),a=c.getContext('2d').getImageData(0,0,c.width,c.height).data,n=c.width;let symmetry=0;
        for(let y=0;y<n;y++)for(let x=0;x<n;x++)symmetry=Math.max(symmetry,Math.abs(a[(y*n+x)*4+3]-a[(x*n+y)*4+3]));
        let unknown=false;try{I.bitmap('missing')}catch(e){unknown=true;}
        return {icons:data,circleSymmetry:symmetry,unknown};
      })()`);
      if(metrics.icons.some(i=>i.error>.501||i.ink[0]<1||i.ink[1]<1||i.ink[2]>=i.n-1||i.ink[3]>=i.n-1))throw Error('bad ink bounds '+JSON.stringify(metrics.icons.filter(i=>i.error>.501||i.ink[0]<1||i.ink[1]<1||i.ink[2]>=i.n-1||i.ink[3]>=i.n-1)));
      if(metrics.circleSymmetry>3||!metrics.unknown)throw Error('symmetry or API failure');
      // A server navigation exercises the same source without file:// permissions.
      await b.send('Page.navigate',{url:'http://127.0.0.1:8779/tests/icons/fresh-start/codex/icons.html'});await waitReady(b);
      const same=await b.evalJs(`DraftingIcons.names.length===26 && document.querySelectorAll('.audit canvas').length===104`);if(!same)throw Error('server page incomplete');
      const serverHash=await b.evalJs(`DraftingIcons.names.map(n=>DraftingIcons.bitmap(n,devicePixelRatio).toDataURL())`);
      await b.send('Page.navigate',{url:file});await waitReady(b);
      const fileHash=await b.evalJs(`DraftingIcons.names.map(n=>DraftingIcons.bitmap(n,devicePixelRatio).toDataURL())`);
      if(JSON.stringify(serverHash)!==JSON.stringify(fileHash))throw Error('server/file pixels differ');
      if(errors.length)throw Error(errors.join('; '));
      results.push({d,mouse:true,space:true,tab:true,fileServerIdentical:true,errors,metrics});
      console.log('PASS',d,'26 icons x four surfaces; integer pixel placement; mouse/Space/Tab; file/server identical; circle symmetry',metrics.circleSymmetry);
    } finally {await b.close();}
  }
  fs.writeFileSync(path.join(round,'results.json'),JSON.stringify(results,null,2));
  console.log('ARTIFACTS '+round);
})().catch(e=>{console.error(e.stack);process.exitCode=1;}).finally(()=>{
  if(server)server.kill();
  if(process.env.ICON_KEEP==='1'){console.log('READY FOR INSPECTION');process.stdin.resume();}
});
