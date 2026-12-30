// UX 패턴 가이드 문서 한 편을 포털 형식으로 (#g-<id>): Overview(언제 쓰나) → 구성요소 · 동작 · 규격 → Do / Don't → 포털에서 이어지는 것.
// 놓이는 섹션(거버넌스 · UX 가이드라인 · Components)은 문서마다 정해져 있다.
import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { Head, RuleCode } from '../ui';
import { guideDoc, guideRoute, guideSource, inline, leadText, loadGuideDoc, shownDoc, guideRules } from '../guide';
import type { Block, GuideDoc, Place } from '../guide';
import { EXAMPLES } from '../examples';

/** 문서의 i번째 권장 · 금지 규칙 코드 (structure.json의 rules는 문서의 Do · Don't 순서와 같다) */
const ruleIdOf = (doc: string, kind: '권장' | '금지', i: number) => guideRules.filter((r) => r.doc === doc && r.kind === kind)[i]?.id;

export const PLACE_LABEL: Record<Place, string> = { start: 'UX 가이드라인 · 원칙', foundations: 'UX 가이드라인 · 화면 구조', patterns: 'UX 가이드라인 · 화면 가이드', blocks: 'Blocks · 블록 정의', components: 'Components', governance: '거버넌스' };

const Html = ({ as: Tag = 'span', text, className }: { as?: 'span' | 'p' | 'li' | 'td' | 'th'; text: string; className?: string }) => <Tag className={className} dangerouslySetInnerHTML={{ __html: inline(text) }} />;

function When({ use, avoid, useTitle, avoidTitle }: { use?: string[]; avoid?: { text: string; alt?: string }[]; useTitle?: string; avoidTitle?: string }) {
  if (!(use || []).length && !(avoid || []).length) return null;
  return (
    <div className="gd-when">
      {(use || []).length ? (
        <section className="gd-when-col gd-use">
          <h4>{useTitle || '이럴 때 사용합니다'}</h4>
          <ul>{use!.map((t, i) => <Html as="li" key={i} text={t} />)}</ul>
        </section>
      ) : null}
      {(avoid || []).length ? (
        <section className="gd-when-col gd-avoid">
          <h4>{avoidTitle || '다른 것을 사용합니다'}</h4>
          <ul>
            {avoid!.map((x, i) => (
              <li key={i}>
                <Html text={x.text} />
                {x.alt ? (
                  <>
                    {' '}
                    <span className="gd-alt">
                      → <Html text={x.alt} />
                    </span>
                  </>
                ) : null}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}

function BlockView({ b }: { b: Block }): ReactNode {
  switch (b.type) {
    case 'text':
      return <Html as="p" className="pt-text" text={b.text} />;
    case 'note':
      return (
        <div className="gx-note">
          <b>{b.title.replace(/\?$/, '')}</b>
          <Html as="p" text={b.text} />
        </div>
      );
    case 'list':
      return <ul className="gx-list">{b.items.map((t, i) => <Html as="li" key={i} text={t} />)}</ul>;
    case 'parts':
      return (
        <ol className="pt-parts">
          {b.items.map((x, i) => (
            <li key={i}>
              <span className="pt-num-badge">{x.n}</span>
              {x.name ? <strong dangerouslySetInnerHTML={{ __html: inline(x.name) }} /> : null}
              <Html text={x.desc} className={x.name ? undefined : 'gx-wide'} />
            </li>
          ))}
        </ol>
      );
    case 'table':
      return (
        <div className="table-wrap">
          <table className="data gx-table">
            <thead>
              <tr>{b.head.map((h, i) => <Html as="th" key={i} text={h} />)}</tr>
            </thead>
            <tbody>
              {b.rows.map((r, i) => (
                <tr key={i}>{r.map((c, j) => <Html as="td" key={j} text={c} />)}</tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    case 'cards':
      return (
        <div className="gx-cards">
          {b.items.map((c, i) => (
            <section key={i} className="gx-card">
              {c.tag ? <span className="gx-tag">{c.tag}</span> : null}
              <h4 dangerouslySetInnerHTML={{ __html: inline(c.title) }} />
              {c.body.map((t, j) => (
                <Html as="p" key={j} text={t} />
              ))}
              {c.chip ? <span className="gx-chip">{c.chip}</span> : null}
            </section>
          ))}
        </div>
      );
    case 'h':
      return <h3>{b.text}</h3>;
    case 'h4':
      return <h4>{b.text}</h4>;
    case 'when':
      return <When use={b.use} avoid={b.avoid} useTitle={b.use ? b.title : undefined} avoidTitle={b.avoid ? b.title : undefined} />;
    case 'source': {
      // 목업 · 예시 화면 절: 포털에 그린 예시가 있으면 그것만, 없으면 절째 뺀다(GuideBody) — 원본 가이드로 보내는 안내 칸은 두지 않는다
      const Ex = EXAMPLES[exampleKey(b)];
      return Ex ? <Ex /> : null;
    }
  }
}

const exampleKey = (b: { page: string; anchor: string }) => `${b.page}#${b.anchor}`;
/** 그릴 것이 남는 절만 (예시 화면 절인데 포털에 그린 예시가 없으면 뺀다) */
const shownSections = (d: GuideDoc) => d.sections.filter((s) => s.blocks.some((b) => b.type !== 'source' || EXAMPLES[exampleKey(b)]));

/** 문서 본문 (Overview · 절 · Do/Don't). 문서 페이지와 컴포넌트 페이지 안에서 같이 쓴다 */
export function GuideBody({ d, level = 2 }: { d: GuideDoc; level?: 2 | 3 }) {
  // 다른 페이지 안에 넣을 때는 목차에 잡히지 않게 한 단계 아래 제목으로
  const H = level === 2 ? 'h2' : 'h4';
  const S = level === 2 ? 'h3' : 'h5';
  return (
    <>
          {d.overview.length || d.when.use.length || d.when.avoid.length ? (
            <>
              <H>Overview</H>
              {d.overview.map((b, i) => <BlockView key={i} b={b} />)}
              <When {...d.when} />
            </>
          ) : null}
          {shownSections(d).map((s, i) => (
            <div key={i}>
              <H>{s.title}</H>
              {s.blocks.map((b, j) => <BlockView key={j} b={b} />)}
            </div>
          ))}
          {d.do.length || d.dont.length ? (
            <>
              <H>Do / Don't</H>
              <div className="gd-dodont">
                {d.do.length ? (
                  <section className="gd-do">
                    <S>Do · 이렇게 합니다</S>
                    <ul>
                      {d.do.map((t, i) => (
                        <li key={i}>
                          {ruleIdOf(d.id, '권장', i) ? <RuleCode id={ruleIdOf(d.id, '권장', i)!} /> : null} <Html text={t} />
                        </li>
                      ))}
                    </ul>
                  </section>
                ) : null}
                {d.dont.length ? (
                  <section className="gd-dont">
                    <S>Don't · 이건 피합니다</S>
                    <ul>
                      {d.dont.map((t, i) => (
                        <li key={i}>
                          {ruleIdOf(d.id, '금지', i) ? <RuleCode id={ruleIdOf(d.id, '금지', i)!} /> : null} <Html text={t} />
                        </li>
                      ))}
                    </ul>
                  </section>
                ) : null}
              </div>
            </>
          ) : null}
    </>
  );
}

/** 컴포넌트 · 블록 페이지 안의 UX 패턴 가이드: 문서마다 접어 두고 펼치면 본문을 그 자리에서 보여 준다 */
/** 넣을 가이드 나누기: 컴포넌트 · 블록 가이드는 본문을 펼쳐 보이고(own), 이 항목을 쓰는 패턴 · 모듈 문서는 링크로(rel) */
export function embedDocs(docs: string[]) {
  const isOwn = (id: string) => ['components', 'blocks'].includes(guideDoc(id)?.place || '') && guideDoc(id)!.targets[0] !== undefined;
  return { own: docs.filter(isOwn), rel: docs.filter((id) => guideDoc(id) && !isOwn(id) && shownDoc(id)) };
}

/** bare면 소제목(h3) 없이 (블록 페이지가 소제목 틀을 따로 둘 때) */
export function GuideEmbed({ docs, bare }: { docs: string[]; bare?: boolean }) {
  const { own, rel } = embedDocs(docs);
  if (!own.length && !rel.length) return null;
  return (
    <>
      {bare ? null : <h3>UX 패턴 가이드</h3>}
      {own.map((id) => (
        <EmbedDoc key={id} id={id} />
      ))}
      {rel.length ? (
        <p className="note">
          함께 보는 가이드{' '}
          {rel.map((id, i) => (
            <span key={id}>
              {i ? ' · ' : ''}
              <a href={`#${guideRoute(id)}`}>{guideDoc(id)!.title}</a>
            </span>
          ))}
        </p>
      ) : null}
    </>
  );
}

function EmbedDoc({ id }: { id: string }) {
  const meta = guideDoc(id);
  const [open, setOpen] = useState(false);
  const [d, setD] = useState<GuideDoc | null>(null);
  useEffect(() => {
    if (open && !d) loadGuideDoc(id).then(setD, () => {});
  }, [open, d, id]);
  if (!meta) return null;
  return (
    <details className="gx-embed" onToggle={(e) => setOpen((e.currentTarget as HTMLDetailsElement).open)}>
      <summary>
        <b>{meta.title}</b>
        {meta.lead ? <span className="muted"> · {leadText(meta.lead)}</span> : null}
      </summary>
      <div className="gx-embed-body">
        {d ? <GuideBody d={d} level={3} /> : <p className="note">불러오는 중…</p>}
        <p className="note">
          <a href={`#${guideRoute(id)}`}>이 가이드만 따로 보기 →</a>
        </p>
      </div>
    </details>
  );
}

export function GuidePage({ id }: { id: string }) {
  const meta = guideDoc(id)!;
  const [d, setD] = useState<GuideDoc | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    loadGuideDoc(id).then((x) => alive && setD(x), (e) => alive && setError(e.message));
    return () => {
      alive = false;
    };
  }, [id]);
  const related = meta.links.map(guideDoc).filter((x) => x && shownDoc(x.id)) as NonNullable<ReturnType<typeof guideDoc>>[];
  return (
    <>
      <Head
        eyebrow={`${PLACE_LABEL[meta.place]}${meta.group ? ` · ${meta.group}` : ''}`}
        title={meta.title}
        extra={
          <>
            {d?.lead ? <Html as="p" className="lead" text={d.lead} /> : null}
            <p className="gd-source">
              출처 UX 패턴 가이드 {guideSource.release} ·{' '}
              <a href={`${guideSource.url}pages/${id}.html`} target="_blank" rel="noopener">
                {meta.section} › {meta.title}
              </a>
            </p>
          </>
        }
      />
      {error ? <p className="error">문서를 불러오지 못했어요: {error}</p> : null}
      {d ? (
        <>
          <GuideBody d={d} />
          {related.length ? (
            <>
              <h2>함께 보기</h2>
              <p className="chips gx-chips">
                {related.map((r) => (
                  <a key={r.id} className="chip" href={`#${guideRoute(r.id)}`}>
                    {r.title}
                  </a>
                ))}
              </p>
            </>
          ) : null}
        </>
      ) : !error ? (
        <p className="note">불러오는 중…</p>
      ) : null}
    </>
  );
}
