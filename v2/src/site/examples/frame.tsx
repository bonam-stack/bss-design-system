// UX 패턴 가이드 「실제 예시」 화면의 공통 틀. 원본 가이드의 목업(로그인 필요)을 대신해 DS 컴포넌트(src/ds)로 다시 그린 작은 업무 화면.
// 화면 안 값(상품명 · 고객명 · 금액 등)은 예시 데이터이고, 배치는 원본 목업의 패턴 구조만 따른다(레이아웃 · 디자인 확정 아님).
import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { Badge, Button, GridCell, GridHeader, GridNumber, GridRowHeader, GridText, Toast, tok } from '../../ds';
import type { CheckboxSelection } from '../../ds';
import type { BadgeTone } from '../../ds/components/Badge';
import { textStyle } from '../../ds/shared';

/** 예시 한 장: 머리(이름 · 처음으로) + 장면 고르기(scenes, 화면 밖) + 화면(본문 · 옆 패널 · 위 레이어 · 토스트) */
export function ExFrame({ title, onReset, children, scenes, side, layer, toast }: { title: string; onReset?: () => void; children: ReactNode; scenes?: ReactNode; side?: ReactNode; layer?: ReactNode; toast?: string }) {
  return (
    <figure className="gx-ex">
      <figcaption className="gx-ex-cap">
        <span>
          <b>{title}</b> · 예시 화면, 직접 눌러 보세요
        </span>
        {onReset ? <Button type="text" appearance="base" label="처음으로" onClick={onReset} /> : null}
      </figcaption>
      {scenes ? <div className="gx-ex-scenes">{scenes}</div> : null}
      <div className="gx-ex-screen">
        <div className="gx-ex-page">{children}</div>
        {side ? <div className="gx-ex-side">{side}</div> : null}
        {layer ? <div className="gx-ex-layer">{layer}</div> : null}
        {toast ? (
          <div className="gx-ex-toast" role="status">
            <Toast status="success" message={toast} />
          </div>
        ) : null}
      </div>
      <p className="gx-ex-note">※ 예시 데이터로 그린 화면입니다. 레이아웃 · 디자인은 확정이 아니며 패턴 구조만 참고합니다.</p>
    </figure>
  );
}

/** 화면 제목 줄 (작은 경로 + 제목) */
export function ExTitle({ path, title }: { path: string; title: string }) {
  return (
    <div style={{ display: 'grid', gap: tok('space-4') }}>
      <span style={{ ...textStyle('caption-12-400'), color: tok('color-fg-neutral-muted-default') }}>{path}</span>
      <h4 style={{ margin: 0, ...textStyle('title-16-700'), color: tok('color-fg-neutral-strongest') }}>{title}</h4>
    </div>
  );
}

/** 잠깐 보였다 사라지는 토스트 문구 */
export function useToast(ms = 2400): [string, (m: string) => void] {
  const [msg, setMsg] = useState('');
  useEffect(() => {
    if (!msg) return;
    const t = setTimeout(() => setMsg(''), ms);
    return () => clearTimeout(t);
  }, [msg, ms]);
  return [msg, setMsg];
}

export interface ExCol {
  label: string;
  align?: 'left' | 'center' | 'right';
  w?: string;
}
/** 칸 값: 글자는 GridText, '#'로 시작하면 숫자(GridNumber), [글자, 톤]은 상태 배지 */
export type ExCell = string | [string, BadgeTone];

function cell(v: ExCell, align: ExCol['align']) {
  if (Array.isArray(v)) return <Badge type="basic" tone={v[1]} size="small" label={v[0]} />;
  return v.startsWith('#') ? <GridNumber value={v.slice(1)} /> : <GridText text={v} align={align} />;
}

/** 행 선택 표: 맨 앞 체크박스(머리 = 전체 선택), 행 어디를 눌러도 선택이 바뀐다. select를 빼면 행을 누르는 표(onRow) */
export function ExTable({ cols, rows, selected, onSelect, onRow, active }: { cols: ExCol[]; rows: { key: string; cells: ExCell[] }[]; selected?: string[]; onSelect?: (keys: string[]) => void; onRow?: (key: string) => void; active?: string }) {
  const select = !!onSelect;
  const sel = selected || [];
  const all: CheckboxSelection = sel.length === 0 ? 'unchecked' : sel.length === rows.length ? 'checked' : 'indeterminate';
  const toggle = (k: string) => onSelect?.(sel.includes(k) ? sel.filter((x) => x !== k) : [...sel, k]);
  const tmpl = [select ? tok('size-44') : null, ...cols.map((c) => c.w || 'minmax(0, 1fr)')].filter(Boolean).join(' ');
  return (
    <div className="gx-ex-table" style={{ display: 'grid', gridTemplateColumns: tmpl, minWidth: 0 }}>
      {select ? <GridHeader content="checkbox" align="center" selection={all} onSelectionChange={() => onSelect?.(all === 'checked' ? [] : rows.map((r) => r.key))} width="100%" /> : null}
      {cols.map((c, i) => (
        <GridHeader key={i} label={c.label} align={c.align} showSort={false} showLeadingSpace={c.align !== 'right'} showTrailingSpace={c.align === 'right'} width="100%" />
      ))}
      {rows.map((r) => {
        const on = sel.includes(r.key) || active === r.key;
        const st = on ? 'selected' : 'default';
        const click = () => (select ? toggle(r.key) : onRow?.(r.key));
        return (
          <div key={r.key} className="gx-ex-row" style={{ display: 'contents' }} onClick={click}>
            {select ? <GridRowHeader type="checkbox" state={st} selection={sel.includes(r.key) ? 'checked' : 'unchecked'} onSelectionChange={() => toggle(r.key)} onClick={(e) => e.stopPropagation()} width="100%" /> : null}
            {r.cells.map((v, ci) => (
              <GridCell key={ci} align={cols[ci]?.align} state={st} showLeadingSpace={cols[ci]?.align !== 'right'} showTrailingSpace={cols[ci]?.align === 'right'} width="100%">
                {cell(v, cols[ci]?.align)}
              </GridCell>
            ))}
          </div>
        );
      })}
    </div>
  );
}

/** 표 위 액션 줄: 왼쪽(선택 처리) · 오른쪽(비선택 액션 · CTA) */
export function ExBar({ left, right }: { left?: ReactNode; right?: ReactNode }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: tok('space-8'), flexWrap: 'wrap' }}>
      {left}
      <span style={{ flex: '1 1 0' }} />
      {right}
    </div>
  );
}

/** 빈 자리 안내 (조회 전 · 결과 없음) */
export function ExEmpty({ title, text }: { title: string; text?: string }) {
  return (
    <div style={{ display: 'grid', justifyItems: 'center', gap: tok('space-4'), padding: `${tok('space-40')} ${tok('space-16')}`, textAlign: 'center' }}>
      <b style={{ ...textStyle('label-14-600'), color: tok('color-fg-neutral-strong') }}>{title}</b>
      {text ? <span style={{ ...textStyle('caption-12-400'), color: tok('color-fg-neutral-muted-default') }}>{text}</span> : null}
    </div>
  );
}

/** 원 단위 금액 */
export const won = (n: number) => n.toLocaleString('ko-KR');
