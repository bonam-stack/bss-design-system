import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

// @bss/ds 라이브러리 빌드: v2/src/ds/index.ts → v2/package/dist/index.js (ESM).
// 아이콘(import.meta.glob)은 빌드할 때 글자로 들어가므로 쓰는 쪽 번들러(Vite · webpack · Next 등)와 상관없이 동작한다.
const here = resolve(__dirname);

// shared.tsx는 tokens/variables.json에서 토큰 이름만 쓴다(상태 토큰이 있는지). 값까지 넣으면 커지므로 이름만 넣는다
const VARS = resolve(here, '../tokens/variables.json');
const tokenNamesOnly = {
  name: 'bss-token-names-only',
  enforce: 'pre' as const,
  resolveId(source: string) {
    return source.endsWith('/tokens/variables.json') ? '\0bss-token-names' : null;
  },
  load(id: string) {
    if (id !== '\0bss-token-names') return null;
    const v = JSON.parse(readFileSync(VARS, 'utf8')) as { tokens: Record<string, unknown> };
    return `export default ${JSON.stringify({ tokens: Object.fromEntries(Object.keys(v.tokens).map((k) => [k, 1])) })};`;
  },
};

export default defineConfig({
  plugins: [react(), tokenNamesOnly],
  build: {
    outDir: resolve(here, 'dist'),
    emptyOutDir: true,
    sourcemap: true,
    minify: false,
    lib: { entry: resolve(here, '../src/ds/index.ts'), formats: ['es'], fileName: () => 'index.js' },
    rollupOptions: { external: ['react', 'react-dom', 'react/jsx-runtime'] },
  },
});
