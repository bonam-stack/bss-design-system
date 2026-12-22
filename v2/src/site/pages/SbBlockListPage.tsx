// SB라이브러리 › Block List: 전체 표(#sb-list)와 블록 한 개(#sbl-<레이어 ID>). 그림은 Figma 견본 그대로.
import { CodeLink, CopyBtn, Head, St, Table, UxRef, figmaUrl, joinNodes } from '../ui';
import { guideDoc } from '../guide';
import { SBL_STATUS, sblBlocks, sblById, sblGroups, sblHasDoc, sblImg, sblOf, sblRoute, sblSource } from '../sbl/data';
import type { SblBlock, SblStatus } from '../sbl/data';
import { sbRoute } from '../sbp/data';

const TONE: Record<SblStatus, string> = { ready: 'ok', tbd: 'wait', todo: 'hold', off: 'ng' };
const Status = ({ b }: { b: SblBlock }) => <St c={TONE[b.status]} t={SBL_STATUS[b.status]} />;
const SbLinks = ({ ids }: { ids: string[] }) => <>{joinNodes(ids.map((s) => <a key={s} href={`#${sbRoute(s)}`}>{s}</a>), ' · ')}</>;
const DsLinks = ({ codes }: { codes: string[] }) => <>{joinNodes(codes.map((c) => <CodeLink key={c} code={c} />), ' · ')}</>;
const Name = ({ b }: { b: SblBlock }) => (sblHasDoc(b) ? <a href={`#${sblRoute(b.id)}`}>{b.name}</a> : <>{b.name}</>);

/** 이 SB 블록 · DS 항목의 Figma 레이어 ID (없으면 아무것도 그리지 않음) */
export function LayerIds({ code }: { code: string }) {
  const L = sblOf(code);
  if (!L.length) return null;
  return (
    <>
      <h3>Figma 레이어 ID</h3>
      <p className="chips">{joinNodes(L.map((b) => <a key={b.id} className="mono" href={`#${sblRoute(b.id)}`}>{b.layerId}</a>), ' · ')}</p>
    </>
  );
}

export function SbBlockList() {
  return (
    <>
      <Head eyebrow="SB라이브러리" title="Block List" lead="SB를 그릴 때 쓰는 블록과 패턴, 그리고 Figma 레이어 ID입니다." />
      <p className="note">
        출처는 Figma {sblSource.name} v{sblSource.version}({sblSource.date})입니다. 레이어 ID의 <code>#b-ps-</code>는 PC Shell, <code>#b-ms-</code>는 Mobile Shell 블록입니다.{' '}
        <a href={figmaUrl(sblSource.fileKey, sblSource.nodeId)} target="_blank" rel="noopener">Figma에서 보기</a>
      </p>
      {sblGroups.map((g) => {
        const L = sblBlocks.filter((b) => b.group === g);
        return (
          <div key={g}>
            <h2>
              {g} <span className="count">{L.length}</span>
            </h2>
            <Table
              cols={['레이어 ID', '이름', '상태', 'SB 블록', 'DS라이브러리']}
              rows={L.map((b) => (
                <tr key={b.id}>
                  <td className="nowrap">{b.layerId ? <code>{b.layerId}</code> : <span className="muted">미정</span>}</td>
                  <td>
                    <Name b={b} />
                    {b.isNew ? <> <St c="ai" t={`New v${sblSource.version}`} /></> : null}
                  </td>
                  <td className="nowrap"><Status b={b} /></td>
                  <td>{b.sb.length ? <SbLinks ids={b.sb} /> : <span className="muted">없음</span>}</td>
                  <td>{b.ds.length ? <DsLinks codes={b.ds} /> : <span className="muted">없음</span>}</td>
                </tr>
              ))}
            />
          </div>
        );
      })}
    </>
  );
}

export function SbBlockPage({ b }: { b: SblBlock }) {
  const docs = b.docs.filter((d) => guideDoc(d));
  const usedIn = b.layerId ? sblBlocks.filter((x) => x.id !== b.id && x.inner.includes(b.id)) : [];
  return (
    <>
      <Head
        eyebrow="SB라이브러리 · Block List"
        title={b.name}
        extra={
          <p className="sbl-meta">
            {b.layerId ? (
              <CopyBtn value={b.layerId} />
            ) : (
              <span className="muted">레이어 ID 미정</span>
            )}
            <Status b={b} />
            {b.isNew ? <St c="ai" t={`New v${sblSource.version}`} /> : null}
          </p>
        }
      />
      {b.images.map((i) => (
        <figure key={i.file} className="sbl-fig">
          {i.caption ? <figcaption>{i.caption}</figcaption> : null}
          <a href={sblImg(i.file)} target="_blank" rel="noopener" title="원본 크기로 보기">
            <img src={sblImg(i.file)} width={i.w} height={i.h} alt={`${b.name} Figma 견본${i.caption ? ` · ${i.caption}` : ''}`} />
          </a>
        </figure>
      ))}
      {b.inner.length ? (
        <>
          <h2 className="sec-n">Anatomy</h2>
          <h3>안에 든 블록</h3>
          <Table
            cols={['레이어 ID', '이름']}
            rows={b.inner.map((id) => {
              const x = sblById(id);
              return (
                <tr key={id}>
                  <td className="nowrap"><code>#{id}</code></td>
                  <td>{x ? <Name b={x} /> : <span className="muted">Block List에 없는 레이어</span>}</td>
                </tr>
              );
            })}
          />
        </>
      ) : null}
      {b.notes.length || docs.length ? (
        <>
          <h2 className="sec-n">Guidelines</h2>
          {b.notes.length ? (
            <>
              <h3>Figma 안내</h3>
              <ul>{b.notes.map((n) => <li key={n}>{n}</li>)}</ul>
            </>
          ) : null}
          {docs.length ? (
            <>
              <h3>UX 패턴 가이드</h3>
              <p className="chips">{joinNodes(docs.map((d) => <UxRef key={d} r={d} />), ' · ')}</p>
            </>
          ) : null}
        </>
      ) : null}
      <h2 className="sec-n">개발 정보</h2>
      <dl className="kv">
        <dt>SB 블록</dt>
        <dd>{b.sb.length ? <SbLinks ids={b.sb} /> : '없음'}</dd>
        <dt>DS라이브러리</dt>
        <dd>{b.ds.length ? <DsLinks codes={b.ds} /> : '없음'}</dd>
        <dt>쓰는 DS 컴포넌트</dt>
        <dd>{b.components.length ? <DsLinks codes={b.components} /> : '이름이 같은 DS 컴포넌트 없음'}</dd>
        <dt>Figma</dt>
        <dd><a href={figmaUrl(sblSource.fileKey, b.nodeId)} target="_blank" rel="noopener">Figma에서 보기</a></dd>
      </dl>
      {usedIn.length ? (
        <>
          <h2 className="sec-n">Usage</h2>
          <h3>이 블록이 든 블록 · 패턴</h3>
          <p className="chips">{joinNodes(usedIn.map((x) => <Name key={x.id} b={x} />), ' · ')}</p>
        </>
      ) : null}
    </>
  );
}
