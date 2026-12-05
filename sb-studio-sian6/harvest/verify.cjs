// 검사: 같은 조합을 (A) React 인라인 스타일로 그린 것 vs (B) 인라인 스타일을 지우고 생성 CSS만 둔 것 — 요소마다 계산값 비교
// 상태(hover · active · focus)는 브라우저 강제 상태(CDP CSS.forcePseudoState)로 줌
const {chromium}=require('playwright');const fs=require('fs');
const P=['display','position','box-sizing','flex-direction','align-items','justify-content','flex-grow','flex-shrink','gap','padding-top','padding-right','padding-bottom','padding-left','margin-top','margin-right','margin-bottom','margin-left','width','height','min-width','min-height','max-width',
'border-top-width','border-right-width','border-bottom-width','border-left-width','border-top-style','border-left-style','border-right-style','border-top-color','border-left-color','border-right-color','border-top-left-radius','border-bottom-right-radius',
'background-color','color','box-shadow','outline-style','outline-width','outline-color','outline-offset','font-family','font-size','font-weight','line-height','letter-spacing','text-align','white-space','cursor','overflow-x','overflow-y','opacity','visibility','top','left','right','bottom','transform','pointer-events','user-select','backdrop-filter','vertical-align','text-overflow','clip'];
(async()=>{const ONLY=process.env.ONLY?process.env.ONLY.split(','):null;const rows=JSON.parse(fs.readFileSync('out/rows.json','utf8')).filter(u=>!ONLY||ONLY.includes(u.name));const css=fs.readFileSync(process.argv[2]||'out/gen2.css','utf8');
const tokens=fs.readFileSync(require('./v2dir.cjs') + '/tokens/ds/tokens.css','utf8');
const b=await chromium.launch();const base=`<!doctype html><html><head><meta charset="utf-8"><style>${tokens}</style>@@GEN@@</head><body style="margin:0;font-family:sans-serif"><div id="host" style="padding:40px;width:900px;box-sizing:border-box"></div></body></html>`;
const A=await b.newPage({viewport:{width:1200,height:600}});await A.setContent(base.replace('@@GEN@@',()=>'<style>*{box-sizing:border-box}</style>'));  /* 포털 환경: site.css 전역 규칙 */
const B=await b.newPage({viewport:{width:1200,height:600}});await B.setContent(base.replace('@@GEN@@',()=>'<style>'+css+'</style>'));
const cdp=await B.context().newCDPSession(B);await cdp.send('DOM.enable');await cdp.send('CSS.enable');
const read=(pg)=>pg.evaluate(P=>{const h=document.getElementById('host');const all=[...h.querySelectorAll('*')].filter(e=>!e.closest('svg')||e.tagName.toLowerCase()==='svg');return all.map(e=>{const s=getComputedStyle(e);const o={};P.forEach(k=>o[k]=s.getPropertyValue(k));return {tag:e.tagName.toLowerCase(),o};});},P);
let tot=0,bad=0;const diffs={};
for(const u of rows){for(const r of u.rows){if(!r.html)continue;tot++;
 await A.evaluate(h=>{document.getElementById('host').innerHTML=h;},r.html);
 const field=/field|area|date-picker/.test(u.comp);
 const ph=u.comp==='select'&&r.asg.value===false;
 await B.evaluate(({h,field,ph})=>{const host=document.getElementById('host');host.innerHTML=h;host.querySelectorAll('[style]').forEach(e=>{if(e.matches('[data-part=thumb]:not([data-part=switch] > *)')){const t=e.style.top,hh=e.style.height;e.removeAttribute('style');e.style.top=t;e.style.height=hh;return;}if(e.matches('[role=progressbar],[role=progressbar]>[data-part=indicator]')){const w=e.style.width;e.removeAttribute('style');e.style.width=w;return;}if(!e.closest('svg')||e.tagName.toLowerCase()==='svg')e.removeAttribute('style')});if(field)host.querySelectorAll('input,textarea').forEach(i=>i.setAttribute('placeholder',' '));
  if(ph)host.querySelectorAll('[data-part=value]').forEach(v=>v.setAttribute('data-placeholder',''));
  host.querySelectorAll('[data-force]').forEach(e=>e.removeAttribute('data-force'));},{h:r.html,field,ph});
 // 강제 상태 대상
 const a=r.asg;const tgt=[];
 const st=a.state;const hov=st==='hover'||st==='pressed';const act=st==='pressed';
 if(u.comp==='button'||u.comp==='filter-chip'){const ps=[];if(hov)ps.push('hover');if(act)ps.push('active');if(a.focus)ps.push('focus','focus-visible');if(ps.length)tgt.push(['#host > *',ps]);}
 else if(u.comp==='tabs'){const ps=[];if(hov)ps.push('hover');if(act)ps.push('active');if(a.focus){if(ps.length)tgt.push(['#host [role=tab][aria-selected=false]',ps]);tgt.push(['#host [role=tab][aria-selected=true]',ps.concat(['focus','focus-visible'])]);}else if(ps.length)tgt.push(['#host [role=tab]',ps]);}
 else if(u.comp==='checkbox'||u.comp==='radio'||u.comp==='switch'){const ps=[];if(hov)ps.push('hover');if(act)ps.push('active');if(ps.length)tgt.push(['#host > label',ps]);if(a.focus)tgt.push(['#host input',['focus','focus-visible']]);}
 else if(u.name==='select'){if(st==='hover')tgt.push(['#host > div > .ds-select__root > div > div:not([data-part])',['hover']]);if(a.focus)tgt.push(['#host [data-part=selectBox]',['focus','focus-visible']]);if(st==='open'&&!a.over)tgt.push(['#host li[role=option]:first-child',['hover']]); /* 문서 예시(state=open)는 첫 옵션을 올림 모양으로 그림(sampleHover) */}
 else if(u.name==='select-option'){const li=`#host li[role=option]:nth-child(${r.idx+1})`;if(st==='hover'&&!a.kn)tgt.push([li,['hover']]);if(st==='pressed')tgt.push([li,['hover','active']]);if(await B.evaluate(()=>!!document.querySelector('#host [data-part=selectBox] ~ [data-part=focusRing]')))tgt.push(['#host [data-part=selectBox]',['focus','focus-visible']]);}
 else if(u.name==='calendar-date'){if(a.focus)tgt.push(['#host button:has(> span[data-part=focusRing])',['focus','focus-visible']]);}
 else if(field){if(st==='hover')tgt.push(['#host > div > div > div',['hover']]);if(st==='focus')tgt.push(['#host input, #host textarea',['focus']]);}
 const doc=await cdp.send('DOM.getDocument',{depth:-1});
 for(const [sel,ps] of tgt){const {nodeIds}=await cdp.send('DOM.querySelectorAll',{nodeId:doc.root.nodeId,selector:sel});for(const id of nodeIds)await cdp.send('CSS.forcePseudoState',{nodeId:id,forcedPseudoClasses:ps});}
 const x=await read(A),y=await read(B);
 let rowBad=false;
 x.forEach((e,i)=>{const f=y[i];if(!f)return;P.forEach(k=>{if(e.tag==='input'&&/^outline/.test(k))return; /* 숨긴 input의 브라우저 기본 포커스 윤곽(잘려서 안 보임) */if(e.o[k]!==f.o[k]){rowBad=true;const key=u.name+' · '+e.tag+'#'+i+' · '+k;(diffs[key]=diffs[key]||{n:0,ex:[]}).n++;if(diffs[key].ex.length<2)diffs[key].ex.push(JSON.stringify(a)+' React '+e.o[k]+' | CSS '+f.o[k]);}});});
 if(rowBad)bad++;
 for(const [sel,ps] of tgt){const {nodeIds}=await cdp.send('DOM.querySelectorAll',{nodeId:doc.root.nodeId,selector:sel});for(const id of nodeIds)await cdp.send('CSS.forcePseudoState',{nodeId:id,forcedPseudoClasses:[]});}
}}
console.log('조합',tot,'다른 조합',bad);
Object.entries(diffs).slice(0,60).forEach(([k,v])=>console.log(' ',v.n,k,'\n     ',v.ex.join('\n      ')));
await b.close();})();
