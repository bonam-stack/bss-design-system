// 아이콘: Figma ❖ Icon(2409:27235)의 마스터 컴포넌트 · 제작 사이즈(IconSlot · ColorIconSlot). 검색 · 크기별 보기 · SVG 복사.
// 아이콘을 누르면 DS Modal(정보 한 덩어리 창 576, M-10 ②)로 크기별 보기 · 코드 · 출처를 보인다. 닫으면 누른 타일로 초점이 돌아간다.
import { useState } from 'react';
import { Modal, tok } from '../../ds';
import { icons } from '../data';
import type { IconEntry } from '../data';
import { CopyBtn, CopyButton, Head, figmaUrl } from '../ui';
import { repoSources } from '../live';
import * as P from '../portal/store';
import { takeSearch } from '../nav';

/** 코드 이름 (svg/line/calendar.svg → line/calendar): 컴포넌트는 <Icon name="line/calendar">로 쓴다 */
const codeName = (i: IconEntry) => (i.file || '').replace(/^svg\//, '').replace(/\.svg$/, '');
/** 이 아이콘을 코드에서 쓰는 컴포넌트 (src/ds/components/*.tsx 원본에서 찾는다) */
const usersOf = (i: IconEntry) => {
  const n = codeName(i);
  if (!n) return [];
  return Object.entries(repoSources)
    .filter(([, src]) => src.includes(`'${n}'`) || src.includes(`"${n}"`))
    .map(([f]) => f.replace(/^.*\/(\w+)\.tsx$/, '$1'));
};
const kebab = (s: string) => s.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();

/** 제작 사이즈 (Figma IconSlot size 변형) */
const SIZES = icons.slots[0]?.sizes.map((x) => x.size) ?? [16, 20, 24];
const sized = (svg: string, px: number) => svg.replace(/width="\d+" height="\d+"/, `width="${px}" height="${px}"`);
/** 아이콘이 든 종류의 제목 (Outlined Icon · Filled Icon · Colored Icon): 검색은 종류 › 그룹 › 이름 차례로 찾는다 (Y-569) */
const sectionTitle = (i: IconEntry) => icons.sections.find((sec) => sec.style === i.style)?.title || '';
/** 아이콘 창 폭: 정보 한 덩어리 창 576 (M-10 ② · Y-452 ①). DS Modal size에 576이 없어 small(720)의 0.8로 폭만 준다 */
const ICON_POP_WIDTH = `calc(${tok('modal-small-size-width')} * 0.8)`;

export function IconsPage() {
  const [q, setQ] = useState(() => takeSearch('icons'));
  // 창에 보일 아이콘은 닫히는 움직임 동안에도 남겨 두고, 여닫기는 open으로 한다
  const [current, setCurrent] = useState<IconEntry | null>(null);
  const [open, setOpen] = useState(false);
  const query = q.trim().toLowerCase();
  const match = (i: IconEntry) => !query || query.split(/\s+/).every((w) => `${sectionTitle(i)} ${i.group} ${i.name} ${i.style} ${i.figmaName}`.toLowerCase().includes(w));
  const sections = icons.sections
    .map((sec) => {
      const inSec = icons.icons.filter((i) => i.style === sec.style && match(i));
      if (!inSec.length) return null;
      return (
        <div key={sec.style}>
          <h2>
            {sec.title} <span className="count">{inSec.length}</span>
          </h2>
          <p className="note">{sec.description}</p>
          {sec.groups.map((g) => {
            const items = inSec.filter((i) => i.group === g);
            if (!items.length) return null;
            return (
              <div key={g}>
                <h3>
                  {g} <span className="count">{items.length}</span>
                </h3>
                <div className="icon-grid">
                  {items.map((i) => (
                    <button
                      key={i.key}
                      className={`tile${i.onDark ? ' on-dark' : ''}`}
                      title={i.figmaName}
                      onClick={(e) => {
                        // 누른 타일에 초점을 두어야 창이 닫힐 때 DS 층이 이 타일로 돌려준다 (누를 때 초점을 주지 않는 브라우저도 같게)
                        e.currentTarget.focus();
                        setCurrent(i);
                        setOpen(true);
                      }}
                    >
                      <span className="glyph" aria-hidden="true" dangerouslySetInnerHTML={{ __html: i.svg || '' }} />
                      <span className="tile-name">{i.name}</span>
                      {usersOf(i).length ? <span className="tile-use" title={`쓰는 컴포넌트: ${usersOf(i).join(' · ')}`}>{usersOf(i).length}</span> : null}
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      );
    })
    .filter(Boolean);
  return (
    <>
      <Head
        eyebrow="Foundations"
        title="아이콘"
        extra={
          <>
            <p className="lead">
              DS 라이브러리 ❖ Icon의 마스터 컴포넌트 {icons.icons.length}개입니다. 컴포넌트 코드는 <code>&lt;Icon name="line/…"&gt;</code>로 이 파일을 그대로 쓰고, 타일의 숫자는 그 아이콘을 쓰는 컴포넌트 수입니다. Outlined·Filled는 <code>currentColor</code>라 글자색을 따라가고, Colored는 원본 색을 유지합니다. 기준 크기는 {icons.size}×{icons.size}입니다.
            </p>
            <div className="meta">
              <a className="chip" href={figmaUrl(icons.figma.fileKey, icons.figma.nodeId)} target="_blank" rel="noopener">
                Figma DS 라이브러리 ❖ Icon ↗
              </a>
            </div>
          </>
        }
      />
      <h2>제작 사이즈</h2>
      <p className="note">아이콘은 {icons.size}×{icons.size}로 그리고, 화면에는 슬롯에 넣어 아래 {SIZES.length}가지 크기로 씁니다. 크기는 괄호 안의 토큰으로 지정합니다.</p>
      <ul className="slot-list">
        {icons.slots.map((sl) => (
          <li key={sl.name}>
            <b>{sl.name}</b>{' '}
            <a className="count" href={figmaUrl(icons.figma.fileKey, sl.nodeId)} target="_blank" rel="noopener">
              Figma ↗
            </a>
            <span>{sl.description}</span>
          </li>
        ))}
      </ul>
      {/* 크기 한 줄에 토큰과 슬롯별 예시를 나란히 (슬롯은 같은 크기 단계를 쓴다). 점선 상자 = 슬롯 크기 */}
      <div className="table-wrap">
        <table className="data slot-table">
          <thead>
            <tr>
              <th>크기</th>
              <th>토큰</th>
              {icons.slots.map((sl) => (
                <th key={sl.name}>{sl.name}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {SIZES.map((size) => (
              <tr key={size}>
                <td className="slot-px">{size}px</td>
                <td>
                  <CopyBtn value={icons.slots[0]?.sizes.find((x) => x.size === size)?.token || ''} />
                </td>
                {icons.slots.map((sl) => {
                  const sample = icons.icons.find((i) => sl.styles.includes(i.style) && i.svg);
                  const x = sl.sizes.find((y) => y.size === size);
                  return (
                    <td key={sl.name} className={`slot-ex${sample?.onDark ? ' on-dark' : ''}`}>
                      {x ? <span className="isz-box" style={{ width: size, height: size }} dangerouslySetInnerHTML={{ __html: sized(sample?.svg || '', size) }} /> : '-'}
                      {x && x.token !== icons.slots[0]?.sizes.find((y) => y.size === size)?.token ? <CopyBtn value={x.token} /> : null}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="toolbar" style={{ marginTop: 24 }}>
        <input type="search" className="search" placeholder="종류, 그룹, 이름 검색 (예: Outlined, Status, arrow)" aria-label="아이콘 검색" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      <div id="iconList">{sections.length ? sections : <p className="note">찾는 아이콘이 없습니다. 다른 이름이나 그룹으로 검색해 보세요.</p>}</div>
      {current ? (
        <Modal
          open={open}
          portal
          className="icon-pop"
          title={current.name}
          showHeaderActions={false}
          showContentPadding
          onClose={() => setOpen(false)}
          style={{ width: ICON_POP_WIDTH }}
          content={
            <div className="icon-pop-body">
              <div className={`sizes${current.onDark ? ' on-dark' : ''}`}>
                {SIZES.map((s) => (
                  <figure key={s}>
                    <span dangerouslySetInnerHTML={{ __html: sized(current.svg || '', s) }} />
                    <figcaption>{s}px</figcaption>
                  </figure>
                ))}
              </div>
              <dl className="dl">
                <dt>종류 › 그룹</dt>
                <dd>
                  {sectionTitle(current) || current.style} › {current.group}
                </dd>
                <dt>코드</dt>
                <dd>
                  <CopyBtn value={`<Icon name="${codeName(current)}" />`} />
                </dd>
                <dt>쓰는 컴포넌트</dt>
                <dd>
                  {usersOf(current).length
                    ? usersOf(current).map((n, k) => {
                        const it = P.itemByKey(kebab(n));
                        return (
                          <span key={n}>
                            {k ? ' · ' : ''}
                            {it ? <a href={`#${it.code}`}>{n}</a> : n}
                          </span>
                        );
                      })
                    : '아직 쓰는 컴포넌트 없음'}
                </dd>
                <dt>파일</dt>
                <dd>{current.file ? <CopyBtn value={`icons/${current.file}`} /> : '디자인 포털에서 배포 (SVG는 포털이 보관)'}</dd>
                <dt>Figma 레이어</dt>
                <dd className="mono">{current.figmaName}</dd>
                <dt>노드 ID</dt>
                <dd>
                  <a className="mono" href={figmaUrl(icons.figma.fileKey, current.nodeId)} target="_blank" rel="noopener">
                    {current.nodeId} ↗
                  </a>
                </dd>
                <dt>컴포넌트 키</dt>
                <dd>
                  <CopyBtn value={current.key} /> <span className="note">DS 라이브러리</span>
                </dd>
                <dt>색</dt>
                <dd>{current.style === 'colored' ? '원본 색 고정' : 'currentColor (글자색을 따름)'}</dd>
                {current.description ? (
                  <>
                    <dt>설명</dt>
                    <dd>{current.description}</dd>
                  </>
                ) : null}
              </dl>
            </div>
          }
          trailingActions={
            <>
              <CopyButton size="large" label="SVG 복사" text={current.svg || ''} disabled={!current.svg} />
              <CopyButton size="large" label="이름 복사" title={`아이콘 이름 ${codeName(current)} (코드의 name 값)`} text={codeName(current)} />
            </>
          }
        />
      ) : null}
    </>
  );
}
