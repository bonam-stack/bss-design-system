// 문서 사이트 공통 조각: 코드 · 복사(판정 코드 · 복사 값 · 복사 단추 · 받기 단추 · 코드 블록), 상태 표시, 표, 페이지 머리, 초안 상자, 규칙 목록.
import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import * as P from './portal/store';
import type { Draft, Rule } from './portal/store';
import { usePortal } from './portal/ctx';
import { docsFor, guideDoc, guideRef, guideRoute, shownDoc } from './guide';
import { crumbOf } from './nav';
import { Badge, Button, Icon } from '../ds';
import type { BadgeTone } from '../ds/components/Badge';

export const fmt = (iso?: string) => (iso ? new Date(iso).toLocaleString('ko-KR', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }) : '');
export const figmaUrl = (fileKey: string, nodeId: string) => `https://www.figma.com/design/${fileKey}/?node-id=${nodeId.replace(':', '-')}`;

/** 줄바꿈을 살린 글 */
export function Lines({ text }: { text: string }) {
  const parts = String(text ?? '').split('\n');
  return <>{parts.map((p, i) => (i ? [<br key={i} />, p] : p))}</>;
}

// ---------- 복사 · 알림 ----------

let toastFn: (msg: string) => void = () => {};
export const setToast = (fn: (msg: string) => void) => {
  toastFn = fn;
};
export const toast = (msg: string) => toastFn(msg);

/** 글을 파일로 내려받는다 (.md · .json · .tsx 등, UTF-8). 화면 단추는 SaveButton으로 */
export function download(file: string, text: string, type = 'text/plain') {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: `${type};charset=utf-8` }));
  a.download = file;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

// ---------- 코드 · 복사 (규칙서 v2/PAGE_RULES.md §8) ----------
// 종류마다 아래 컴포넌트 하나만 쓴다. 페이지에서 복사 단추 · 판정 코드 꼬리표 · 코드 상자를 따로 만들지 않는다(검사 sitecode.mjs).

/** 숨은 글 상자로 복사 (클립보드 API가 막힌 브라우저). 포커스를 가두는 창 안이면 그 창 안에 둔다 */
function copyByTextarea(text: string) {
  const active = document.activeElement as HTMLElement | null;
  const host = active?.closest('[role="dialog"]') ?? document.body;
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.setAttribute('readonly', '');
  ta.setAttribute('aria-hidden', 'true');
  Object.assign(ta.style, { position: 'fixed', top: '0', left: '0', opacity: '0', pointerEvents: 'none' });
  host.appendChild(ta);
  ta.select();
  let ok = false;
  try {
    ok = document.execCommand('copy');
  } catch {
    ok = false;
  }
  ta.remove();
  active?.focus?.({ preventScroll: true });
  return ok;
}

/** 복사는 모두 이 함수 하나로 (알림 문구 · 실패 처리 하나). 클릭 안에서 불러야 한다.
 *  클립보드 → 막히면 숨은 글 상자 → 그래도 안 되면 보이는 글(el)을 선택해 두고 Ctrl/Cmd+C 안내 */
export function copy(text: string, el?: Element | null) {
  const fail = () => {
    if (copyByTextarea(text)) return toast('복사했어요');
    if (!el) return toast('복사하지 못했어요. 브라우저가 클립보드를 막았어요');
    const range = document.createRange();
    range.selectNodeContents(el);
    const sel = window.getSelection()!;
    sel.removeAllRanges();
    sel.addRange(range);
    toast('텍스트를 선택했어요. Ctrl/Cmd+C로 복사하세요');
  };
  try {
    navigator.clipboard.writeText(text).then(() => toast('복사했어요'), fail);
  } catch {
    fail();
  }
}

/** 토큰 이름 = tok('…')에 넣는 이름 (--x · var(--x) → x). 토큰 이름은 어느 페이지에서나 이 꼴로 보이고 복사한다 */
export const tokenName = (v: string) => v.trim().replace(/^var\(\s*|\s*\)$/g, '').replace(/^--/, '');

/** 복사 값: 보이는 값 그대로 복사하는 글자 단추 (토큰 이름 · 키 · 파일 경로 · 레이어 ID · 노드 ID · 코드 한 줄).
 *  보이는 글자 = 복사되는 글자. 점선 밑줄 · label-13-400 · 올리면 브랜드 색 */
export function CopyBtn({ value }: { value: string }) {
  return (
    <button type="button" className="copy" title="눌러서 복사" aria-label={`${value} 복사`} onClick={(e) => copy(value, e.currentTarget)}>
      {value}
    </button>
  );
}

/** 단추로 복사: 여러 줄 · 숨긴 값 (표 TSV · JSON · AI 설명글 · SVG · Figma 키 · 디스크립션 전체). DS Button square base small, 글자 '<무엇> 복사'.
 *  자리마다 크기만 다르다(규칙서 B-17 · B-14): 창 아래 단추 줄 = size large(secondary) · 창 머리 도구 줄 = icon(iconPlain large, line/copy).
 *  from = 복사가 막혔을 때 선택해 둘 보이는 글 */
export function CopyButton({ text, label = '복사', name, from, size = 'small', icon, disabled, title }: { text: string | (() => string); label?: string; /** 같은 글자 단추가 여럿일 때 보조기기 이름 (예: 'Button AI 설명글 복사') */ name?: string; from?: () => Element | null; size?: 'small' | 'large'; icon?: boolean; disabled?: boolean; title?: string }) {
  const run = () => copy(typeof text === 'function' ? text() : text, from?.());
  if (icon) return <Button type="iconPlain" size="large" icon="line/copy" label={name ?? label} title={title ?? name ?? label} disabled={disabled} onClick={run} />;
  return <Button type="square" appearance={size === 'large' ? 'secondary' : 'base'} size={size} label={label} aria-label={name} title={title} disabled={disabled} onClick={run} />;
}

/** 파일로 받기 (.md · .json · .tsx). DS Button square base small + 내려받기 아이콘, 글자 '<무엇> 받기' */
export function SaveButton({ file, text, type, label, name, disabled, title }: { file: string | (() => string); /** 함수면 누를 때 만든다(불러와야 하면 Promise) */ text: string | (() => string | Promise<string>); type?: string; label: string; name?: string; disabled?: boolean; title?: string }) {
  return (
    <Button
      type="square"
      appearance="base"
      size="small"
      label={label}
      showLeadingIcon
      leadingIcon="line/download"
      aria-label={name}
      title={title}
      disabled={disabled}
      onClick={async () => {
        const f = typeof file === 'function' ? file() : file;
        download(f, typeof text === 'function' ? await text() : text, type);
        toast(`${f} 파일을 내려받았어요`);
      }}
    />
  );
}

/** 판정 코드 꼬리표 (규칙 ID · 검증 규칙 코드 · 정책 코드 UX-…-NN · 가이드 권장 · 금지 번호). Tag basic 모양 하나, 복사하지 않는다.
 *  onClick · href가 있으면 그 줄로 가는 단추 · 링크(모양 같음) */
export function RuleCode({ id, onClick, href, title }: { id: string; onClick?: () => void; href?: string; title?: string }) {
  if (href)
    return (
      <a className="rid" href={href} title={title}>
        {id}
      </a>
    );
  if (onClick)
    return (
      <button type="button" className="rid" title={title} onClick={onClick}>
        {id}
      </button>
    );
  return <code className="rid">{id}</code>;
}

/** 마크다운에서 그린 HTML 글 안의 판정 코드 (RuleCode와 같은 꼴) */
export const ruleCodeHtml = (id: string) => `<code class="rid">${id.replace(/[<>&"]/g, '')}</code>`;

/** 코드 블록: 머리 줄(이름 · 오른쪽 끝 [복사]) + 고정폭 글꼴 상자(Y-157). 여러 줄 코드 · 설명글은 모두 이것으로.
 *  copyText = 복사할 글이 보이는 글과 다를 때(앞에 붙는 공통 지시 등) · clamp = 표 칸 안 미리보기(7줄 · 아래 흐림) · actions = [복사] 앞 단추 */
export function CodeBlock({ label, text, copyText, hideLabel, clamp, actions, disabled }: { label: string; text: string; copyText?: string; hideLabel?: boolean; clamp?: boolean; actions?: ReactNode; disabled?: boolean }) {
  // 넘쳐서 스크롤되면 Tab으로 갈 수 있게 (키보드로 스크롤 · 포커스를 가두는 창이 이 상자를 알게)
  const pre = useRef<HTMLPreElement>(null);
  const [scrolls, setScrolls] = useState(false);
  useLayoutEffect(() => {
    const el = pre.current;
    if (!el || clamp) return;
    const check = () => setScrolls(el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1);
    check();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(check);
    ro.observe(el);
    return () => ro.disconnect();
  }, [text, clamp]);
  return (
    <div className={`code-block${clamp ? ' is-clamp' : ''}`}>
      <div className="code-head">
        <span className={hideLabel ? 'sr' : undefined}>{label}</span>
        <span className="code-acts">
          {actions}
          <CopyButton text={copyText ?? text} name={`${label} 복사`} from={() => pre.current} disabled={disabled || !text} />
        </span>
      </div>
      <pre ref={pre} className="code-box" tabIndex={scrolls ? 0 : undefined} aria-label={scrolls ? `${label} 코드` : undefined}>
        {text}
      </pre>
    </div>
  );
}

// ---------- 카탈로그 코드 → 이름 ----------

/** 글 속에 섞인 카탈로그 코드 · 슬롯 경로를 이름으로 바꿔 보여 준다 */
export function human(text?: string) {
  return String(text ?? '').replace(/\b(?:(?:tb|tc|c|b|l)-[a-z][a-z0-9-]*(?:\.[a-z][a-z0-9.-]*)?|app\.[a-z][a-z0-9.-]*)/g, (code) => {
    const it = P.item(code);
    if (it) return it.name;
    const sl = P.slot(code);
    if (sl) return sl.name;
    // 슬롯 경로의 앞부분만 아는 경우 (b-content.column.body → 컨텐트 · column.body)
    const [head, ...rest] = code.split('.');
    const h = P.item(head);
    return h ? `${h.name} ${rest.join('.')}` : code;
  });
}

export function CodeLink({ code }: { code: string }) {
  if (code === 'app') return <>구조</>;
  const it = P.item(code);
  // v2에는 레이아웃 규칙 페이지가 없다
  if (it) return it.kind === 'layout' ? <>{it.name}</> : <a href={`#${code}`}>{it.name}</a>;
  const sl = P.slot(code);
  return <>{sl ? sl.name : code}</>;
}

/** 근거 문서 표기(work-composition, form-big.html)가 UX 가이드 문서면 그 페이지로 잇는다 */
export function UxRef({ r, label }: { r?: string; label?: string }) {
  const d = guideRef(r);
  // v2에는 거버넌스 문서 페이지가 없어 글자만
  if (!d || !shownDoc(d.id)) return <>{label ?? d?.title ?? r ?? ''}</>;
  return (
    <a href={`#${guideRoute(d.id)}`} title={`UX 패턴 가이드 · ${d.title}`}>
      {label ?? d.title}
    </a>
  );
}

export const joinNodes = (L: ReactNode[], sep: ReactNode) => L.flatMap((x, i) => (i ? [sep, x] : [x]));

// ---------- 표시 ----------

// 상태 꼬리표 = DS Badge basic (시안 7-2 C-07 · Y-156: 포털 Badge 모양 · 크기 그대로, 게시 success · 그 밖 neutral 쪽 색)
const ST_TONE: Record<string, BadgeTone> = { ok: 'success', hold: 'warning', ng: 'danger', ai: 'highlight' };
export const St = ({ c, t }: { c: string; t: string }) => <Badge className={`st-b ${c}`} type="basic" tone={ST_TONE[c] || 'neutral'} label={t} />;
export const StOf = ({ s }: { s: P.Status }) => <St c={s === 'pub' ? 'ok' : s === 'tmp' ? 'ai' : 'wait'} t={P.STATUS[s] || s} />;
export const BumpTag = ({ b }: { b?: string }) => (b ? <span className={`bp ${b}`}>{b}</span> : null);

/** Figma 원본 링크 (머리 확인 줄의 첫 자리): 옆 확인 표시와 같은 '✓ Figma'에 끝에 검정 화살표(↗ = 새 창으로 열림). 단추 모양이 아니다.
 *  12-23 사용자 'figma 이부분 · 피그마로 찾아가는 링크 · 외부창으로 열리는 ↗' → 예시 '✓ React →' 그림과 '피그마 링크는 이런 느낌이길 원했어' */
export function FigmaOpen({ url, label = 'Figma' }: { url: string; label?: string }) {
  return (
    <a className="ck on ck-go" href={url} target="_blank" rel="noopener noreferrer" aria-label={`${label} 원본 열기 (새 창)`} title="Figma 원본을 새 창으로 엽니다">
      <CheckMark on />
      {label}
      <Icon name="line/arrow-up-right" size="var(--size-icon-xsmall)" />
    </a>
  );
}

function CheckMark({ on }: { on: boolean }) {
  return on ? (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <circle cx="8" cy="8" r="8" />
      <path d="M4.5 8.2l2.2 2.2 4.8-4.8" fill="none" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ) : (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <circle cx="8" cy="8" r="7.2" fill="none" strokeWidth="1.6" />
    </svg>
  );
}

export function Check({ on, label }: { on: boolean; label: string }) {
  return (
    <span className={`ck ${on ? 'on' : 'off'}`}>
      <CheckMark on={on} />
      {label}
    </span>
  );
}

export function Table({ cols, rows }: { cols: ReactNode[]; rows: ReactNode[] }) {
  return (
    <div className="tw">
      <table className="t">
        <thead>
          <tr>
            {cols.map((c, i) => (
              <th key={i}>{c}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.length ? (
            rows
          ) : (
            <tr>
              <td colSpan={cols.length} className="muted">
                없음
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

/** 좁은 화면: 오른쪽 목차 대신 머리 아래 접힌 목차 */
export function TocInline() {
  const { toc } = usePortal();
  if (toc.items.length < 2) return null;
  return (
    <details className="toc-inline">
      <summary>목차</summary>
      <TocList />
    </details>
  );
}

export function TocList({ smooth }: { smooth?: boolean }) {
  const { toc } = usePortal();
  const go = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: smooth && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'auto', block: 'start' });
  return (
    <ul>
      {toc.items.map((h) => (
        <li key={h.id} className={h.sub ? 'sub' : ''}>
          <button type="button" onClick={() => go(h.id)}>
            {h.label}
          </button>
        </li>
      ))}
    </ul>
  );
}

/** 분류 줄: 왼쪽 메뉴에서 이 페이지가 든 자리로 만든다 (메뉴에 없는 페이지만 fallback). 규칙서 v2/PAGE_RULES.md §1 */
export function Crumb({ fallback, suffix }: { fallback: string; suffix?: string }) {
  const { role } = usePortal();
  const c = crumbOf(location.hash.slice(1), role) ?? fallback;
  return <p className="eyebrow">{suffix ? `${c} · ${suffix}` : c}</p>;
}

/** 페이지 머리: 분류 · 제목 · 설명 · 정보 줄(extra), 그 아래 좁은 화면용 목차. 규칙서 v2/PAGE_RULES.md §1 */
export function Head({ eyebrow, title, lead, extra }: { eyebrow: string; title: string; lead?: string; extra?: ReactNode }) {
  return (
    <>
      <Crumb fallback={eyebrow} />
      <h1>
        {title}
        <FlagChip code={location.hash.slice(1)} />
      </h1>
      {lead ? <p className="lead">{human(lead)}</p> : null}
      {extra}
      <TocInline />
    </>
  );
}

export function EditBtn({ k, label = '편집' }: { k: string; label?: string }) {
  const { ui, toggleEdit } = usePortal();
  const on = ui.edit === k;
  return (
    <button type="button" className={`edit-btn${on ? ' on' : ''}`} onClick={() => toggleEdit(k)}>
      {on ? '닫기' : `✎ ${label}`}
    </button>
  );
}

export function DraftBox({ d }: { d: Draft | null }) {
  const { role, isEditor, act } = usePortal();
  if (!d) return null;
  const mine = role === d.by;
  const discard = () => act(() => P.discard(role, d.id), (x) => (x.status === 'rejected' ? `${x.id} 반려` : `${x.id} 초안을 버렸습니다`));
  return (
    <div className="dbox" role="note">
      <div className="dbox-h">
        <b>초안 {d.id}</b>
        <BumpTag b={d.bump} />
        <span>
          {P.ROLES[d.by]} · {fmt(d.at)} · {d.requested ? '배포 요청됨 · 관리자 배포 대기' : '작성 중 · 미리보기 확인 후 배포 요청'}
        </span>
      </div>
      <ul>
        {d.lines.map((l, i) => (
          <li key={i}>{l}</li>
        ))}
      </ul>
      <div className="row">
        {mine && !d.requested ? (
          <button className="btn2 primary sm" onClick={() => act(() => P.requestDeploy(role, d.id), (x) => `${x.id} 배포 요청 · 관리자 배포 대기`)}>
            미리보기 확인 · 배포 요청
          </button>
        ) : null}
        {role === 'approver' && d.requested ? (
          <>
            <button className="btn2 primary sm" onClick={() => act(() => P.publish(role, [d.id], `${d.id} 개별 배포`, '수동'), (h) => `수동 배포 ${h.version}`)}>
              수동 배포
            </button>
            <button className="btn2 sm" onClick={discard}>
              반려
            </button>
          </>
        ) : null}
        {isEditor ? (
          <a className="lnk" href={role === 'approver' ? '#deploy' : '#my'}>
            {role === 'approver' ? '운영 서버 배포' : '내 변경'}
          </a>
        ) : null}
        {/* 초안 하나를 지우는 단추 = 휴지통(규칙서 Y-501): 줄 맨 오른쪽, 옆과 12(.row 사이 10 + 2) */}
        {mine ? <Button type="iconPlain" size="medium" icon="line/delete" label={`초안 ${d.id} 삭제`} title="삭제" style={{ marginLeft: 'var(--space-2)' }} onClick={discard} /> : null}
      </div>
    </div>
  );
}

/** 담당 역할에서만 보이는 열린 초안 */
export function Drafts({ type, target }: { type: P.DraftType; target?: string }) {
  const { isEditor } = usePortal();
  return isEditor ? <DraftBox d={P.openDraft(type, target)} /> : null;
}

export function RuleList({ list }: { list: Rule[] }) {
  return (
    <ul className="rl">
      {list.map((x) => (
        <li key={x.id}>
          <RuleCode id={x.id} />
          <span className="rk">{x.kind}</span>
          <p>
            {human(x.text)}
            <small>
              <UxRef r={x.doc} /> · {x.section}
            </small>
          </p>
        </li>
      ))}
    </ul>
  );
}

/** 이 카탈로그 코드의 근거가 되는 UX 패턴 가이드 문서 */
export function GuideChips({ code }: { code: string }) {
  const L = docsFor(code);
  if (!L.length) return null;
  return (
    <>
      <h3>UX 패턴 가이드</h3>
      <p className="chips gx-chips">
        {L.map((d) => (
          <a key={d.id} className="chip" href={`#${guideRoute(d.id)}`}>
            {d.title}
          </a>
        ))}
      </p>
    </>
  );
}

/** 한 대상에 걸린 규칙: 포털 규칙은 목록으로, UX 패턴 가이드의 권장 · 금지는 문서별로 접어서 */
export function RulesBlock({ list }: { list: Rule[] }) {
  const own = list.filter((r) => !r.source);
  const byDoc = new Map<string, Rule[]>();
  for (const r of list.filter((x) => x.source)) byDoc.set(r.doc, [...(byDoc.get(r.doc) || []), r]);
  return (
    <>
      {own.length ? (
        <>
          <h3>사용 규칙</h3>
          <RuleList list={own} />
        </>
      ) : null}
      {byDoc.size ? (
        <>
          <h3>UX 패턴 가이드 권장 · 금지</h3>
          {[...byDoc].map(([doc, L]) => (
            <details key={doc} className="gx-rules">
              <summary>
                <a href={`#${guideRoute(doc)}`} onClick={(e) => e.stopPropagation()}>
                  {guideDoc(doc)?.title || doc}
                </a>{' '}
                <span className="muted">
                  권장 {L.filter((r) => r.kind === '권장').length} · 금지 {L.filter((r) => r.kind === '금지').length}
                </span>
              </summary>
              <RuleList list={L} />
            </details>
          ))}
        </>
      ) : null}
    </>
  );
}

/** 두 번 눌러야 실행되는 버튼 (되돌리기 어려운 동작). submit이면 두 번째에 폼을 보낸다 */
export function ConfirmButton({ className, children, onConfirm, type = 'button' }: { className: string; children: ReactNode; onConfirm?: () => void; type?: 'button' | 'submit' }) {
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (!armed) return;
    const t = setTimeout(() => setArmed(false), 4000);
    return () => clearTimeout(t);
  }, [armed]);
  return (
    <button
      type={type}
      className={className}
      onClick={(e) => {
        if (!armed) {
          e.preventDefault();
          setArmed(true);
          return;
        }
        setArmed(false);
        if (type === 'button') onConfirm?.();
      }}
    >
      {armed ? '한 번 더 누르면 실행' : children}
    </button>
  );
}

export const LastUpdated = () => (
  <p className="updated">
    게시 {P.version()} · {fmt(P.history()[0].at)}
  </p>
);

// ---------- 페이지에서 바로 고치기 (에디터 모드) ----------

/** 이 페이지의 글이 어느 컴포넌트의 것인지 */
export const TextScope = createContext<{ key: string; name: string } | null>(null);

/** 글 자리의 지금 글: 담당에게는 초안 → 게시본 → 원래 글, 보기 역할에게는 게시본 → 원래 글 */
export function useText() {
  const scope = useContext(TextScope);
  const { textEdit } = usePortal();
  return (path: string, original: string) => {
    if (!scope) return original;
    const d = textEdit ? P.openDraft('text', scope.key) : null;
    return d?.after.fields[path] ?? P.publishedTexts(scope.key)[path] ?? original;
  };
}

/** 제목 줄 오른쪽 끝의 설명 편집 켜기/끄기 (DS 담당자) */
export function TextEditToggle() {
  const { can, textEdit, setTextEdit } = usePortal();
  if (!can('text') && !can('guide')) return null;
  return (
    <button type="button" className={`ed-toggle${textEdit ? ' on' : ''}`} aria-pressed={textEdit} onClick={() => setTextEdit(!textEdit)}>
      {textEdit ? '편집 끝내기' : '✎ 편집'}
    </button>
  );
}

/** 고칠 수 있는 글. 에디터 모드에서 "설명 편집"을 켜면 입력칸이 되고, 고친 글은 아래 띠의 "초안 저장"으로 한 번에 초안이 된다.
 *  관리자가 배포하면 모두에게 보인다 */
export function Editable({ path, value, label, as: Tag = 'span', className, onSave, placeholder, perm = 'comp' }: { path: string; value: string; label: string; as?: 'span' | 'p' | 'div' | 'h1'; className?: string; onSave?: (v: string) => unknown; placeholder?: string; /** onSave가 있을 때 고칠 수 있는 담당 (기본: 컴포넌트 = DS 담당자) */ perm?: P.EditType }) {
  const scope = useContext(TextScope);
  const { can, textEdit, pending, setPending } = usePortal();
  const get = useText();
  const shown = onSave ? value : get(path, value);
  const editable = textEdit && (onSave ? can(perm) : !!scope && can('text'));
  if (!editable) return <Tag className={className}>{shown ? lineBreaks(shown) : placeholder}</Tag>;
  const pk = `${scope?.key || ''}|${path}`;
  const cur = pending[pk]?.value ?? shown;
  return (
    <AutoText
      className={`ed-field${Tag === 'p' ? ' block' : ''}${Tag === 'h1' ? ' ed-title' : ''}${pending[pk] && cur !== shown ? ' changed' : ''}`}
      value={cur}
      placeholder={placeholder || label}
      aria-label={label}
      title={label}
      onChange={(v) => setPending((P0) => ({ ...P0, [pk]: { scopeKey: scope?.key || '', scopeName: scope?.name || '', path, label, before: shown, value: v, onSave } }))}
    />
  );
}

/** 글 길이에 맞춰 높이가 늘어나는 입력칸 */
function AutoText({ value, onChange, className, ...rest }: { value: string; onChange: (v: string) => void; className: string; placeholder?: string; 'aria-label': string; title: string }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight + 2}px`;
  }, [value]);
  return <textarea ref={ref} rows={1} className={className} value={value} onChange={(e) => onChange(e.target.value)} {...rest} />;
}

const lineBreaks = (t: string) => t.split('\n').map((p, i) => (i ? [<br key={i} />, p] : p));

/** 최근 추가 · 수정 표시 (catalog/updates.json) */
export function FlagChip({ code }: { code: string }) {
  const f = P.flagOf(code);
  if (!f) return null;
  return (
    <span className={`nv-flag is-${f.flag}`} title={`${f.at}${f.note ? ` · ${f.note}` : ''}`}>
      {f.flag}
    </span>
  );
}


// ---------- 편집 글의 자리 열쇠 (순서 번호 대신) ----------
// Figma에서 줄을 끼워 넣거나 순서를 바꿔도 고친 글이 제자리를 따라가게, 그 줄을 가리키는 고유한 값으로 저장한다.
/** 속성 조합 → 열쇠 (state=hover · type=round,size=large) */
export const propKey = (props?: Record<string, unknown>) => Object.entries(props || {}).map(([k, v]) => `${k}=${v}`).join(',') || 'base';
/** 고유 값이 없는 글(메모 · 목록 한 줄) → 처음 글의 짧은 지문 */
export const textKey = (t: string) => {
  let h = 0x811c9dc5;
  for (let i = 0; i < t.length; i++) {
    h ^= t.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(36);
};
