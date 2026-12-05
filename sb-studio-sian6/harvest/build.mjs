// 포털 v2 컴포넌트(v2/src/ds)를 그대로 묶음: shared.tsx의 import.meta.glob(아이콘)만 바꿔 끼움
import * as esbuild from 'esbuild';
import { createRequire } from 'module';
const V2=createRequire(import.meta.url)('./v2dir.cjs');  // 디자인 포털 v2 폴더 — v2dir.cjs
const R=V2+'/src/ds';
const fs=await import('fs');const path=await import('path');
// 아이콘: 실제 svg 파일을 읽어 넣음(구조 동일)
const icons={};function walk(d,p=''){for(const f of fs.readdirSync(d)){const q=path.join(d,f);if(fs.statSync(q).isDirectory())walk(q,p+f+'/');else if(f.endsWith('.svg'))icons['../../icons/svg/'+p+f]=fs.readFileSync(q,'utf8');}}
walk(V2+'/icons/svg');
const plug={name:'glob',setup(b){
b.onLoad({filter:/shared\.tsx$/},async a=>{let s=fs.readFileSync(a.path,'utf8');
 s=s.replace(/import\.meta\.glob<string>\([^)]*\)/, 'globalThis.__ICONS');return {contents:s,loader:'tsx'};});}};
await esbuild.build({/* entry*.tsx의 '@v2/…' = 포털 v2 폴더: 읽을 때 실제 경로로 바꿔 넣음(예전 절대 경로 import와 같은 결과) */
 stdin:{contents:fs.readFileSync(process.argv[2],'utf8').replaceAll("'@v2/","'"+V2+'/'),resolveDir:process.cwd(),sourcefile:process.argv[2],loader:'tsx'},bundle:true,format:process.argv[4]||'esm',platform:process.argv[5]||'node',outfile:process.argv[3],plugins:[plug],jsx:'automatic',
 nodePaths:[path.resolve('node_modules')],define:{'process.env.NODE_ENV':'"production"'},banner:{js:'globalThis.__ICONS='+JSON.stringify(icons)+';'},logLevel:'warning',...(process.env.GN?{globalName:process.env.GN}:{})});
console.log('ok',process.argv[3]);
