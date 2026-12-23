import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './site/styles/site.css';
import './site/styles/portal.css';
import { App } from './site/App';
// 디자인 토큰: DS 전달본의 운영용 tokens.css를 그대로 깐다(직접 고치지 않음). 컴포넌트 모양이 토큰을 따른다
import '../tokens/ds/tokens.css';
// 인터랙션 토큰(움직임의 시간 · 곡선): 전달본에 없어 포털이 관리하는 제안값
import '../tokens/interaction/interaction.css';
// 다크 모드(html[data-theme="dark"]일 때만): 스튜디오 다크 값으로 포털 화면을 덮는다. 미리보기는 DS 라이트 값 그대로(site/theme.ts)
import './site/styles/dark.css';
import { installTokens } from './ds/tokens';

// 포털에서 배포한 토큰 수정이 있으면 그 위에 덮는다 (전달본 값과 같으면 그대로)
installTokens();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
