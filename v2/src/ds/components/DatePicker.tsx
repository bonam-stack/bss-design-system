// DatePicker: DateField 아래에 Calendar를 띄워 날짜 · 기간을 고른다. 달력 버튼으로 열고 닫으며, 적용하면 필드에 반영하고 닫는다.
// Figma: BSS_DS_Library_Component_v2.0 ❖ Date Field / Date Picker › DatePicker (5711:15939) · mode 4, showCalendar
// 토큰: DS 컴포넌트 명세 datePicker (필드–달력 거리 date-picker-space-offset). 색 · 글자는 dateField · calendar 토큰을 쓴다
// 키보드: 달력 단추로 열면 달력 안으로 포커스가 들어가고(키보드로 열면 고른 날짜 → 오늘 → 1일, 마우스로 열면 달력 자체),
//   Esc · 적용 · 취소로 닫으면 달력 단추로 돌아온다. 포커스가 필드 · 달력 밖으로 나가면 닫는다.
//   portal이면 Tab 순서를 제자리처럼 맞춘다(단추 → 달력 → 필드 다음 요소, 포커스를 가두는 창 안이면 그 안에서).
//   아래 자리가 모자라면 달력을 입력 상자 위로 뒤집고, 위아래 모두 모자라면(필드가 화면 가운데쯤) 달력 단추로 열 때 화면을 필요한 만큼만 굴려
//   필드 아래(또는 위)에 자리를 만든다(필드를 덮지 않게). 더 굴릴 수 없을 때만 넓은 쪽을 기준으로 원래 크기 그대로 화면 안으로 밀어 넣는다(필드와 겹칠 수 있음).
//   창 높이가 달력보다 낮을 때만 달력 높이를 줄여 안에서 스크롤한다(마지막 수단).
//   showCalendar로 처음부터 펼쳐 둔 달력(문서 예시)은 한 번 닫히기 전까지 바깥을 눌러도 닫지 않는다
import { useEffect, useId, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { Calendar } from './Calendar';
import type { CalendarValue } from './Calendar';
import { DateField } from './DateField';
import type { DateFieldMode, DateFieldValue } from './DateField';
import { tok, ds, useIsoLayoutEffect, useMergedRef } from '../shared';
import type { Importance } from '../field';
import { Layer, LAYER_Z, focusables, useAnchorRect } from '../parts/Layer';
import { fadeSmall, useOuterLeaving, usePresence } from '../parts/Presence';

export interface DatePickerProps {
  /** date 날짜 · dateTime 날짜+시간 · dateRange 기간 · dateTimeRange 기간+시간 (달력은 range · showTime을 이에 맞춘다) */
  mode?: DateFieldMode;
  /** 달력을 펼친다. 바꾸면 그 값으로 열고 닫으며, 달력 버튼 · 적용 · 취소 · Esc로도 열고 닫는다 */
  showCalendar?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** 값. 주면 제어 컴포넌트 (onChange로 새 값을 받는다) */
  value?: DateFieldValue;
  defaultValue?: DateFieldValue;
  onChange?: (value: DateFieldValue) => void;
  size?: 'large' | 'medium' | 'small';
  importance?: Importance;
  invalid?: boolean | 'true' | 'false';
  disabled?: boolean;
  readOnly?: boolean;
  label?: string;
  showLabel?: boolean;
  helperText?: string;
  showHelperText?: boolean;
  /** 달력에 처음 보여 줄 연월 (YYYY.MM). 기본은 값의 달, 값이 없으면 오늘의 달 */
  monthLabel?: string;
  /** 오늘 (YYYY.MM.DD). 기본은 실제 오늘 */
  today?: string;
  min?: string;
  max?: string;
  width?: number | string;
  /** 달력을 화면 위 레이어로 띄운다 (모달처럼 넘침을 자르는 상자 안에서 쓸 때). true면 document.body에, 요소를 넘기면 그 안에 (기본 false = 필드 아래 제자리) */
  portal?: boolean | Element;
  className?: string;
  style?: CSSProperties;
}

const todayKey = () => {
  const d = new Date();
  return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}`;
};
const toCalendar = (v: DateFieldValue): CalendarValue => ({ start: v.date, end: v.endDate, startTime: v.time, endTime: v.endTime });
/** Tab으로 갈 수 있는 요소 (달력 날짜는 고른 칸 하나만 Tab 순서에 있다) */
const tabbables = (el: HTMLElement) => focusables(el).filter((x) => x.tabIndex >= 0);
const toField = (v: CalendarValue): DateFieldValue => ({ date: v.start, endDate: v.end, time: v.startTime, endTime: v.endTime });

export const DatePicker = ds<HTMLDivElement, DatePickerProps>(function DatePicker({ mode = 'date', showCalendar = true, onOpenChange, value, defaultValue = {}, onChange, size = 'large', importance = 'none', invalid, disabled, readOnly, label = 'Label', showLabel = false, helperText = 'HelperText', showHelperText = false, monthLabel, today, min, max, width, portal, className, style }: DatePickerProps, ref) {
  const [open, setOpenInner] = useState(showCalendar);
  useEffect(() => setOpenInner(showCalendar), [showCalendar]);
  /** 지금 열림. 같은 값이면 onOpenChange를 다시 부르지 않는다 (Tab으로 달력을 떠날 때 닫기와 포커스가 나가서 닫기가 겹쳐도 한 번만) */
  const openNow = useRef(open);
  openNow.current = open;
  const setOpen = (o: boolean) => {
    if (openNow.current === o) return;
    openNow.current = o;
    setOpenInner(o);
    onOpenChange?.(o);
  };
  const [inner, setInner] = useState<DateFieldValue>(defaultValue);
  const v = value ?? inner;
  const set = (next: DateFieldValue) => {
    if (value === undefined) setInner(next);
    onChange?.(next);
  };
  const root = useRef<HTMLDivElement>(null);
  const rootRef = useMergedRef(root, ref);
  const cal = useRef<HTMLDivElement>(null);
  const range = mode === 'dateRange' || mode === 'dateTimeRange';
  const withTime = mode === 'dateTime' || mode === 'dateTimeRange';
  const locked = disabled || readOnly;
  const show = open && !locked;
  // portal이면 필드의 화면 좌표 바로 아래에 띄운다
  // 필드를 담은 창이 사라지면 화면 위로 띄운 것도 함께 닫는다
  const outer = useOuterLeaving();
  const p = usePresence(cal, show && !(portal && outer), false);
  // 달력 단추로 연 달력만 포커스를 옮기고 닫는다 (showCalendar로 펼쳐 둔 문서 예시는 그대로): 'key' 키보드 · 'pointer' 마우스
  const byUser = useRef<'key' | 'pointer' | null>(null);
  // 아래 자리가 모자라면 입력 상자 위로 뒤집는다 (필드와의 간격은 뒤집은 쪽에). 위아래 모두 모자라면 단추로 연 달력은 화면을 굴려 자리를 만들고,
  // 더 굴릴 수 없으면 원래 크기로 화면 안으로 민다 — 창이 달력보다 낮을 때만 달력(Calendar) 높이를 줄인다
  const anchor = useAnchorRect(root, p.mounted && !!portal, cal, {
    box: () => root.current?.querySelector<HTMLElement>('[data-part="controlGroup"]') ?? null,
    fit: () => (cal.current?.firstElementChild as HTMLElement | null) ?? null,
    room: () => !!byUser.current,
  });
  const calShown = p.mounted && (!portal || !!anchor);
  const calId = useId();

  const pointer = useRef(false);
  const button = () => root.current?.querySelector<HTMLElement>('[data-part="calendarButton"]') ?? null;
  /** 닫는다. 포커스가 달력 안(또는 어디에도 없음)이면 달력 단추로 돌려준다 — 달력이 사라지며 포커스를 잃지 않게 (필드 칸에 있으면 그대로) */
  const close = () => {
    const a = document.activeElement;
    const back = !a || a === document.body || !!cal.current?.contains(a);
    setOpen(false);
    if (back) button()?.focus();
  };
  /** 처음부터 펼쳐 둔 달력(showCalendar 기본값 · 문서 예시): 한 번 닫히기 전까지 바깥을 눌러도 닫지 않는다 (다른 예시를 눌러도 남게) */
  const fixed = useRef(open);
  useEffect(() => {
    if (!show) byUser.current = null;
    if (!open) fixed.current = false;
  }, [show, open]);
  // 열리면 달력 안으로: 키보드면 고른 날짜(→ 오늘 → 1일, 막힌 날은 건너뜀) 칸, 마우스면 달력 자체(날짜에 포커스 링을 띄우지 않는다).
  // 사라지는 중에 다시 열어도(p.round) 다시 옮긴다. 마우스로 연 때는 화면을 움직이지 않는다
  useEffect(() => {
    const c = cal.current;
    if (!calShown || !byUser.current || !c || c.contains(document.activeElement)) return;
    const key = byUser.current === 'key';
    const day = key ? c.querySelector<HTMLElement>('[data-date][tabindex="0"]:not([disabled])') ?? tabbables(c)[0] ?? null : null;
    (day ?? c).focus({ preventScroll: !key });
  }, [calShown, p.round]); // eslint-disable-line react-hooks/exhaustive-deps
  // 달력 단추가 열린 달력을 가리키게 (화면 읽기 · 포커스를 가두는 창이 단추의 Tab을 달력에 넘기는 데 쓴다)
  useIsoLayoutEffect(() => {
    const b = button();
    if (!b) return;
    b.setAttribute('aria-expanded', String(show && calShown));
    if (show && calShown) b.setAttribute('aria-controls', calId);
    else b.removeAttribute('aria-controls');
  }, [show, calShown]);

  // 칸이 스크롤 상자에 가려져 달력을 숨기면, 달력 안 포커스는 달력 단추로 (숨긴 요소의 포커스가 body로 빠지지 않게 · 화면은 움직이지 않는다)
  useIsoLayoutEffect(() => {
    if (anchor?.hidden && cal.current?.contains(document.activeElement)) button()?.focus({ preventScroll: true });
  }, [anchor?.hidden]);

  // 바깥을 누르면 닫는다 (처음부터 펼쳐 둔 달력은 빼고)
  useEffect(() => {
    if (!show || fixed.current) return;
    const close = (e: PointerEvent) => {
      const t = e.target as Node;
      if (root.current && !root.current.contains(t) && !cal.current?.contains(t)) setOpen(false);
    };
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }); // eslint-disable-line react-hooks/exhaustive-deps

  // 단추로 연 달력: 포커스가 필드 · 달력 밖으로 나가면 닫고, 포커스가 어디에도 없을 때의 Esc도 받는다
  useEffect(() => {
    if (!show || !byUser.current) return;
    const leave = (e: FocusEvent) => {
      const t = e.target as Node;
      if (!root.current?.contains(t) && !cal.current?.contains(t)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.defaultPrevented || (document.activeElement && document.activeElement !== document.body)) return;
      e.preventDefault();
      close();
    };
    document.addEventListener('focusin', leave);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('focusin', leave);
      document.removeEventListener('keydown', esc);
    };
  }); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div
      ref={rootRef}
      className={className}
      onPointerDownCapture={() => (pointer.current = true)}
      onKeyDownCapture={() => (pointer.current = false)}
      onKeyDown={(e) => {
        if (!show) return;
        // Esc: 달력 안 시간 목록 등이 먼저 처리한 Esc(defaultPrevented)는 그것만 닫히게 두고(바깥 창으로도 보내지 않는다), 아니면 달력을 닫는다
        if (e.key === 'Escape') {
          e.stopPropagation();
          if (e.defaultPrevented) return;
          e.preventDefault();
          close();
          return;
        }
        if (e.defaultPrevented) return;
        // portal 달력은 body 끝에 있어 Tab이 건너뛴다: 제자리에 그린 것처럼 단추 → 달력 첫 요소 → (마지막 요소에서) 닫고 필드 다음 요소로.
        // 칸이 가려져 숨긴 달력(hidden)은 건너뛴다 — 기본 Tab으로 다음 요소에 가고 달력은 닫힌다
        if (e.key !== 'Tab' || !portal || !cal.current || anchor?.hidden) return;
        const t = e.target as HTMLElement;
        const list = tabbables(cal.current);
        if (!e.shiftKey && t === button() && list.length) {
          e.preventDefault();
          list[0].focus();
        } else if (e.shiftKey && cal.current.contains(t) && (t === list[0] || t === cal.current)) {
          e.preventDefault();
          button()?.focus();
        } else if (!e.shiftKey && cal.current.contains(t) && (t === list[list.length - 1] || !list.length)) {
          e.preventDefault();
          // 필드 다음 요소로. 포커스를 가두는 창(Modal 등, data-ds-trap) 안이면 그 안에서 찾고, 창의 끝이면 창의 처음으로 (가두지 않는 창은 문서 순서대로)
          const scope = root.current?.closest<HTMLElement>('[data-ds-trap]') ?? document.body;
          const all = focusables(scope).filter((x) => x.tabIndex >= 0 && !cal.current?.contains(x));
          let last = -1;
          all.forEach((x, i) => root.current?.contains(x) && (last = i));
          setOpen(false);
          (all[last + 1] ?? (scope === document.body ? null : all[0]) ?? button())?.focus();
        }
      }}
      style={{ position: 'relative', display: 'inline-flex', flexDirection: 'column', ...style }}
    >
      <DateField
        mode={mode}
        value={v}
        onChange={set}
        size={size}
        importance={importance}
        invalid={invalid}
        disabled={disabled}
        readOnly={readOnly}
        state={show ? 'focus' : undefined}
        label={label}
        showLabel={showLabel}
        helperText={helperText}
        showHelperText={showHelperText}
        width={width}
        onCalendarClick={() => {
          if (show) return close();
          byUser.current = pointer.current ? 'pointer' : 'key';
          setOpen(true);
        }}
      />
      {/* calendarAnchor: 높이 0, 달력은 필드 아래에 떠서 다른 내용을 밀지 않는다 */}
      <div data-part="calendarAnchor" style={{ position: 'relative', height: 0 }}>
        {calShown ? (
          <Layer portal={portal}>
          {/* tabIndex -1: 마우스로 열었을 때 포커스를 받아 Esc가 먹게 (Tab 순서에는 없음, 안쪽 칸 · 단추가 제 포커스 링을 그린다) */}
          <div ref={cal} id={calId} tabIndex={-1} data-part="calendarLayer" data-ds-layer={portal ? '' : undefined} style={{ ...(portal && anchor ? { position: 'fixed', top: anchor.y, left: anchor.x, zIndex: LAYER_Z + 1, ...(anchor.side === 'top' ? { paddingBottom: tok('date-picker-space-offset') } : { paddingTop: tok('date-picker-space-offset') }), ...(anchor.hidden ? { visibility: 'hidden' } : null) } : { position: 'absolute', top: tok('date-picker-space-offset'), left: 0, zIndex: 10 }), outline: 'none', ...fadeSmall(p) }}>
          <Calendar
            key={`${mode}-${p.round}`}
            style={portal && anchor && anchor.maxHeight !== null ? { maxHeight: anchor.maxHeight, overflowY: 'auto', overflowX: 'hidden' } : undefined}
            selectionMode={range ? 'range' : 'single'}
            showTime={withTime}
            monthLabel={monthLabel ?? (v.date || today || todayKey()).slice(0, 7)}
            defaultValue={toCalendar(v)}
            today={today}
            min={min}
            max={max}
            onApply={(cv) => {
              set({ ...v, ...toField(cv) });
              close();
            }}
            onCancel={close}
          />
          </div>
          </Layer>
        ) : null}
      </div>
    </div>
  );
});

/** 포털 미리보기 · 예시의 기본 글 */
/** 포털 미리보기 · 예시: Figma 예시처럼 2026.10 달력, 오늘 2026.10.08 */
DatePicker.meta = { texts: { label: 'Label', helperText: 'HelperText' }, samples: { '*': { monthLabel: '2026.10', today: '2026.10.08' } } };
