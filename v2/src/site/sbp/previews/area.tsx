// 등록 UI 패턴 미리보기 · 영역 · 레이아웃 · 페이지 헤더 · 액션 · 상세정보 (DS 컴포넌트 + sbp/kit 틀)
import type { FC } from 'react';
import { Button } from '../../../ds';
import { Card, DataItem, Grow, Mock, Row, Stack } from '../kit';

export const area: Record<string, FC> = {
  detail_info: () => (
    <Mock note="마스터 성격 대표 정보. 요약(최대 4쌍) + 더보기 토글, 펼치면 상세(1~4열) 노출. 값은 모두 읽기 전용.">
      <Card pad={20}>
        <Row gap={32} wrap>
          <DataItem k="회선번호" v="010-0000-0000" />
          <DataItem k="고객명" v="홍길동" />
          <DataItem k="코드" v="0000-0000" />
          <DataItem k="등록일" v="0000.00.00" />
          <Grow />
          <Button type="text" appearance="base" size="small" label="접기" showTrailingIcon trailingIcon="line/chevron-up" />
        </Row>
        <Card tone="faint" pad={14} style={{ marginTop: 'var(--space-14)', border: 0 }}>
          <Row gap={24} wrap align="flex-start">
            {[
              ['구분', '옵션 1', '등록일', '0000.00.00'],
              ['등급', '옵션 2', '변경일시', '0000.00.00 00:00:00'],
              ['채널', '옵션 3', '금액', '10,000원'],
              ['담당자', '홍길동', '건수', '000'],
            ].map(([a, b, c, d]) => (
              <Stack key={a} gap={12} style={{ flex: '1 1 120px' }}>
                <DataItem k={a} v={b} />
                <DataItem k={c} v={d} />
              </Stack>
            ))}
          </Row>
        </Card>
      </Card>
    </Mock>
  ),
};
