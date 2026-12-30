// 디자인 포털 (BSS SB Studio의 1뎁스 메뉴). 위쪽 1줄 = Studio 1뎁스 메뉴, 2줄 = 포털 2뎁스 탭(DS라이브러리 · SB라이브러리 · 거버넌스 · Workboard), 왼쪽 = 3뎁스 → 문서.
// 누구에게나 같은 문서와 "Workboard"가 보이고, 역할(SB Studio 계정에서 받음)에 따라 작업 메뉴와 문서 안 편집 칸이 켜진다.
// 작업 메뉴: UX 담당자 = UX 편집, DS 담당자 = DS 작업, 관리자 = 관리자.
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import * as P from './portal/store';
import type { Role } from './portal/store';
import { usePortal } from './portal/ctx';
import { patterns, icons } from './data';
import { FlagChip } from './ui';
import { MOTION } from './tokenUse';
import { Icon } from '../ds/shared';
import { Button, SearchField, Switch } from '../ds';
import { useTheme } from './theme';
import { sbBlockType, sbPatterns, sbRoute } from './sbp/data';
import { docsIn, guideDoc, guideRoute } from './guide';
import type { Place } from './guide';
import { familyParent } from './family';

/** [경로, 이름, 왼쪽 목록 소제목] */
export type NavItem = [route: string, label: string, sub?: string, tag?: string];
export type Section = [key: string, label: string, items: NavItem[]];

/** UX 패턴 가이드 문서를 그 섹션 목록에 (소제목 = 가이드의 묶음) */
const guideItems = (place: Place, sub: (group: string) => string): NavItem[] => docsIn(place).map((d) => [guideRoute(d.id), d.title, sub(d.group.split(' › ')[0])]);

/** 가이드 문서의 컴포넌트 묶음: 문서 묶음이 없으면 문서 제목(테이블 · 리스트 …) */
export const docGroup = (d: { group: string; title: string }) => d.group.split(' › ')[0] || d.title;
/** 이 가이드 문서가 딸린 카탈로그 항목 (컴포넌트 · 블록 페이지 안에 보인다) */
export const hostOf = (docId: string) => {
  const d = docsIn('components').find((x) => x.id === docId);
  if (!d) return null;
  const L = d.targets.map((c) => P.item(c)).filter(Boolean) as P.Item[];
  return L.find((i) => i.kind === 'comp') || L[0] || null;
};
/** 컴포넌트 공통: UX 패턴 가이드 컴포넌트 장 문서 중 딸린 컴포넌트가 없는 것 (형식 입력 · 리스트 …) → 거버넌스 › UX 패턴 가이드 › 컴포넌트 공통 */
export const commonDocs = () => docsIn('components').filter((d) => !hostOf(d.id));
/** 컴포넌트 묶음 순서 (UX 패턴 가이드의 컴포넌트 분류) */
export const compGroups = () => {
  const order = P.catalogMeta().compGroups || [];
  const used = [...new Set([...P.items().filter((i) => i.kind === 'comp').map((i) => i.group || '기타'), ...docsIn('components').filter((d) => hostOf(d.id)).map(docGroup)])];
  return [...order, ...used.filter((g) => !order.includes(g))];
};

/** Components 목록: 묶음마다 컴포넌트(이름순). 컴포넌트에 딸린 가이드는 그 페이지 안, 딸린 곳이 없는 가이드는 거버넌스 › 컴포넌트 공통 */
function componentItems(I: P.Item[]): NavItem[] {
  // 함께 보는 하위 컴포넌트(RadioGroup 등)는 부모 페이지 안에서 고른다
  const comps = I.filter((i) => i.kind === 'comp' && !familyParent(i.key));
  return compGroups().flatMap((g) => comps.filter((i) => (i.group || '기타') === g).sort((a, b) => a.name.localeCompare(b.name, 'en')).map((i): NavItem => [i.code, i.name, g]));
}

export function sections(role: Role): Section[] {
  const I = P.items();
  const S: Section[] = [
    // 홈(개요 · 업데이트)은 위쪽 메뉴에 두지 않는다: 로고를 누르면 개요, 버전을 누르면 업데이트
    ['home', '홈', [['overview', '개요'], ['updates', '업데이트']]],
    // 메뉴 (v2 · BSS DS 포털 사이트맵): DS라이브러리 → SB라이브러리 → 거버넌스 → Workboard. 홈은 로고
    // 가이드 문서는 다루는 대상 옆에 둔다: 컴포넌트 가이드 · 사용 예시는 컴포넌트 문서 안, 블록 정의는 블록 옆
    [
      'dslib',
      'DS라이브러리',
      [
        // 토큰: Primitive → Semantic → Component. 값 종류별 문서(컬러 · 여백 …)는 토큰 아래
        ...(
          [
            ['tokens', '디자인 토큰'],
            ['foundations', '디자인 에셋 개요'],
            ['color', '컬러'],
            ['spacing', '여백'],
            ['sizing', '크기'],
            ['radius', '모서리'],
            ['border-width', '선 두께'],
            ['token-guide', '토큰 개발 가이드'],
          ] as [string, string][]
        ).map(([r, l]): NavItem => [r, l, '토큰']),
        // 스타일: Typography · Shadow (Glass · AI Effect는 DS 전달본에 생기면 추가)
        ...(
          [
            ['typography', '타이포그래피'],
            ['shadow', '그림자'],
            ['motion', '모션'],
            ['writing', '문구 (보이스 · 표기)'],
          ] as [string, string][]
        ).map(([r, l]): NavItem => [r, l, '스타일']),
        ['icons', '아이콘', '아이콘'],
        // 이미지: Figma ❖ Image (Utilities에서 ❖ Icon 옆) — ImgSlot · Image Resource · Usage Examples
        ['images', '이미지', '아이콘'],
        ['components', '전체', '컴포넌트'],
        ...componentItems(I).map(([r, l, g, t]): NavItem => [r, l, `컴포넌트 › ${g}`, t]),
        // 블록 (DS library): 코어 블록 · 블록. 안은 블록 성격(화면 머리 · 조회조건 …)으로 나눈다
        ['blocks', '전체', '블록'],
        ...P.byBlockType(I.filter((i) => i.kind === 'block' && !P.isSb(i))).map((i): NavItem => [i.code, i.name, `블록 › ${P.blockType(i)}`]),
        ...guideItems('blocks', (g) => `블록 › 블록 정의${g ? ` › ${g}` : ''}`),
        ['', '준비 중', '레이아웃'],
      ],
    ],
    [
      'sblib',
      'SB라이브러리',
      [
        // 블록: 업무 구분(기능 · BO) 안을 블록 성격으로 나눈다. 블록이 하나도 없는 업무 구분(지금 BO)은 묶음째 빼고, 블록이 생기면 다시 보인다 (기능정의서 BR-401-01)
        // Storyboard에 등록된 UI 패턴 50개는 따로 묶지 않고 기능 블록의 같은 성격 아래에 블록과 함께 둔다 (미리보기는 DS 컴포넌트로 그린다)
        ...P.SB_DOMAINS.flatMap((dm) => {
          const blocks = I.filter((i) => P.sbDomain(i) === dm);
          const pats = dm === 'func' ? sbPatterns : [];
          const L = P.BLOCK_TYPES.flatMap((t) => [
            ...blocks.filter((i) => P.blockType(i) === t).map((i): NavItem => [i.code, i.name, `블록 › ${P.SB_GROUP[dm]} › ${t}`]),
            ...pats.filter((p) => sbBlockType(p) === t).map((p): NavItem => [sbRoute(p.id), p.id, `블록 › ${P.SB_GROUP[dm]} › ${t}`]),
          ]);
          return L;
        }),
        // 임시 블록: 맞는 블록이 없을 때 AI가 임시로 만든 부품 (자동 동기화 · 관리하지 않음)
        ['', 'AI가 임시로 만든 부품 · 자동 동기화', '임시 블록'],
      ],
    ],
    // 거버넌스 (BSS DS 포털 사이트맵): UX 패턴 가이드 · UI 가이드라인. UX 규칙 · 검증 규칙 · 슬롯 · 운영 절차 등은 v2 화면에 두지 않는다 (데이터는 v2/catalog에 있음)
    [
      'gov',
      '거버넌스',
      [
        ['ux-guide', '개요', 'UX 패턴 가이드'],
        ...guideItems('start', () => 'UX 패턴 가이드 › 시작'),
        ...guideItems('foundations', (g) => `UX 패턴 가이드 › 화면 구조${g ? ` › ${g}` : ''}`),
        ...guideItems('patterns', (g) => `UX 패턴 가이드 › 화면 가이드${g ? ` › ${g}` : ''}`),
        ...commonDocs().map((d): NavItem => [guideRoute(d.id), d.title, 'UX 패턴 가이드 › 컴포넌트 공통']),
        ...docsIn('governance').map((d): NavItem => [d.id === 'glossary' ? 'glossary' : guideRoute(d.id), d.title, 'UX 패턴 가이드 › 작성 · 용어']),
        ['ui-rules', 'UI 규칙', 'UI 가이드라인'],
        ['design-review', '디자인 검수 기준', 'UI 가이드라인'],
        ['figma-guide', 'Figma 작성 기준', 'UI 가이드라인'],
      ],
    ],
    // 매핑표 (2뎁스, 거버넌스 옆): DS라이브러리 중심 — DS 컴포넌트 · 블록마다 SB라이브러리 겹침 · 쓰는 블록 · AI 설명글 (AI가 가장 먼저 읽는 표)
    ['map', '매핑표', [['ds-map', 'DS ↔ SB 매핑표']]],
    ['mine', 'Workboard', [['workboard', 'Workboard']]],
  ];
  if (role === 'ux') S.push(['work', 'UX 편집', [['ux-edit', '기준 편집'], ['sb-edit', 'SB library 편집'], ['my', '내 변경'], ['promo', '승격 심사']]]);
  if (role === 'ds') S.push(['work', 'DS 작업', [['requests', '디자인 요청'], ['convert', '소스 변환'], ['my', '내 변경'], ['promo', '승격 심사']]]);
  if (role === 'approver') S.push(['work', '관리자', [['deploy', '운영 서버 배포'], ['recheck', '재검수 대상 SB'], ['roles', '권한 확인'], ['promo', '승격 심사']]]);
  return S;
}

export function sectionOf(route: string, role: Role) {
  for (const [k, , items] of sections(role)) if (items.some(([r]) => r === route)) return k;
  if (route.startsWith('pattern-') || route.startsWith('new-')) return 'dslib';
  if (route.startsWith('g-') && hostOf(route.slice(2))) return P.isSb(hostOf(route.slice(2))!) ? 'sblib' : 'dslib';
  return 'home';
}

/** 작업 메뉴 숫자: 관리자 = 배포 요청, DS = 진행 중 요청 + 내 작성 중 초안, UX = 내 작성 중 초안 */
const workCount = (role: Role) =>
  role === 'approver'
    ? P.drafts((d) => d.status === 'draft' && !!d.requested).length
    : P.drafts((d) => d.status === 'draft' && d.by === role && !d.requested).length + (role === 'ds' ? P.requests().filter((r) => r.stage !== '완료').length : 0);

/** BSS SB Studio의 1뎁스 메뉴 (시안 7 GNB). 마우스를 올리면 아래로 드롭다운(공통 UI 지침 I-04).
 *  디자인 포털(이 사이트)만 열리고, 나머지는 SB Studio 도구 화면이라 이 POC에서는 열리지 않는다(드롭다운 항목은 흐린 글자) */
export const STUDIO_MENU: [key: string, label: string, items: string[]][] = [
  ['storyboard', '스토리보드', ['목록', '생성', '정보구조']],
  // 시안 이름 바꿈('업무자료' → '기획 자료') · 하위 메뉴 없이 바로 열림(시안 Y-438)
  ['docs', '기획 자료', []],
  ['board', '게시판', ['업데이트 이력']],
  ['portal', '디자인 포털', []],
  ['common', '공통 관리', ['골든 샘플', '프롬프트 비교 시험', '공통 Activity']],
];
/** 공통 관리 › 디자인 시스템 묶음: 누르면 디자인 포털의 맞는 탭 (시안 Y-350). 관리자 메뉴 둘은 관리자에게만 */
const commonDs = (role: Role): [string, string][] => [
  ['디자인 시스템', 'tokens'],
  ['생성된 컴포넌트', 'components'],
  ['등록된 패턴', sections(role).find(([k]) => k === 'sblib')?.[2].find(([r]) => r)?.[0] || 'overview'],
  ...(role === 'approver' ? ([['UI 패턴 등록', 'workboard'], ['패턴 블록 매핑', 'ds-map']] as [string, string][]) : []),
];
const OFF = 'BSS SB Studio 도구 화면 (이 POC 밖)';

/** 드롭다운 항목을 누르면 열린 메뉴를 닫는다 (초점이 남아 있으면 :focus-within으로 계속 열려 있으므로) */
const leave = () => (document.activeElement as HTMLElement | null)?.blur();

export function StudioNav() {
  const { role } = usePortal();
  // 디자인 포털 드롭다운 = 홈 + 포털 2뎁스 탭
  const portalItems: [string, string][] = [['홈', 'overview'], ...sections(role).filter(([k]) => k !== 'home').map(([, label, items]) => [label, items.find(([r]) => r)?.[0] || 'overview'] as [string, string])];
  return (
    <>
      {STUDIO_MENU.map(([k, label, items]) => (
        <div key={k} className="gnb-m">
          {k === 'portal' ? (
            <a href="#overview" className="gnb-b on" aria-current="true" aria-haspopup="menu">
              {label}
            </a>
          ) : (
            <span className="gnb-b off" tabIndex={0} aria-haspopup={items.length ? 'menu' : undefined} title={OFF}>
              {label}
            </span>
          )}
          {k === 'portal' || items.length ? (
            <div className="gnb-dd">
              <div className="gnb-dd-in" role="menu" aria-label={label}>
                {k === 'portal'
                  ? portalItems.map(([t, r]) => (
                      <a key={t} role="menuitem" href={`#${r}`} onClick={leave}>
                        {t}
                      </a>
                    ))
                  : items.map((t) => (
                      <span key={t} role="menuitem" aria-disabled="true" className="off" title={OFF}>
                        {t}
                      </span>
                    ))}
                {k === 'common' ? (
                  <>
                    <span className="gnb-dd-sub" role="presentation">
                      디자인 시스템
                    </span>
                    {commonDs(role).map(([t, r]) => (
                      <a key={t} role="menuitem" className="i2" href={`#${r}`} onClick={leave}>
                        {t}
                      </a>
                    ))}
                  </>
                ) : null}
              </div>
            </div>
          ) : null}
        </div>
      ))}
    </>
  );
}

/** 로고: BSS SB Studio ⌄ — 누르면 플랫폼 전환(BSS 스토리보드 · 채널 어드민 스토리보드) · 홈(Y-430 ③ · Y-168). 이 사이트는 BSS 스토리보드 안의 디자인 포털이라 전환은 POC 밖 */
export function StudioLogo() {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key !== 'Escape' : box.current?.contains(e.target as Node)) return;
      // 처리한 Esc는 표시해 둔다: 디스크립션 창 등 바깥 Esc 처리가 함께 닫지 않게
      if (e instanceof KeyboardEvent) e.preventDefault();
      setOpen(false);
    };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', close);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', close);
    };
  }, [open]);
  return (
    <div className="gnb-logo" ref={box}>
      <button type="button" className="brand" aria-expanded={open} aria-haspopup="menu" title="플랫폼 전환 · 홈" onClick={() => setOpen((o) => !o)}>
        <span className="brand-mark" aria-hidden="true">
          SB
        </span>
        BSS SB Studio
        <Icon name={open ? 'line/chevron-up' : 'line/chevron-down'} size={16} />
      </button>
      {open ? (
        <div className="gnb-dd-in gnb-sw" role="menu" aria-label="플랫폼 전환">
          <a role="menuitem" href="#overview" className="cur" aria-current="true" onClick={() => setOpen(false)}>
            <b>BSS 스토리보드</b>
            <span>업무 Flow · BPD 기반</span>
          </a>
          <span role="menuitem" aria-disabled="true" className="off" title={OFF}>
            <b>채널 어드민 스토리보드</b>
            <span>정책서 · 기능 목록 기반</span>
          </span>
          <hr />
          <span role="menuitem" aria-disabled="true" className="off" title={OFF}>
            홈
          </span>
        </div>
      ) : null}
    </div>
  );
}

/** GNB 오른쪽 도구: AI(에이전트 대화) · 검색 · 알림은 Studio 기능이라 POC 밖, 계정 자리는 포털 역할 메뉴 */
export function StudioTools() {
  return (
    <>
      <span className="gnb-tool gnb-ai" aria-disabled="true" title={`에이전트 대화 — ${OFF}`}>
        <span className="gnb-ai-t">AI</span>
      </span>
      <span className="gnb-tool" aria-disabled="true" title={`ID 검색 — ${OFF}`}>
        <Icon name="line/search" size={20} />
      </span>
      <span className="gnb-tool" aria-disabled="true" title={`내 알림 — ${OFF}`}>
        {/* DS 선 아이콘에 종이 없어 임시(draft) 아이콘: 16 칸 · 선 1 · 둥근 끝 (공통 UI 지침 G-02) */}
        <svg data-pi="draft/bell" width="20" height="20" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 11.5V7a4 4 0 0 1 8 0v4.5l1 1H3l1-1Z" />
          <path d="M6.5 14a1.6 1.6 0 0 0 3 0" />
        </svg>
      </span>
      <RoleMenu />
    </>
  );
}

/** 컴포넌트에 딸린 가이드(#g-…) · 사용 예시(#pattern-…) · Figma 비교(#compare-…)는 그 컴포넌트 자리로 */
function hostRoute(here: string) {
  if (here.startsWith('compare-')) return P.itemByKey(here.slice(8))?.code || here;
  // 부모 페이지에서 함께 보는 하위 컴포넌트(#c-radio-group)는 부모(Radio) 자리로
  const parent = familyParent(P.item(here)?.key);
  if (parent) return P.itemByKey(parent)?.code || here;
  const pat = here.startsWith('pattern-') ? patterns.find((p) => `pattern-${p.key}` === here) : null;
  const host = here.startsWith('g-') ? hostOf(here.slice(2)) : pat ? P.itemByKey((pat.components || [])[0] || '') : null;
  return host ? host.code : here;
}

/** 페이지 종류 (v2/PAGE_RULES.md §2). 종류가 본문 틀을 정한다: 항목 문서 = 01 Anatomy … 05 Usage(sec-n), 기준 문서 = 큰 제목에 차례 번호(CSS가 붙임), 목록 · 도구 · 홈 = 번호 없음, 준비 중 = 머리 + 채울 내용 */
export type PageKind = 'home' | 'list' | 'item' | 'doc' | 'tool' | 'pending';
const KIND_OF: Record<string, PageKind> = {
  overview: 'home', updates: 'home',
  tokens: 'list', components: 'list', blocks: 'list', icons: 'list', images: 'list', glossary: 'list', 'ux-guide': 'list', patterns: 'list',
  foundations: 'doc', color: 'doc', typography: 'doc', spacing: 'doc', sizing: 'doc', radius: 'doc', 'border-width': 'doc', shadow: 'doc', motion: 'doc', 'token-guide': 'doc', 'figma-guide': 'doc', stack: 'doc', process: 'doc', 'sb-spec': 'doc',
  writing: 'pending', 'ui-rules': 'pending', 'design-review': 'pending',
};
export function pageKind(route: string): PageKind {
  if (KIND_OF[route]) return KIND_OF[route];
  if (route.startsWith('g-')) return hostOf(route.slice(2)) ? 'item' : 'doc';
  if (route.startsWith('sbp-') || route.startsWith('compare-') || route.startsWith('pattern-') || P.item(route)) return 'item';
  return 'tool';
}

/** 페이지 머리의 분류 줄 = 왼쪽 목록에서 이 페이지가 든 소제목 경로 (소제목이 없으면 2뎁스 탭 이름). 메뉴에 없는 페이지는 null
 *  규칙서 v2/PAGE_RULES.md §1 — 페이지마다 따로 적지 않고 메뉴에서 만든다 */
export function crumbOf(route: string, role: Role): string | null {
  const host = hostRoute(route);
  for (const [k, label, items] of sections(role)) {
    const it = items.find(([r]) => r === host);
    if (it) return k === 'home' ? '홈' : it[2] ? it[2].split(' › ').join(' · ') : label;
  }
  return null;
}

interface NavGroup {
  label: string;
  items: NavItem[];
  /** 둘째 단계 묶음 (소제목 '모듈 · 노드 모듈'의 '노드 모듈') */
  groups: NavGroup[];
}

/** 소제목('Components › 입력')으로 두 단계 묶음을 만든다. 소제목 없는 항목(전체 · 개요)은 맨 위에 그대로 */
function groupItems(items: NavItem[]) {
  const top: NavItem[] = [];
  const groups: NavGroup[] = [];
  const find = (L: NavGroup[], label: string) => L.find((g) => g.label === label) || (L.push({ label, items: [], groups: [] }), L[L.length - 1]);
  for (const it of items) {
    const sub = it[2];
    if (!sub) {
      top.push(it);
      continue;
    }
    // ' › '로 나눈 만큼 묶음을 내려간다 (DS라이브러리 › 컴포넌트 › 입력)
    const [a, ...rest] = sub.split(' › ');
    let g = find(groups, a);
    for (const x of rest) g = find(g.groups, x);
    g.items.push(it);
  }
  return { top, groups };
}

const hasRoute = (g: NavGroup, route: string): boolean => g.items.some(([r]) => r === route) || g.groups.some((x) => hasRoute(x, route));

const flagged = (g: NavGroup): boolean => g.items.some(([r]) => !!r && !!P.flagOf(r)) || g.groups.some(flagged);

/** 왼쪽 검색에서 토큰 · 아이콘 페이지로 넘길 때 그 페이지 검색칸에 넣을 글 (한 번 읽으면 지운다) */
const HANDOFF = 'bss-ds-v2.search-handoff';
export function takeSearch(page: 'tokens' | 'icons'): string {
  try {
    const x = JSON.parse(sessionStorage.getItem(HANDOFF) || 'null');
    if (x?.page !== page) return '';
    sessionStorage.removeItem(HANDOFF);
    return String(x.q || '');
  } catch {
    return '';
  }
}
const handoff = (page: 'tokens' | 'icons', q: string) => {
  try {
    sessionStorage.setItem(HANDOFF, JSON.stringify({ page, q }));
  } catch {}
};
const norm = (s: unknown) => String(s ?? '').toLowerCase().replace(/\s+/g, ' ');

const LIB_Q = 'bss-ds-v2.lib-q';
const savedLibQ = () => {
  try {
    return sessionStorage.getItem(LIB_Q) || '';
  } catch {
    return '';
  }
};

/** 포털 검색 상태 (시안 Y-453): 칸은 머리 제목 줄, 결과는 왼쪽 목록 자리라 둘이 함께 본다. 검색어는 이 창(탭)에만 기억해 새로 고쳐도 열린 채 */
type FindState = { open: boolean; q: string; focus: number };
let findState: FindState = { open: !!savedLibQ(), q: savedLibQ(), focus: 0 };
const findSubs = new Set<() => void>();
const setFind = (p: Partial<FindState>) => {
  findState = { ...findState, ...p };
  try {
    sessionStorage.setItem(LIB_Q, findState.q);
  } catch {}
  findSubs.forEach((f) => f());
};
const useFind = () =>
  useSyncExternalStore(
    (cb) => {
      findSubs.add(cb);
      return () => {
        findSubs.delete(cb);
      };
    },
    () => findState,
  );
const openFind = () => setFind({ open: true, focus: findState.focus + 1 });
/** 검색 끝: 검색어를 지우고 칸을 닫는다 (단추를 다시 누름 · 빈 칸에서 Esc · 탭을 직접 누름) */
export const endFind = () => {
  if (findState.open || findState.q) setFind({ open: false, q: '' });
};
const wordsOf = (q: string) => norm(q).trim().split(' ').filter(Boolean);

type DocHit = { it: NavItem; tab: string; rank: number; here: number; n: number };
/** 모든 탭의 문서(이름 · 한글명 · 코드 · 설명 · 묶음 · 탭 이름)에서 찾는다. 이름이 맞는 문서가 먼저, 같으면 지금 탭이 먼저 (시안 Y-453 ③).
 *  탭 이름도 찾는 글에 넣어 탭 이름으로 찾으면 그 탭 문서가 모두 나온다 — 탭 이름만 맞은 문서는 설명만 맞은 문서와 같은 낮은 순위 (Y-569) */
function searchDocs(ws: string[], role: Role, cur: string): DocHit[] {
  if (!ws.length) return [];
  const hit = (hay: string) => ws.every((w) => hay.includes(w));
  const seen = new Set<string>();
  const out: DocHit[] = [];
  for (const [k, tab, items] of sections(role)) {
    for (const it of items) {
      const [r, label, sub] = it;
      if (!r || seen.has(r)) continue;
      seen.add(r);
      const i = P.item(r);
      const g = r.startsWith('g-') ? guideDoc(r.slice(2)) : null;
      const name = norm(`${label} ${i?.nameKo || ''} ${i?.key || ''}`);
      if (!hit(norm(`${name} ${r} ${sub || ''} ${i?.meaning || ''} ${i?.group || ''} ${g?.lead || ''} ${tab}`))) continue;
      out.push({ it, tab, rank: hit(name) ? (name.startsWith(ws[0]) ? 0 : 1) : 2, here: k === cur ? 0 : 1, n: out.length });
    }
  }
  return out.sort((a, b) => a.rank - b.rank || a.here - b.here || a.n - b.n);
}
const curSection = (role: Role) => sectionOf(hostRoute(location.hash.replace(/^#/, '') || 'overview'), role);

/** 포털 검색 (시안 Y-453): 창 제목 줄 오른쪽 아이콘 버튼 하나(DS Button icon base small). 누르면 버튼 왼쪽에 검색칸(DS SearchField small)이 열리고 초점.
 *  머리 높이 · 탭 · 목록은 움직이지 않는다. 다시 누르면 지우고 닫힘(초점은 단추) · Esc는 검색어 → 칸 순서 · '/'는 닫혀 있어도 열고 초점 */
export function PortalSearch() {
  const { role } = usePortal();
  const { open, q, focus } = useFind();
  const btn = useRef<HTMLButtonElement>(null);
  const box = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (focus) box.current?.querySelector('input')?.focus();
  }, [focus]);
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable) return;
      // 모달 창(초안 미리보기 · 사용 현황 · 화면 위로 띄운 DS 모달)이 떠 있으면 뒤 화면의 검색칸을 열지 않는다 (문서 안에 제자리로 그린 모달 예시는 빼고)
      if (document.querySelector('.pv-overlay, [data-ds-layer] [aria-modal="true"]')) return;
      e.preventDefault();
      openFind();
    };
    document.addEventListener('keydown', on);
    return () => document.removeEventListener('keydown', on);
  }, []);
  return (
    <span className="panel-find">
      {open ? (
        <span ref={box} id="portal-find">
          <SearchField
            size="small"
            width="100%"
            placeholder="문서 · 토큰 검색  /"
            aria-label="포털 문서 · 토큰 검색 (모든 탭)"
            value={q}
            onChange={(v) => setFind({ q: v })}
            onSearch={() => {
              const first = searchDocs(wordsOf(q), role, curSection(role))[0]?.it[0];
              if (first) location.hash = `#${first}`;
            }}
            onKeyDown={(e) => {
              // Esc: 검색어가 있으면 비우고, 비어 있으면 칸을 닫고 돋보기 단추로
              if (e.key !== 'Escape') return;
              e.preventDefault();
              if (q) setFind({ q: '' });
              else {
                endFind();
                btn.current?.focus();
              }
            }}
          />
        </span>
      ) : null}
      <Button
        ref={btn}
        className="panel-find-btn"
        type="icon"
        appearance="base"
        size="small"
        icon="line/search"
        label="포털 검색 (/)"
        title="포털 검색 (/)"
        aria-expanded={open}
        aria-controls="portal-find"
        state={open ? 'pressed' : undefined}
        onClick={() => (open ? endFind() : openFind())}
      />
    </span>
  );
}

/** 검색 결과: 왼쪽 목록 자리에 (시안 Y-453 ③ · ④). 줄마다 이름 + 탭 이름부터 경로. 다른 탭 결과를 누르면 그 탭으로 옮기고 검색어 · 결과는 그대로.
 *  걸린 문서는 자르지 않고 모두 그린다 — 머리의 '문서 n'과 보이는 줄 수가 같고, 길면 왼쪽 목록 칸 안에서 굴린다 (Y-569 '그 아래를 모두 보임') */
function PortalResults({ route, cur }: { route: string; cur: string }) {
  const { role } = usePortal();
  const { q } = useFind();
  const ws = wordsOf(q);
  const hit = (hay: string) => ws.every((w) => hay.includes(w));
  const docs = searchDocs(ws, role, cur);
  const lib = sections(role).find(([k]) => k === 'dslib')?.[1] || 'DS라이브러리';
  // 아이콘 쪽 검색(IconsPage)과 같은 찾는 글: 종류 제목(Outlined Icon 등) · 그룹 · 이름 (Y-569)
  const iconKind = (style: string) => icons.sections.find((sec) => sec.style === style)?.title || '';
  const iconHits = icons.icons.filter((i) => hit(norm(`${iconKind(i.style)} ${i.group} ${i.name} ${i.style} ${i.figmaName}`)));
  const tokenHits = Object.entries(P.tokens()).filter(([name, t]) => hit(norm(`${name} ${(t as { figma?: string }).figma || ''} ${(t as { description?: string }).description || ''}`)));
  // 인터랙션(모션) 토큰은 토큰 목록이 아니라 모션 페이지에 따로 있다
  const motionHits = MOTION.filter((t) => hit(norm(`${t.name} ${t.figma} ${t.description} 인터랙션 모션`)));
  return (
    <div className="nav-results" aria-live="polite">
      <p className="nav-res-h">
        문서 {docs.length}
        {iconHits.length ? ` · 아이콘 ${iconHits.length}` : ''}
        {tokenHits.length ? ` · 토큰 ${tokenHits.length}` : ''}
        {motionHits.length ? ` · 모션 토큰 ${motionHits.length}` : ''}
      </p>
      {docs.map(({ it: [r, label, sub, tag], tab }) => (
        <a key={r} href={`#${r}`} className={r === route ? 'on' : ''} aria-current={r === route ? 'page' : undefined}>
          <span className="nav-res-l">
            {label}
            {tag ? <span className="nv-tag">{tag}</span> : null}
          </span>
          <span className="nav-res-p">{[tab, ...(sub ? sub.split(' › ') : [])].join(' · ')}</span>
        </a>
      ))}
      {iconHits.length ? (
        <a href="#icons" onClick={() => handoff('icons', q.trim())}>
          <span className="nav-res-l">아이콘 {iconHits.length}개</span>
          <span className="nav-res-p">{lib} · 아이콘 · {iconHits.slice(0, 4).map((i) => i.name).join(' · ')}{iconHits.length > 4 ? ' …' : ''}</span>
        </a>
      ) : null}
      {tokenHits.length ? (
        <a href="#tokens" onClick={() => handoff('tokens', q.trim())}>
          <span className="nav-res-l">토큰 {tokenHits.length}개</span>
          <span className="nav-res-p">{lib} · 토큰 · {tokenHits.slice(0, 3).map(([n]) => n.replace(/^--/, '')).join(' · ')}{tokenHits.length > 3 ? ' …' : ''}</span>
        </a>
      ) : null}
      {motionHits.length ? (
        <a href="#motion">
          <span className="nav-res-l">모션 토큰 {motionHits.length}개</span>
          <span className="nav-res-p">{lib} · 모션 · {motionHits.slice(0, 3).map((t) => t.name.replace(/^--/, '')).join(' · ')}{motionHits.length > 3 ? ' …' : ''}</span>
        </a>
      ) : null}
      {!docs.length && !iconHits.length && !tokenHits.length && !motionHits.length ? <p className="nav-res-none">찾는 것이 없습니다. 영문 이름 · 한글 이름 · 코드로 찾아 보세요.</p> : null}
    </div>
  );
}

/** 왼쪽 목록 폭 (넓은 화면): 접지 않고 오른쪽 가장자리 손잡이를 끌어 바꾼다 — 시안 7-2 Y-104 가장자리 손잡이.
 *  기본 248(size-40 × 6 + space-8, Y-154) · 200~400 · 방향키 16씩 · Home/End 끝 · 두 번 누르기/Enter 기본 폭.
 *  폭은 보는 사람 브라우저에만 기억하고, 못 읽으면 기본 폭. CSS는 --nav-w를 --sidebar-w로 쓴다 */
const NAV_W = 'bss-ds-v2.nav-w';
const NAV_DEF = 248;
const NAV_MIN = 200;
const NAV_MAX = 400;
const NAV_STEP = 16;
const clampNav = (w: number) => Math.round(Math.min(NAV_MAX, Math.max(NAV_MIN, w)));
const savedNav = () => {
  try {
    const v = Number(localStorage.getItem(NAV_W));
    return v ? clampNav(v) : null;
  } catch {
    return null;
  }
};
export function NavResizer() {
  const [w, setW] = useState<number | null>(savedNav);
  const drag = useRef<{ x: number; w: number } | null>(null);
  useLayoutEffect(() => {
    const s = document.documentElement.style;
    if (w == null) s.removeProperty('--nav-w');
    else s.setProperty('--nav-w', `${w}px`);
  }, [w]);
  const cur = w ?? NAV_DEF;
  const save = (v: number | null) => {
    setW(v);
    try {
      if (v == null) localStorage.removeItem(NAV_W);
      else localStorage.setItem(NAV_W, String(v));
    } catch {
      /* 저장 못 해도 지금 화면에는 적용 */
    }
  };
  const end = (x: number) => {
    const d = drag.current;
    if (!d) return;
    drag.current = null;
    document.body.classList.remove('nav-rs-on');
    save(clampNav(d.w + x - d.x));
  };
  return (
    <div
      className="nav-rs"
      role="separator"
      aria-orientation="vertical"
      aria-controls="sidebar"
      aria-label="왼쪽 메뉴 폭"
      aria-valuenow={cur}
      aria-valuemin={NAV_MIN}
      aria-valuemax={NAV_MAX}
      tabIndex={0}
      title="끌어서 폭 조절 · 두 번 누르면 기본 폭"
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        e.preventDefault();
        e.currentTarget.setPointerCapture(e.pointerId);
        drag.current = { x: e.clientX, w: cur };
        document.body.classList.add('nav-rs-on');
      }}
      onPointerMove={(e) => {
        const d = drag.current;
        if (d) setW(clampNav(d.w + e.clientX - d.x));
      }}
      onPointerUp={(e) => end(e.clientX)}
      onPointerCancel={(e) => end(e.clientX)}
      onDoubleClick={() => save(null)}
      onKeyDown={(e) => {
        const next = e.key === 'ArrowLeft' ? cur - NAV_STEP : e.key === 'ArrowRight' ? cur + NAV_STEP : e.key === 'Home' ? NAV_MIN : e.key === 'End' ? NAV_MAX : e.key === 'Enter' ? NAV_DEF : null;
        if (next == null) return;
        e.preventDefault();
        save(e.key === 'Enter' ? null : clampNav(next));
      }}
    />
  );
}

export function SideNav({ route: here }: { route: string }) {
  const { role, isEditor } = usePortal();
  // 컴포넌트에 딸린 가이드 · 사용 예시 · Figma 비교는 그 컴포넌트를 현재 위치로
  const route = hostRoute(here);
  const all = sections(role);
  const cur = sectionOf(route, role);
  const [, , items] = all.find(([k]) => k === cur)!;
  const { top, groups } = groupItems(items);
  // 펼친 묶음 (섹션|묶음|둘째 묶음). 지금 페이지가 든 묶음은 늘 펼친다
  const [open, setOpen] = useState<Set<string>>(() => new Set());
  const keyOf = (path: string[]) => [cur, ...path].join('|');
  useEffect(() => {
    const want: string[] = [];
    for (const g of groups) {
      if (!hasRoute(g, route)) continue;
      want.push(keyOf([g.label]));
      for (const x of g.groups) if (hasRoute(x, route)) want.push(keyOf([g.label, x.label]));
    }
    if (want.some((k) => !open.has(k))) setOpen((o) => new Set([...o, ...want]));
  }, [route, cur]); // eslint-disable-line react-hooks/exhaustive-deps
  const allKeys = (gs: NavGroup[], path: string[]): string[] => gs.flatMap((g) => [keyOf([...path, g.label]), ...allKeys(g.groups, [...path, g.label])]);
  // 포털 검색(머리 제목 줄 단추 · 시안 Y-453) 중이면 이 자리에 모든 탭의 검색 결과
  const searching = wordsOf(useFind().q).length > 0;
  const toggle = (k: string) => setOpen((o) => {
    const n = new Set(o);
    if (n.has(k)) n.delete(k);
    else n.add(k);
    return n;
  });
  const link = ([r, l, , tag]: NavItem) => {
    if (!r) return <span key={`empty-${l}`} className="nav-empty">{l}</span>;
    const it = P.item(r);
    const draft = isEditor && it && (P.openDraft('item', r) || P.openDraft('guide', it.key) || P.openDraft('figma', it.key) || P.openDraft('code', it.key) || P.openDraft('text', it.key));
    return (
      <a key={r} href={`#${r}`} className={r === route ? 'on' : ''} aria-current={r === route ? 'page' : undefined}>
        {l}
        {tag ? <span className="nv-tag">{tag}</span> : null}
        <FlagChip code={r} />
        {it && it.status !== 'pub' ? <span className="nv-st">{P.STATUS[it.status]}</span> : null}
        {draft ? <i className="nv-dot" title="초안 있음" /> : null}
      </a>
    );
  };
  const group = (g: NavGroup, path: string[], depth: number): JSX.Element => {
    const k = keyOf(path);
    const on = open.has(k);
    const id = `nav-${k.replace(/[^a-zA-Z0-9가-힣]+/g, '-')}`;
    return (
      <div key={k} className={`nav-grp d${depth}${on ? ' open' : ''}`}>
        <button type="button" className={`nav-acc${hasRoute(g, route) ? ' has' : ''}`} aria-expanded={on} aria-controls={id} onClick={() => toggle(k)}>
          {/* 시안 7-2 Y-192: 이름 → 오른쪽 끝 28 칸에 화살표(닫힘 ⌄ · 열림 ^). 이름 뒤 개수는 12-22 사용자 '갯수가 필요없을것같아'로 뺌 */}
          <span className="nav-acc-l">{g.label}</span>
          {flagged(g) ? <i className="nv-flag-dot" title="최근 바뀐 항목 있음" /> : null}
          <span className="nav-chev" aria-hidden="true"><Icon name="line/chevron-down" size={16} /></span>
        </button>
        {on ? (
          <div id={id} className="nav-grp-body">
            {g.items.map(link)}
            {g.groups.map((x) => group(x, [...path, x.label], depth + 1))}
          </div>
        ) : null}
      </div>
    );
  };
  const label = all.find(([k]) => k === cur)![1];
  return (
    <>
      {/* 2뎁스는 위쪽 탭(PortalTabs). 왼쪽 목록은 고른 2뎁스의 3뎁스 묶음 → 문서만 */}
      <div className="nav-head">
        <div className="nav-title">{searching ? '검색 결과' : cur === 'home' ? '디자인 포털' : label}</div>
      </div>
      <div className={`nav-search${searching ? ' q' : ''}`}>
        {searching ? (
          <PortalResults route={route} cur={cur} />
        ) : (
          <>
            {top.map(link)}
            {groups.map((g) => group(g, [g.label], 0))}
          </>
        )}
      </div>
      {/* 목록 전체 펼치기 · 접기: 목록 맨 아래에 고정 (검색 결과를 보는 동안은 숨김) */}
      {groups.length ? (
        <div className="nav-all nav-foot">
          <button type="button" title="목록 전체 펼침" onClick={() => setOpen(new Set(allKeys(groups, [])))}>
            펼치기 <Icon name="line/chevron-down" size={12} />
          </button>
          <button type="button" title="목록 전체 닫힘" onClick={() => setOpen(new Set())}>
            접기 <Icon name="line/chevron-up" size={12} />
          </button>
        </div>
      ) : null}
    </>
  );
}

/** 디자인 포털 2뎁스 탭: DS라이브러리 · SB라이브러리 · 거버넌스 · Workboard (+ 역할 작업 메뉴) */
export function PortalTabs({ route }: { route: string }) {
  const { role } = usePortal();
  const cur = sectionOf(hostRoute(route), role);
  const n = workCount(role);
  return (
    <>
      {sections(role)
        .filter(([k]) => k !== 'home')
        .map(([k, label, items]) => (
          <a key={k} href={`#${items.find(([r]) => r)?.[0] || 'overview'}`} className={`${k === cur ? 'on' : ''}${k === 'work' ? ' admin' : ''}`} aria-current={k === cur ? 'true' : undefined} onClick={endFind}>
            {label}
            {k === 'work' && n ? <em>{n}</em> : null}
          </a>
        ))}
    </>
  );
}

/** 이전 · 다음 (같은 섹션 안에서) */
export function Pager({ route }: { route: string }) {
  const { role } = usePortal();
  const items = sections(role).find(([k]) => k === sectionOf(route, role))![2].filter(([r]) => r);
  const i = items.findIndex(([r]) => r === route);
  if (i < 0) return null;
  const prev = items[i - 1];
  const next = items[i + 1];
  return (
    <nav className="pager" aria-label="이전 · 다음 문서">
      {prev ? (
        <a href={`#${prev[0]}`}>
          <span>이전 문서</span>
          <b>{prev[1]}</b>
        </a>
      ) : (
        <span />
      )}
      {next ? (
        <a className="nx" href={`#${next[0]}`}>
          <span>다음 문서</span>
          <b>{next[1]}</b>
        </a>
      ) : null}
    </nav>
  );
}

const CAN_DO: Record<Role, string> = {
  viewer: '문서를 읽습니다. 담당 역할로 바꾸면 그 자리에서 고칠 수 있습니다.',
  ux: '기준 편집(레이아웃 규칙 · 규칙 · 사용 가이드) · 업무 블록 · 컴포넌트 설명',
  ds: '토큰 · 컴포넌트 · 공통 블록 · 소스 변환 · 디자인 요청',
  approver: '운영 서버 배포 · 반려 · 롤백 · 재검수 대상 SB · 권한 확인',
};

/** 오른쪽 위 역할 버튼: 에디터 모드면 색이 바뀌고 초안 수 배지가 붙는다. 누르면 고칠 수 있는 것 · 내 초안 · 게시 버전 · 역할 바꾸기 */
export function RoleMenu() {
  const { role, setRole, isEditor } = usePortal();
  const [open, setOpen] = useState(false);
  const [theme, setTheme] = useTheme();
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key !== 'Escape' : box.current?.contains(e.target as Node)) return;
      // 처리한 Esc는 표시해 둔다: 디스크립션 창 등 바깥 Esc 처리가 함께 닫지 않게
      if (e instanceof KeyboardEvent) e.preventDefault();
      setOpen(false);
    };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', close);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', close);
    };
  }, [open]);
  const mine = role === 'approver' ? P.drafts((d) => d.status === 'draft' && !!d.requested).length : P.drafts((d) => d.status === 'draft' && d.by === role).length;
  const pv = P.previewVersion();
  return (
    <div className="role-menu" ref={box}>
      <button type="button" className={`role-btn${isEditor ? ' on' : ''}`} aria-expanded={open} aria-haspopup="dialog" title="계정 · 역할" onClick={() => setOpen((o) => !o)}>
        <Icon name="filled/user" size={16} />
        {isEditor ? '✎ ' : ''}
        {P.ROLES[role]}
        {isEditor && mine ? <em className="role-badge" aria-label={`초안 ${mine}건`}>{mine}</em> : null}
        <Icon name={open ? 'line/chevron-up' : 'line/chevron-down'} size={16} />
      </button>
      {open ? (
        <div className="role-pop" role="dialog" aria-label="역할 · 에디터 모드">
          <p className="role-pop-t">{isEditor ? '에디터 모드' : '보기 모드'}</p>
          <p className="role-pop-d">{isEditor ? <>고칠 수 있는 것<br /><b>{CAN_DO[role]}</b></> : CAN_DO.viewer}</p>
          {isEditor ? (
            <a className="role-pop-row" href={role === 'approver' ? '#deploy' : '#my'} onClick={() => setOpen(false)}>
              <span>{role === 'approver' ? '배포 요청' : '내 변경'}</span>
              <b>{mine}건 →</b>
            </a>
          ) : null}
          <div className="role-pop-row">
            <span>운영 버전</span>
            <b className="mono">
              {P.version()}
              {pv ? ` · 다음 ${pv}` : ''}
            </b>
          </div>
          <label className="role-pop-sel">
            <span>역할 바꾸기 (POC: SB Studio 로그인 대신)</span>
            <select id="ptRole" value={role} onChange={(e) => (setRole(e.target.value as Role), setOpen(false))}>
              {(Object.entries(P.ROLES) as [Role, string][]).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </label>
          {/* 다크 모드: 스튜디오 계정 팝업과 같은 자리 · 같은 DS Switch(medium). 포털 화면만 어두워지고 미리보기는 원소스(theme.ts) */}
          <div className="role-pop-row role-pop-dm">
            <span id="role-dm-l">다크 모드</span>
            <Switch size="medium" aria-labelledby="role-dm-l" selection={theme === 'dark' ? 'checked' : 'unchecked'} onSelectionChange={(s) => setTheme(s === 'checked' ? 'dark' : 'light')} />
          </div>
        </div>
      ) : null}
    </div>
  );
}

/** 설명 편집 모드의 아래 띠: 고친 곳 수 · 한 번에 초안 저장 · 취소 */
export function TextEditBar() {
  const { role, textEdit, setTextEdit, pending, setPending, toast } = usePortal();
  if (!textEdit) return null;
  const L = Object.values(pending).filter((x) => x.value.trim() !== x.before.trim());
  const save = () => {
    const ids = new Set<string>();
    const fails: string[] = [];
    for (const x of L) {
      try {
        const d = x.onSave ? x.onSave(x.value.trim()) : P.draftText(role, x.scopeKey, x.scopeName, x.path, x.label, x.before, x.value.trim());
        if (d && typeof d === 'object' && 'id' in d) ids.add(String((d as { id: string }).id));
      } catch (e) {
        fails.push(`${x.label}: ${(e as Error).message}`);
      }
    }
    setPending({});
    toast(fails.length ? fails.join(' · ') : `${L.length}곳을 초안 ${[...ids].join(', ')}에 담았습니다 · 내 변경에서 미리보기 확인 후 배포 요청`);
  };
  return (
    <div className="te-bar" role="region" aria-label="편집">
      <b>편집 중</b>
      <span>{L.length ? `고친 글 ${L.length}곳` : '입력칸의 글을 고치세요'}</span>
      <button type="button" className="btn2 primary sm" disabled={!L.length} onClick={save}>
        초안 저장
      </button>
      <button type="button" className="btn2 sm" disabled={!L.length} onClick={() => setPending({})}>
        고친 것 되돌리기
      </button>
      <button
        type="button"
        className="btn2 sm"
        onClick={() => {
          if (L.length && !confirm(`저장하지 않은 ${L.length}곳이 있습니다. 버리고 끌까요?`)) return;
          setPending({});
          setTextEdit(false);
        }}
      >
        끄기
      </button>
    </div>
  );
}

export const iconCount = () => icons.icons.length;
