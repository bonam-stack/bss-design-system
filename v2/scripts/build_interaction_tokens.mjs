// 인터랙션 토큰 원본(tokens/interaction/interaction.tokens.json) → interaction.css
// v2 폴더에서: node scripts/build_interaction_tokens.mjs   (원본과 CSS가 다르면 검사가 실패한다)
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { flatten, toCss } from '../src/site/interaction-core.js';

const DIR = fileURLToPath(new URL('../tokens/interaction/', import.meta.url));
const json = JSON.parse(readFileSync(DIR + 'interaction.tokens.json', 'utf8'));
const list = flatten(json);
writeFileSync(DIR + 'interaction.css', toCss(list, json.$extensions['com.bss'].version));
console.log(`interaction.css: 쓰는 토큰 ${list.filter((t) => t.status === 'proposed').length}개 · 예정 ${list.filter((t) => t.status === 'planned').length}개`);
