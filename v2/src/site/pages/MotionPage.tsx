// 스타일 › 모션: 인터랙션 토큰(시간 · 곡선 · 역할)과 규칙. 값은 tokens/interaction/interaction.tokens.json, 글은 guide.json, 쓰는 컴포넌트는 토큰 추적(catalog/token-usage.json)에서 온다.
import { useEffect, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import guideJson from '../../../tokens/interaction/guide.json';
import { Badge, Button, Switch } from '../../ds';
import { roles } from '../interaction-core.js';
import type { MotionRoleRow, MotionToken } from '../interaction-core.js';
import { CompLink, CompLinks, MOTION, MOTION_INFO, usersOf } from '../tokenUse';
import { CopyBtn, Head, St, Table, UxRef } from '../ui';
import { MOTION_TOKENS, MotionTokenTable } from './FoundationPages';
import { CodeBlock } from './ComponentPage';

interface Rule { id: string; kind: string; text: string; source: string; check: string }
interface Plan { stage: number; title: string; role: string[]; components: string[]; note: string }
interface StateRow { state: string; change: string; role: string | null; out?: string; note: string }
const guide = guideJson as {
  rules: Rule[];
  states: StateRow[];
  plan: Plan[];
  notices: { name: string; show: string; hold: string; doc: string }[];
  ask: { q: string; now: string; ds: string; why: string; doc?: string }[];
};
const RULES = guide.rules;
const PLAN = guide.plan;
const STATES = guide.states;
const ROLES = roles(MOTION);
const role = (r: string) => ROLES.find((x) => x.role === r)!;
const prim = (type: MotionToken['type']) => MOTION.filter((t) => t.collection === 'Primitive' && t.type === type);
const SOURCE: Record<string, string> = { figma: 'DS Figma 모션 가이드', portal: '포털 제안', ux: 'UX 패턴 가이드' };
/** 이 원값을 가리키는 역할 */
const rolesFor = (t: MotionToken) => ROLES.filter((r) => r.duration.ref === t.name || r.easing?.ref === t.name).map((r) => r.role);

/** 운영체제의 '동작 줄이기' 설정 */
function useStill() {
  const [still, setStill] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  useEffect(() => {
    const m = matchMedia('(prefers-reduced-motion: reduce)');
    const f = () => setStill(m.matches);
    m.addEventListener('change', f);
    return () => m.removeEventListener('change', f);
  }, []);
  return still;
}
const SLOW = 10;
const move = (r: MotionRoleRow, props: string[], slow: boolean, still: boolean) => props.map((p) => `${p} ${still ? 0 : (r.duration.ms || 0) * (slow ? SLOW : 1)}ms ${r.easing?.value}`).join(', ');

const StatusTag = ({ t }: { t: { status: string; stage?: number } }) => (t.status === 'proposed' ? <St c="ok" t="적용 중" /> : <St c="wait" t={t.stage ? `예정 · ${t.stage}차` : '예정'} />);

/** 역할 하나를 눌러 보는 칸 */
function RoleDemo({ title, use, slow, still, children }: { title: string; use: string; slow: boolean; still: boolean; children: (on: boolean) => ReactNode }) {
  const [on, setOn] = useState(false);
  return (
    <figure className="mo-demo">
      <div className="mo-stage" aria-hidden="true">
        {children(on)}
      </div>
      <figcaption>
        <b className="mono">{title}</b>
        <span>{use}</span>
      </figcaption>
      <Button type="square" size="small" label={on ? '되돌리기' : '움직여 보기'} aria-label={`${title} ${on ? '되돌리기' : '움직여 보기'}${slow && !still ? ' (느리게)' : ''}`} onClick={() => setOn(!on)} />
    </figure>
  );
}

/** 곡선 그래프: 가로 시간 · 세로 진행 */
function Curve({ t }: { t: MotionToken }) {
  const [x1, y1, x2, y2] = t.curve!;
  const W = 120, H = 80, P = 8;
  const X = (v: number) => P + v * W, Y = (v: number) => P + (1 - v) * H;
  return (
    <svg className="mo-curve" viewBox={`0 0 ${W + P * 2} ${H + P * 2}`} role="img" aria-label={`${t.name.slice(2)} 곡선. 가로 시간, 세로 진행`}>
      <path className="ax" d={`M${X(0)} ${Y(1)}V${Y(0)}H${X(1)}`} />
      <path className="ln" d={`M${X(0)} ${Y(0)}C${X(x1)} ${Y(y1)} ${X(x2)} ${Y(y2)} ${X(1)} ${Y(1)}`} />
    </svg>
  );
}

const RuleItem = ({ r }: { r: Rule }) => (
  <li>
    <code className="rid">{r.id}</code>
    <span>
      {r.text}
      <span className="fd-sub">
        {SOURCE[r.source]} · {r.check === 'auto' ? '검사가 확인' : '사람이 확인'}
      </span>
    </span>
  </li>
);

export function MotionPage() {
  const still = useStill();
  const [slow, setSlow] = useState(false);
  const [run, setRun] = useState(false);
  const [state, mv, es, xs, el, xl] = ['state', 'move', 'enter-small', 'exit-small', 'enter-large', 'exit-large'].map(role);
  const longest = Math.max(...prim('duration').map((t) => t.ms || 0));
  const on = ROLES.filter((r) => r.status === 'proposed');
  const must = RULES.filter((r) => r.kind === '필수');
  return (
    <>
      <Head
        eyebrow="Foundations · 디자인 에셋"
        title="모션"
        lead="컴포넌트가 움직이는 시간과 곡선을 인터랙션 토큰으로 정합니다. 화면이나 컴포넌트마다 값을 따로 정하지 않고 역할(상태 변화 · 이동 · 등장 · 퇴장)로 고르면, 같은 일은 어디서나 같은 속도로 움직입니다."
        extra={
          <>
            <div className="checks">
              <St c="hold" t="제안 · DS 확인 전" />
              <span className="muted">
                인터랙션 토큰 {MOTION_INFO.version} · 역할 {ROLES.length}개 중 {on.length}개 적용
              </span>
            </div>
            <p className="gd-source">
              출처{' '}
              <a href={MOTION_INFO.figma} target="_blank" rel="noopener">
                DS Figma 모션 가이드 ↗
              </a>
              의 원칙 + 포털 제안값. DS 전달본에는 아직 모션 토큰이 없어 포털이 따로 관리합니다 · 전체 {MOTION_TOKENS.length}개는 아래 '토큰 목록'에 있습니다 (DS 토큰은 <a href="#tokens">디자인 토큰</a>)
            </p>
          </>
        }
      />

      <h2 id="try">직접 해보기</h2>
      <p className="note">두 줄의 버튼에 마우스를 올리고 눌러 보세요. 위는 색이 바로 바뀌고, 아래는 <code>state</code> 역할만큼 부드럽게 바뀝니다. 차이가 작으면 느리게 보기를 켜세요.</p>
      <div className="mo-try" style={slow && !still ? ({ '--motion-duration-state': `${(state.duration.ms || 0) * SLOW}ms` } as CSSProperties) : undefined}>
        <div className="mo-try-row">
          <span className="mo-try-l">적용 전</span>
          <Button appearance="primary" size="large" label="저장" style={{ transition: 'none' }} />
          <Button appearance="base" size="large" label="취소" style={{ transition: 'none' }} />
          <Button appearance="danger" size="large" label="삭제" style={{ transition: 'none' }} />
        </div>
        <div className="mo-try-row">
          <span className="mo-try-l">적용 후</span>
          <Button appearance="primary" size="large" label="저장" />
          <Button appearance="base" size="large" label="취소" />
          <Button appearance="danger" size="large" label="삭제" />
        </div>
        <div className="mo-try-opt">
          <Switch size="small" aria-label={`느리게 보기 (${SLOW}배)`} selection={slow ? 'checked' : 'unchecked'} disabled={still} onSelectionChange={(v) => setSlow(v === 'checked')} />
          <span>느리게 보기 ({SLOW}배)</span>
          {still ? <span className="muted">운영체제에서 '동작 줄이기'가 켜져 있어 모든 움직임이 0ms입니다.</span> : <span className="muted">운영체제에서 '동작 줄이기'를 켜면 모든 움직임이 0ms가 됩니다.</span>}
        </div>
      </div>

      <h2 id="roles">역할 토큰</h2>
      <p className="note">컴포넌트에는 이 이름만 씁니다. 역할마다 시간과 곡선이 한 짝입니다. '예정'은 이름과 값만 정해 둔 것이라 아직 CSS에 없습니다.</p>
      <div className="mo-demos">
        <RoleDemo title="state" use="상태에 따라 색이 바뀔 때" slow={slow} still={still}>
          {(v) => <i className="mo-box" style={{ background: v ? 'var(--color-bg-brand-strongest-default)' : 'var(--color-gray-200)', transition: move(state, ['background-color'], slow, still) }} />}
        </RoleDemo>
        <RoleDemo title="move" use="작은 부품이 움직이거나 나타날 때" slow={slow} still={still}>
          {(v) => (
            <i className="mo-track">
              <i style={{ transform: v ? 'translateX(var(--space-20))' : 'none', transition: move(mv, ['transform'], slow, still) }} />
            </i>
          )}
        </RoleDemo>
        <RoleDemo title="enter-small · exit-small" use="목록 · 툴팁 · 토스트처럼 작은 층" slow={slow} still={still}>
          {(v) => (
            <>
              <i className="mo-trigger" />
              <i className="mo-pop" style={{ opacity: v ? 1 : 0, transition: move(v ? es : xs, ['opacity'], slow, still) }} />
            </>
          )}
        </RoleDemo>
        <RoleDemo title="enter-large · exit-large" use="모달 · 사이드 패널처럼 큰 층" slow={slow} still={still}>
          {(v) => (
            <>
              <i className="mo-dim" style={{ opacity: v ? 1 : 0, transition: move(v ? el : xl, ['opacity'], slow, still) }} />
              <i className="mo-panel" style={{ opacity: v ? 1 : 0, transform: v ? 'none' : 'translateY(var(--space-8))', transition: move(v ? el : xl, ['opacity', 'transform'], slow, still) }} />
            </>
          )}
        </RoleDemo>
      </div>
      <Table
        cols={['역할', '토큰', '값', '쓰는 때', '쓰는 컴포넌트', '상태']}
        rows={ROLES.map((r) => {
          const users = usersOf(r.duration.name);
          return (
            <tr key={r.role}>
              <td className="mono nowrap">{r.role}</td>
              <td className="nowrap">
                <CopyBtn value={r.duration.name.slice(2)} />
                <br />
                {r.easing ? <CopyBtn value={r.easing.name.slice(2)} /> : null}
              </td>
              <td className="mono nowrap">
                {r.duration.value}
                <span className="fd-sub">{r.easing?.ref?.replace('--motion-easing-', '')}</span>
              </td>
              <td>{r.duration.description}</td>
              <td>{users.length ? <CompLinks names={users} /> : '—'}</td>
              <td className="nowrap">
                <StatusTag t={r} />
              </td>
            </tr>
          );
        })}
      />

      <h2 id="duration">시간</h2>
      <p className="note">움직임은 크기에 따라 나눕니다. 색 변화 · 작은 부품 · 작은 층은 150ms 이하, 화면을 덮는 큰 층은 200~300ms입니다. 로딩처럼 반복되는 움직임은 아직 정하지 않았습니다.</p>
      <Table
        cols={['길이', '토큰 (원값)', '값', '쓰는 때', '가리키는 역할']}
        rows={prim('duration').map((t) => (
          <tr key={t.name}>
            <td className="mo-bar-c">
              <i className="mo-bar" style={{ width: `${((t.ms || 0) / longest) * 100}%` }} />
            </td>
            <td>
              <CopyBtn value={t.name.slice(2)} />
            </td>
            <td className="mono nowrap">{t.value}</td>
            <td>{t.description}</td>
            <td className="mono">{rolesFor(t).join(' · ')}</td>
          </tr>
        ))}
      />

      <h2 id="easing">곡선</h2>
      <p className="note">나타날 때는 빠르게 시작해 부드럽게 멈추고(out), 사라질 때는 천천히 시작해 빠르게 끝냅니다(in). 큰 층은 더 강한 곡선(quart)을 씁니다. 그래프는 가로가 시간, 세로가 진행입니다. Figma 가이드의 easeOutQuad가 <code>motion-easing-out-quad</code>입니다.</p>
      <div className="mo-curves">
        {prim('cubicBezier').map((t) => (
          <figure key={t.name} className="mo-curve-c">
            <Curve t={t} />
            <div className="mo-lane" aria-hidden="true">
              <i style={{ left: run ? '100%' : '0%', transition: still ? 'none' : `left 1000ms ${t.value}` }} />
            </div>
            <figcaption>
              <CopyBtn value={t.name.slice(2)} />
              <span className="mono fd-sub">{t.value}</span>
              <span>{t.description}</span>
              <span className="fd-sub">역할 {rolesFor(t).join(' · ')}</span>
            </figcaption>
          </figure>
        ))}
      </div>
      <div className="btn-row">
        <Button type="square" size="small" label={run ? '처음으로' : '네 곡선 함께 움직이기'} onClick={() => setRun(!run)} />
        <span className="muted">{still ? "운영체제에서 '동작 줄이기'가 켜져 있어 움직이지 않습니다. 차이는 위 그래프로 봅니다." : '차이가 보이도록 1초로 늘려 움직입니다.'}</span>
      </div>

      <h2 id="list">토큰 목록</h2>
      <p className="note">인터랙션 토큰 {MOTION_TOKENS.length}개 전체입니다. 역할 토큰(Semantic)은 시간 · 곡선 원값(Primitive)을 참조합니다. 참조 이름을 누르면 그 토큰 줄로 갑니다.</p>
      <MotionTokenTable />

      <h2 id="states">상태별 반응</h2>
      <p className="note">
        컴포넌트가 상태마다 어떻게 바뀌어야 하는지 정한 기준입니다. '바로'는 움직임 없이 즉시 바뀌는 것입니다. 지금 어느 컴포넌트까지 연결됐는지는 아래 연결 현황에서 봅니다.
      </p>
      <Table
        cols={['상태', '바뀌는 것', '역할', '토큰', '참고']}
        rows={STATES.map((s) => (
          <tr key={s.state}>
            <td>{s.state}</td>
            <td>{s.change}</td>
            <td className="mono nowrap">
              {s.role ? (
                <>
                  {[s.role, s.out].filter(Boolean).join(' / ')}
                  <span className="fd-sub">{[s.role, s.out].filter(Boolean).map((r) => role(r!).duration.value).join(' / ')}</span>
                </>
              ) : (
                '바로'
              )}
            </td>
            <td className="nowrap">{s.role ? <StatusTag t={role(s.role)} /> : '—'}</td>
            <td>{s.note || '—'}</td>
          </tr>
        ))}
      />

      <h2 id="code">코드에서 쓰기</h2>
      <p className="note">
        컴포넌트 코드(<code>v2/src/ds</code>)에서는 <code>motion('역할', 바뀌는 속성…)</code>으로 씁니다. 시간과 곡선이 짝으로 들어가고, 동작 줄이기(CSS <code>prefers-reduced-motion: reduce</code>)는 토큰이 처리합니다. 앱에서 시간을 덮어쓰는 방법은 <a href="#token-guide">토큰 개발 가이드</a>에 있습니다.
      </p>
      <CodeBlock
        label="DS 컴포넌트"
        text={`import { motion, tokState } from '../shared';

<button
  style={{
    background: tokState('button-primary-color-bg', look),
    transition: motion('state', 'background-color', 'color', 'box-shadow'),
  }}
/>`}
      />
      <p className="note">업무 화면에서 직접 만든 요소에는 CSS 변수로 씁니다. 값은 @bss/ds의 tokens.css에 함께 들어 있습니다.</p>
      <CodeBlock
        label="업무 화면 CSS"
        text={`.my-card {
  transition: background-color var(--motion-duration-state) var(--motion-easing-state);
}`}
      />

      <h2 id="notice">알림이 보이는 시간</h2>
      <p className="note">움직이는 시간이 아니라 읽을 수 있게 떠 있는 시간이라 토큰으로 두지 않고, UX 패턴 가이드의 기준을 그대로 따릅니다.</p>
      <Table
        cols={['알림', '보이는 시간', '마우스를 올리면', '근거']}
        rows={guide.notices.map((n) => (
          <tr key={n.name}>
            <td>{n.name}</td>
            <td>{n.show}</td>
            <td>{n.hold}</td>
            <td>
              <UxRef r={n.doc} />
            </td>
          </tr>
        ))}
      />

      <h2 id="plan">연결 현황</h2>
      <p className="note">어느 컴포넌트가 연결됐는지는 코드에서 자동으로 읽습니다. 진하게 보이는 것이 연결된 컴포넌트입니다.</p>
      <Table
        cols={['순서', '묶음', '컴포넌트', '참고']}
        rows={PLAN.map((p) => {
          const done = (c: string) => p.role.some((r) => usersOf(role(r).duration.name).includes(c));
          const n = p.components.filter(done).length;
          return (
            <tr key={p.stage}>
              <td className="nowrap">{p.stage ? `${p.stage}차` : '제외'}</td>
              <td className="nowrap">
                {p.title}
                {p.stage ? (
                  <span className="fd-sub">
                    {n} / {p.components.length} 연결
                  </span>
                ) : null}
              </td>
              <td className="mo-comps">
                {p.components.map((c) => (
                  <span key={c} className={done(c) ? 'on' : undefined}>
                    <CompLink name={c} />
                  </span>
                ))}
              </td>
              <td>{p.note}</td>
            </tr>
          );
        })}
      />

      <h2 id="ask">DS와 정할 값</h2>
      <p className="note">지금 값은 제안입니다. DS가 정하면 토큰 원본 한 곳만 고쳐 모든 컴포넌트에 반영합니다.</p>
      <Table
        cols={['항목', '지금 제안', 'DS 기준', '이유']}
        rows={guide.ask.map((a) => (
          <tr key={a.q}>
            <td>{a.q}</td>
            <td>{a.now}</td>
            <td>{a.ds}</td>
            <td>
              {a.why}
              {a.doc ? (
                <>
                  {' '}
                  <UxRef r={a.doc} />
                </>
              ) : null}
            </td>
          </tr>
        ))}
      />

      <h2 id="rules">규칙</h2>
      <Table
        cols={['번호', '꼭 지킬 기준', '출처', '확인']}
        rows={must.map((r) => (
          <tr key={r.id}>
            <td className="nowrap">
              <code className="rid">{r.id}</code>
            </td>
            <td>{r.text}</td>
            <td className="nowrap">{SOURCE[r.source]}</td>
            <td className="nowrap">{r.check === 'auto' ? '검사' : '사람'}</td>
          </tr>
        ))}
      />
      <div className="gd-dodont">
        <section className="gd-do">
          <h4>
            <Badge type="basic" tone="success" label="Do" /> 이렇게 합니다
          </h4>
          <ul>{RULES.filter((r) => r.kind === '권장').map((r) => <RuleItem key={r.id} r={r} />)}</ul>
        </section>
        <section className="gd-dont">
          <h4>
            <Badge type="basic" tone="danger" label="Don't" /> 이건 피합니다
          </h4>
          <ul>{RULES.filter((r) => r.kind === '금지').map((r) => <RuleItem key={r.id} r={r} />)}</ul>
        </section>
      </div>
    </>
  );
}
