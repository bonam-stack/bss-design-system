// 디자인 포털 v2 폴더(토큰 · 아이콘 · 컴포넌트를 읽기만 함) — ds/paths.py와 같은 순서로 찾음
// 찾는 순서: 환경 변수 V2_DIR → 이 폴더에서 위로 올라가며 처음 만나는 v2/(저장소 안 <저장소>/sb-studio-sian6/harvest → <저장소>/v2)
//           → /home/user/bss-design-system/v2(클라우드 세션의 저장소 자리)
const fs = require('fs'), path = require('path');
const ups = [];
for (let d = path.resolve(__dirname, '..'); ; d = path.dirname(d)) { ups.push(path.join(d, 'v2')); if (path.dirname(d) === d) break; }
const V2 = [process.env.V2_DIR, ...ups, '/home/user/bss-design-system/v2']
  .find(d => d && fs.existsSync(path.join(d, 'tokens/ds/tokens.css')));
if (!V2) throw new Error('디자인 포털 v2 폴더를 찾지 못함 — V2_DIR 환경 변수로 알려 주세요');
module.exports = path.resolve(V2);
