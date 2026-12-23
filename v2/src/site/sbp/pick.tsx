// SB 블록 미리보기 · 직접 해보기에서 쓰는 Select · DatePicker (DS 컴포넌트 그대로, 창을 띄우는 자리만 고른다).
// 직접 해보기 틀(SbPatternPage .sbp-try)이 TryLayer를 켜면, 눌러서 여는 목록 · 달력 창을 문서 맨 위층(portal)에 띄워
// 안쪽 틀(스크롤 본문 · 카드 · 팝업)에 잘리지 않게 한다(12-23 '끊기는 거 없게 다 움직여서 볼 수 있도록').
// 처음부터 펼쳐 보이는 창(Select state="open" · DatePicker showCalendar 기본값)과 상태 그림은 그 자리 그대로 — 상태 그림 틀은 창만큼 늘어난다(fitLayers).
// 맨 위층은 body 바로 밑이 아니라 미리보기 라이트 층(theme.ts lightLayerHost)이다: 다크 모드에서도 미리보기에서 연 창은 원소스(라이트)로 그린다.
import { createContext, forwardRef, useContext } from 'react';
import type { ComponentPropsWithoutRef, ElementRef } from 'react';
import { DatePicker as DsDatePicker, Select as DsSelect } from '../../ds';
import { lightLayerHost } from '../theme';

export const TryLayer = createContext(false);

export const Select = forwardRef<ElementRef<typeof DsSelect>, ComponentPropsWithoutRef<typeof DsSelect>>(function Select(p, ref) {
  const up = useContext(TryLayer) && p.state !== 'open';
  return <DsSelect ref={ref} {...p} portal={p.portal ?? (up ? lightLayerHost() : undefined)} />;
});

export const DatePicker = forwardRef<ElementRef<typeof DsDatePicker>, ComponentPropsWithoutRef<typeof DsDatePicker>>(function DatePicker(p, ref) {
  const up = useContext(TryLayer) && p.showCalendar === false;
  return <DsDatePicker ref={ref} {...p} portal={p.portal ?? (up ? lightLayerHost() : undefined)} />;
});
