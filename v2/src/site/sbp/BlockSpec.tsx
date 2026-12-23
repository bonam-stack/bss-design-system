// SB 블록 문서의 인터랙션 정책 · 필수값 설정 (02 Properties) · 컴포넌트 키 변형 목록 · block.json 받기 (04 개발 정보)
// 데이터는 blockjson.ts (디스크립션 원문을 나눔 · catalog/sb-keys.json). 블록 페이지가 디스크립션 · 키를 한꺼번에 불러와 넘긴다
import { Badge, Button } from '../../ds';
import { CopyBtn, download, toast } from '../ui';
import { loadDescriptions } from './data';
import { blockJson, loadKeys } from './blockjson';
import type { SbInteraction, SbKeyComp, SbRequired, SbRequiredKind } from './blockjson';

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

/** 02 Properties › 인터랙션 정책: 디스크립션의 (조건) · (이벤트) · (액션) · (대상/값) 묶음을 그대로 나눈 표 */
export function InteractionTable({ list: I }: { list: SbInteraction[] }) {
  return (
    <>
      <p className="note">디스크립션의 (조건) · (이벤트) · (액션) · (대상/값)을 그대로 나눈 표입니다. 번호는 상태 그림 · 디스크립션 번호와 같습니다.</p>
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
  );
}

/** 02 Properties › 필수값 설정: 디스크립션에서 필수 · 선택 · 제출 조건을 적은 줄 (구분은 글자로 나눔, 내용은 원문 그대로) */
export function RequiredTable({ list: R }: { list: SbRequired[] }) {
  return (
    <>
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
  );
}

export function VariantList({ c }: { c: SbKeyComp }) {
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

/** 04 개발 정보 첫 줄: 레이어 ID · Figma 마스터 · 컴포넌트 키 · 인터랙션 정책 · 필수값 설정을 한 파일로 */
export function BlockJsonBar({ id }: { id: string }) {
  const save = async () => {
    const [m, k] = await Promise.all([loadDescriptions(), loadKeys()]);
    download(`${id}.block.json`, JSON.stringify(blockJson(id, m[id] || [], k), null, 2) + '\n', 'application/json');
    toast('block.json을 내려받았어요');
  };
  return (
    <p className="sbp-bj">
      <b>block.json</b>
      <span>레이어 ID · Figma 마스터 · 컴포넌트 키 · 인터랙션 정책 · 필수값 설정을 한 파일로 받습니다.</span>
      <Button className="sbp-bj-go" type="text" appearance="accent" size="medium" label="받기" showTrailingIcon trailingIcon="line/download" onClick={save} />
    </p>
  );
}
