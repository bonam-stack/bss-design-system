// 등록 UI 패턴 미리보기 · 테이블 · 스테이터스 바 (DS 컴포넌트 + sbp/kit 틀)
import type { FC } from 'react';
import { Badge, Button, Pagination, tok } from '../../../ds';
import { Bar, Card, DataGrid, Grow, Mock, Slot, Text } from '../kit';

const st = (label: string, tone: 'info' | 'neutral' | 'success') => <Badge type="basic" tone={tone} size="medium" emphasis="subtle" label={label} />;

export const table: Record<string, FC> = {
  table_basic: () => (
    <Mock note="일반 목록 · 게시판 그리드. 모든 헤더 = GridHeader, 본문 = GridCell. 정렬 · 페이지 이동으로 좁혀 본다.">
      <Card pad={0} style={{ overflow: 'hidden' }}>
        <DataGrid
          cols={[{ label: '번호', sort: true, w: tok('size-72') }, { label: '상품명', sort: true }, { label: '상태' }, { label: '금액(원)', sort: true, align: 'right' }, { label: '등록일', sort: true }]}
          rows={[
            ['1024', '5G 프리미엄', st('운영중', 'info'), '#59,000', '2026.09.01'],
            ['1023', '5G 스탠다드', st('운영중', 'info'), '#45,000', '2026.08.21'],
            ['1022', '인터넷 500M', st('대기', 'neutral'), '#33,000', '2026.08.14'],
            ['1021', '로밍 패스', st('신설', 'success'), '#11,000', '2026.08.02'],
          ]}
        />
      </Card>
    </Mock>
  ),
  statusbar_paging: () => (
    <Mock note="일반 테이블 하단 스테이터스 바. 건수 · 페이지 이동 · 목록 개수. 테이블 바로 아래에 한 박스처럼 붙는다.">
      <Card pad={0} style={{ overflow: 'hidden' }}>
        <Slot h="medium" style={{ border: 0, borderRadius: 0 }}>table_basic</Slot>
        <Bar>
          <Text size={14} tone="muted">
            총 <b>128</b>건 · 10개씩
          </Text>
          <Grow />
          <Pagination total={4} defaultPage={1} />
          <Grow />
          <Button type="text" appearance="base" size="small" label="관련 업무" showTrailingIcon trailingIcon="line/chevron-down" />
        </Bar>
      </Card>
    </Mock>
  ),
};
