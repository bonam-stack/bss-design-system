# 컴포넌트 토큰: divider

> DS 토큰 원본에서 생성한 문서다. 직접 고치지 않고, 변경이 필요하면 DS에 요청한다.

## 컴포넌트

| 컴포넌트 | 피그마 컴포넌트 세트 |
| --- | --- |
| divider | 2366:22931 |

## 토큰 (2개: confirmed 2)

| 토큰 | CSS | 설명 | 값 | 참조 | 상태 | 운영 | 피그마 근거 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `divider-color-border-default` | `--divider-color-border-default` | 구분선 색(gray 200)으로, 영역·항목 사이를 나누는 Divider 선(실선·점선, 가로·세로)에만 쓰며, 표 칸 구분선은 table 토큰을 쓴다. | #DCE0E5 | color-border-neutral-muted → color-gray-200 | confirmed | O | 2366:22931 모든 변형(type solid·dashed, direction horizontal·vertical), line stroke: #DCE0E5 |
| `divider-borderWidth` | `--divider-border-width` | 구분선 두께(1px)로, Divider 선(실선·점선, 가로·세로)에만 쓴다. | 1px | borderWidth-thin → borderWidth-1 | confirmed | O | 2366:22931 모든 변형(type solid·dashed, direction horizontal·vertical), line stroke: 1 |

## 참고

- **source**: 피그마 ❖ Divider 페이지 Divider(2366:22931) 적용값
- **decisions**: 색은 color-border-neutral-muted, 두께는 borderWidth-thin을 참조하는 컴포넌트 토큰(divider-*)을 둔다. type(실선·점선)·direction(가로·세로)은 모양 차이라 토큰이 같다
