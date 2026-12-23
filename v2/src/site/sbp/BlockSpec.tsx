// SB 블록 문서의 인터랙션 정책 · 필수값 설정 (03 Guidelines) · 컴포넌트 키 · block.json 받기 (04 개발 정보)
// 데이터는 blockjson.ts (디스크립션 원문을 나눔 · catalog/sb-keys.json)
import { useEffect, useState } from 'react';
import { Badge, Button } from '../../ds';
import { CodeLink, CopyBtn, download, toast } from '../ui';
import { loadDescriptions } from './data';
import type { SbDescRow } from './data';
import { blockJson, interactionsOf, loadKeys, requiredOf } from './blockjson';
import type { SbKeyComp, SbKeys, SbRequiredKind } from './blockjson';

function useRows(id: string) {
  const [rows, setRows] = useState<SbDescRow[] | null | undefined>(undefined);
  useEffect(() => {
    let on = true;
    setRows(undefined);
    loadDescriptions().then((m) => on && setRows(m[id] || null));
    return () => {
      on = false;
    };
  }, [id]);
  return rows;
}

function useKeys() {
  const [k, setK] = useState<SbKeys | null>(null);
  useEffect(() => {
    let on = true;
    loadKeys().then((v) => on && setK(v));
    return () => {
      on = false;
    };
  }, []);
  return k;
}

const KIND_TONE: Record<SbRequiredKind, 'danger' | 'neutral' | 'attention' | 'info' | 'warning'> = {
  필수: 'danger',
  선택: 'neutral',
  조건부: 'attention',
  '제출 · 검증': 'info',
  '확정 필요': 'warning',
  규칙: 'neutral',
};

/** 같은 번호가 이어지면 번호 · 대상은 첫 줄에만, 묶음 안에서는 줄 사이 선을 뺀다 */
const firstOf = <T extends { num: string }>(L: T[], i: number) => i === 0 || L[i - 1].num !== L[i].num;
const moreOf = <T extends { num: string }>(L: T[], i: number) => (i < L.length - 1 && L[i + 1].num === L[i].num ? 'more' : undefined);

/** 03 Guidelines › 인터랙션 정책 · 필수값 설정. head면 Guidelines 제목도 그린다(스펙에 사용 기준 · 규칙이 없는 블록) */
export function SbPolicy({ id, head }: { id: string; head?: boolean }) {
  const rows = useRows(id);
  if (!rows) return null;
  const I = interactionsOf(rows);
  const R = requiredOf(rows);
  if (!I.length && !R.length) return null;
  return (
    <>
      {head ? <h2 className="sec-n">Guidelines</h2> : null}
      {I.length ? (
        <>
          <h3 id="sb-interaction">인터랙션 정책</h3>
          <p className="note">디스크립션의 (조건) · (이벤트) · (액션) · (대상/값)을 그대로 나눈 표입니다. 번호는 상태 그림 · 디스크립션 번호와 같습니다. {I.length}건</p>
          <div className="tw">
            <table className="data sbp-pol">
              <thead>
                <tr>
                  <th>번호 · 대상</th>
                  <th>조건</th>
                  <th>이벤트</th>
                  <th>액션</th>
                  <th>대상 · 값</th>
                </tr>
              </thead>
              <tbody>
                {I.map((x, i) => (
                  <tr key={i} className={moreOf(I, i)}>
                    <td className="sbp-pol-t">{firstOf(I, i) ? <><b>{x.num}</b> {x.target}</> : null}</td>
                    <td>{x.when || '—'}</td>
                    <td>{x.event}</td>
                    <td>{x.action}</td>
                    <td>
                      {x.value}
                      {x.notes.map((n, j) => (
                        <span key={j} className="sbp-pol-note">{n}</span>
                      ))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : null}
      {R.length ? (
        <>
          <h3 id="sb-required">필수값 설정</h3>
          <p className="note">디스크립션에서 필수 · 선택 · 제출 조건을 적은 줄을 모은 표입니다. 구분은 글자로 나눈 것이고, 내용은 원문 그대로입니다.</p>
          <div className="tw">
            <table className="data sbp-pol">
              <thead>
                <tr>
                  <th>번호 · 대상</th>
                  <th>구분</th>
                  <th>내용</th>
                </tr>
              </thead>
              <tbody>
                {R.map((x, i) => (
                  <tr key={i} className={moreOf(R, i)}>
                    <td className="sbp-pol-t">{firstOf(R, i) ? <><b>{x.num}</b> {x.target}</> : null}</td>
                    <td className="sbp-pol-k">
                      <Badge type="basic" tone={KIND_TONE[x.kind]} label={x.kind} />
                    </td>
                    <td>{x.text}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : null}
    </>
  );
}

function VariantList({ c }: { c: SbKeyComp }) {
  if (!c.variants?.length) return <span className="note">스펙에 속성 조합이 없음</span>;
  return (
    <ul className="sbp-keys-v">
      {c.variants.map((v) => (
        <li key={v.spec}>
          <code>{v.spec}</code>
          {v.key ? (
            <CopyBtn value={v.key} />
          ) : (
            <span className="sbp-keys-miss">
              <Badge type="basic" tone="warning" label="DS 변형 없음" /> {v.miss?.join(' · ')}
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}

/** 04 개발 정보 › 컴포넌트 키 (Figma 컴포넌트 세트 키 + 블록이 쓰는 속성 조합의 변형 키) */
export function SbKeysView({ id }: { id: string }) {
  const k = useKeys();
  const list = k?.blocks[id];
  if (!k) return <p className="note">컴포넌트 키 불러오는 중…</p>;
  if (!list?.length) return null;
  return (
    <>
      <h3 id="sb-keys">컴포넌트 키</h3>
      <p className="note">
        이 블록이 쓰는 DS 컴포넌트의 Figma 키입니다(BSS DS Library 파일 {k.fileKey}). 컴포넌트 키는 세트 키, 변형 키는 블록 스펙에 적힌 속성 조합과 맞는 변형의 키입니다. 누르면 복사합니다.
      </p>
      <div className="tw">
        <table className="data sbp-pol">
          <thead>
            <tr>
              <th>컴포넌트</th>
              <th>컴포넌트 키</th>
              <th>블록에서 쓰는 속성 조합 → 변형 키</th>
            </tr>
          </thead>
          <tbody>
            {list.map((c) => (
              <tr key={c.name}>
                <td className="sbp-pol-t">{c.ds ? <CodeLink code={c.ds} /> : <>{c.name} <Badge type="basic" tone="attention" label="DS에 없음" /></>}</td>
                <td className="sbp-keys-k">{c.componentKey ? <CopyBtn value={c.componentKey} /> : '—'}</td>
                <td>{c.ds ? <VariantList c={c} /> : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

/** 04 개발 정보 첫 줄: 레이어 ID · Figma 마스터 · 컴포넌트 키 · 인터랙션 정책 · 필수값 설정을 한 파일로 */
export function BlockJsonBar({ id }: { id: string }) {
  const save = async () => {
    const [m, k] = await Promise.all([loadDescriptions(), loadKeys()]);
    download(`${id}.block.json`, JSON.stringify(blockJson(id, m[id] || [], k), null, 2) + '\n', 'application/json');
    toast('block.json을 내려받았어요');
  };
  return (
    <p className="sbp-diffbar sbp-bj">
      <b>block.json</b>
      <span>레이어 ID · Figma 마스터 · 컴포넌트 키 · 인터랙션 정책 · 필수값 설정을 한 파일로 받습니다.</span>
      <Button className="sbp-diffbar-go" type="text" appearance="accent" size="medium" label="받기" showTrailingIcon trailingIcon="line/download" onClick={save} />
    </p>
  );
}
