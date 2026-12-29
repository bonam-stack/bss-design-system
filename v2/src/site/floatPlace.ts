// 화면 위 정해진 자리에 뜨는 알림의 자리 계산: 포털 짧은 알림(App.tsx)과 모션 예시(motionDemos.tsx)가 같이 쓴다.
// 아래 알림(Toast · Snackbar) = Y-504 · UX 패턴 가이드 '토스트 · 스낵바' 위치, 위 알림(Stripe) = GNB 아래 머리 줄 가운데.

/** 화면 위로 띄운 창(DS 층 · 초안 미리보기)이 열려 있는지 */
const OPEN_MODAL = '.pv-overlay, [data-ds-layer] [aria-modal="true"]';
/** 띄운 창의 아래 단추 줄 (문서 안 제자리 미리보기의 창은 뺀다 — 화면 위로 띄운 층 안의 것만) */
const MODAL_ROWS = ['.ds-modal__footer', '.ds-viewer-modal__footer', '.ds-dialog__actions', '.ds-side-panel__footer'].map((s) => `[data-ds-layer] ${s}`).join(', ');

/**
 * 짧은 알림 자리 (Y-504): ① 화면 아래 space-24 · 가운데(CSS 기본).
 * ② 그 자리에 화면 편집 막대(.te-bar) · 띄운 창의 아래 단추 줄이 있으면 그 위 끝에서 space-16 위로 올린다 (막대는 줄이 바뀌면 높이가 달라 그때그때 잰다).
 * ③ 창이 열려 있으면 뒤에 덮인 막대는 따지지 않는다 (초안 미리보기가 열리면 막대는 숨는다 · portal.css).
 */
export function placeToast(el: HTMLElement | null) {
  if (!el) return;
  el.style.removeProperty('bottom');
  const h = el.offsetHeight;
  const w = el.offsetWidth;
  if (!h || !w) return;
  const H = window.innerHeight;
  // 기본 자리 아래 끝(화면 위에서) · 띄울 간격 space-16을 px로 (토큰 값을 그대로 따른다)
  const base = H - parseFloat(getComputedStyle(el).bottom);
  el.style.bottom = 'var(--space-16)';
  const gap = parseFloat(getComputedStyle(el).bottom) || 0;
  el.style.removeProperty('bottom');
  const mid = document.documentElement.clientWidth / 2;
  const left = mid - w / 2;
  const right = mid + w / 2;
  const sel = document.querySelector(OPEN_MODAL) ? MODAL_ROWS : `.te-bar, ${MODAL_ROWS}`;
  const rows = [...document.querySelectorAll<HTMLElement>(sel)]
    .filter((e) => e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden')
    .map((e) => e.getBoundingClientRect())
    // 화면 아래쪽에 있고 알림과 가로로 겹치는 것만
    .filter((q) => q.width > 0 && q.top > H * 0.4 && q.left < right + gap && q.right > left - gap);
  let y = base;
  let top: number | null = null;
  for (let i = 0; i < rows.length; i++) {
    const o = rows.find((q) => y - h < q.bottom + gap && y > q.top - gap);
    if (!o) break;
    top = o.top;
    y = o.top - gap;
  }
  if (top !== null) el.style.bottom = `calc(${Math.round(H - top)}px + var(--space-16))`;
}

/**
 * 스트라이프 자리 (UX 패턴 가이드 '스트라이프': GNB 아래 콘텍스트 바 가운데, 폭을 줄여 겹쳐 뜬다).
 * 포털에서 GNB 바로 아래 줄은 판 머리의 제목 줄(.panel-title)이다: 그 줄 높이의 가운데에 맞추고, 스트라이프가 더 높으면 줄 위 끝에 붙인다.
 * 가로는 CSS(가운데). 판이 없는 화면에서는 CSS 기본(화면 위 space-16)에 둔다.
 */
export function placeStripe(el: HTMLElement | null) {
  if (!el) return;
  el.style.removeProperty('top');
  const row = document.querySelector<HTMLElement>('.studio-panel .panel-title');
  const h = el.offsetHeight;
  if (!row || !h || !row.getClientRects().length) return;
  const r = row.getBoundingClientRect();
  el.style.top = `${Math.round(Math.max(r.top, r.top + (r.height - h) / 2))}px`;
}
