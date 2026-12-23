# 컴포넌트 토큰: stripe

> DS 토큰 원본에서 생성한 문서다. 직접 고치지 않고, 변경이 필요하면 DS에 요청한다.

## 컴포넌트

| 컴포넌트 | 피그마 컴포넌트 세트 |
| --- | --- |
| stripe | 15072:520 |

## 글자 스타일

> 컴포넌트 글자에는 Component 토큰이 없다. 피그마는 글자 레이어에 텍스트 스타일을, 코드는 Semantic 글자 변수를 그대로 쓴다. `+ tabular-nums`가 붙은 대상은 숫자 폭을 고정한다(코드 `font-variant-numeric: tabular-nums`, 피그마 `label/[크기]/tabular/[굵기]` 스타일).

| 대상 키 | 대상 | 글자 스타일 | 피그마 텍스트 스타일 | 값 (크기/줄 높이 굵기 자간) | 피그마 근거 |
| --- | --- | --- | --- | --- | --- |
| `stripe-message` | 스트라이프 문구 | `font-label-16-600` | `label/16/600` | 16px/24px 600 -0.2px | 15072:520 모든 변형, message: text style label/16/600 |

## 토큰 (25개: confirmed 25)

| 토큰 | CSS | 설명 | 값 | 참조 | 상태 | 운영 | 피그마 근거 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `stripe-info-color-bg-default` | `--stripe-info-color-bg-default` | 정보 스트라이프의 바탕 색으로, tone=info 스트라이프에만 쓴다. | #EAF3FF | color-bg-info-faint → color-blue-50 | confirmed | O | 15072:520 tone=info, root: #EAF3FF |
| `stripe-info-color-border-default` | `--stripe-info-color-border-default` | 정보 스트라이프의 테두리 색(1px, 안쪽)으로, tone=info 스트라이프에만 쓴다. | #5895FF | color-border-info-strong → color-blue-500 | confirmed | O | 15072:520 tone=info, root stroke: #5895FF |
| `stripe-info-icon-color-fg-default` | `--stripe-info-icon-color-fg-default` | 정보 스트라이프 앞 아이콘 색으로, tone=info 스트라이프의 아이콘에만 쓴다. | #5895FF | color-fg-info-muted → color-blue-500 | confirmed | O | 15072:520 tone=info, IconSlot: #5895FF |
| `stripe-info-message-color-fg-default` | `--stripe-info-message-color-fg-default` | 정보 스트라이프 문구 색으로, tone=info 스트라이프의 문구에만 쓴다. | #135BE0 | color-fg-info-strongest → color-blue-700 | confirmed | O | 15072:520 tone=info, message: #135BE0 |
| `stripe-attention-color-bg-default` | `--stripe-attention-color-bg-default` | 주의 스트라이프의 바탕 색으로, tone=attention 스트라이프에만 쓴다. | #FFF7DC | color-bg-attention-faint → color-yellow-50 | confirmed | O | 15072:520 tone=attention, root: #FFF7DC |
| `stripe-attention-color-border-default` | `--stripe-attention-color-border-default` | 주의 스트라이프의 테두리 색(1px, 안쪽)으로, tone=attention 스트라이프에만 쓴다. | #F5B54F | color-border-attention-strong → color-yellow-600 | confirmed | O | 15072:520 tone=attention, root stroke: #F5B54F |
| `stripe-attention-icon-color-fg-default` | `--stripe-attention-icon-color-fg-default` | 주의 스트라이프 앞 아이콘 색으로, tone=attention 스트라이프의 아이콘에만 쓴다. | #F5B54F | color-fg-attention-muted → color-yellow-600 | confirmed | O | 15072:520 tone=attention, IconSlot: #F5B54F |
| `stripe-attention-message-color-fg-default` | `--stripe-attention-message-color-fg-default` | 주의 스트라이프 문구 색으로, tone=attention 스트라이프의 문구에만 쓴다. | #D17E28 | color-fg-attention-strongest → color-yellow-900 | confirmed | O | 15072:520 tone=attention, message: #D17E28 |
| `stripe-warning-color-bg-default` | `--stripe-warning-color-bg-default` | 경고 스트라이프의 바탕 색으로, tone=warning 스트라이프에만 쓴다. | #FFEEDA | color-bg-warning-faint → color-orange-50 | confirmed | O | 15072:520 tone=warning, root: #FFEEDA |
| `stripe-warning-color-border-default` | `--stripe-warning-color-border-default` | 경고 스트라이프의 테두리 색(1px, 안쪽)으로, tone=warning 스트라이프에만 쓴다. | #FF9D3B | color-border-warning-strong → color-orange-500 | confirmed | O | 15072:520 tone=warning, root stroke: #FF9D3B |
| `stripe-warning-icon-color-fg-default` | `--stripe-warning-icon-color-fg-default` | 경고 스트라이프 앞 아이콘 색으로, tone=warning 스트라이프의 아이콘에만 쓴다. | #FF9D3B | color-fg-warning-muted → color-orange-500 | confirmed | O | 15072:520 tone=warning, IconSlot: #FF9D3B |
| `stripe-warning-message-color-fg-default` | `--stripe-warning-message-color-fg-default` | 경고 스트라이프 문구 색으로, tone=warning 스트라이프의 문구에만 쓴다. | #D66400 | color-fg-warning-strongest → color-orange-800 | confirmed | O | 15072:520 tone=warning, message: #D66400 |
| `stripe-danger-color-bg-default` | `--stripe-danger-color-bg-default` | 위험 스트라이프의 바탕 색으로, tone=danger 스트라이프에만 쓴다. | #FFE9E9 | color-bg-danger-faint → color-red-50 | confirmed | O | 15072:520 tone=danger, root: #FFE9E9 |
| `stripe-danger-color-border-default` | `--stripe-danger-color-border-default` | 위험 스트라이프의 테두리 색(1px, 안쪽)으로, tone=danger 스트라이프에만 쓴다. | #ED3B3E | color-border-danger-strong → color-red-600 | confirmed | O | 15072:520 tone=danger, root stroke: #ED3B3E |
| `stripe-danger-icon-color-fg-default` | `--stripe-danger-icon-color-fg-default` | 위험 스트라이프 앞 아이콘 색으로, tone=danger 스트라이프의 아이콘에만 쓴다. | #EA5154 | color-fg-danger-muted → color-red-500 | confirmed | O | 15072:520 tone=danger, IconSlot: #EA5154 |
| `stripe-danger-message-color-fg-default` | `--stripe-danger-message-color-fg-default` | 위험 스트라이프 문구 색으로, tone=danger 스트라이프의 문구에만 쓴다. | #B8282B | color-fg-danger-strongest → color-red-800 | confirmed | O | 15072:520 tone=danger, message: #B8282B |
| `stripe-message-space-gap` | `--stripe-message-space-gap` | 스트라이프 앞 아이콘과 문구 사이 간격(8px)으로, 스트라이프 문구 영역(messageBox)에만 쓴다. | 8px | space-8 | confirmed | O | 15072:520 모든 변형, messageBox gap: 8 |
| `stripe-icon-size` | `--stripe-icon-size` | 스트라이프 앞 아이콘 크기(20px)로, 스트라이프 아이콘에만 쓴다. | 20px | size-icon-large → size-20 | confirmed | O | 15072:520 모든 변형, IconSlot 너비·높이: 20 |
| `stripe-closeButton-size` | `--stripe-close-button-size` | 스트라이프 닫기 버튼 틀(closeBox)의 크기(가로·세로 24px)로, 20px 닫기 버튼을 문구 줄 높이(24)에 맞춰 가운데 두는 영역에 쓰며, 버튼 크기는 button-iconOnly-large-icon-size를 쓴다. | 24px | size-24 | confirmed | O | 15072:520 모든 변형, closeBox 너비·높이: 24 |
| `stripe-space-paddingX` | `--stripe-space-padding-x` | 스트라이프 좌우 안쪽 여백(20px)으로, 스트라이프에만 쓴다. | 20px | space-20 | confirmed | O | 15072:520 모든 변형, root 좌우: 20 |
| `stripe-space-paddingY` | `--stripe-space-padding-y` | 스트라이프 위아래 안쪽 여백(16px)으로, 스트라이프에만 쓴다. | 16px | space-16 | confirmed | O | 15072:520 모든 변형, root 위아래: 16 |
| `stripe-space-gap` | `--stripe-space-gap` | 스트라이프 문구 영역과 닫기 버튼 사이 간격(24px)으로, 스트라이프에만 쓴다. | 24px | space-24 | confirmed | O | 15072:520 모든 변형, root gap(messageBox–closeBox): 24 |
| `stripe-radius` | `--stripe-radius` | 스트라이프 상자의 모서리(8px)로, 스트라이프에만 쓴다. | 8px | radius-medium → radius-8 | confirmed | O | 15072:520 모든 변형, root: 8 |
| `stripe-borderWidth` | `--stripe-border-width` | 스트라이프 테두리 두께(1px, 안쪽)로, 스트라이프 테두리에만 쓴다. | 1px | borderWidth-thin → borderWidth-1 | confirmed | O | 15072:520 모든 변형, root stroke: 1 |
| `stripe-shadow` | `--stripe-shadow` | 스트라이프 상자의 그림자(xsmall)로, 화면 상단에 겹쳐 뜨는 스트라이프에만 쓴다. | 0px 1px 6px 0px #00000033 | shadow-xsmall | confirmed | O | 15072:520 모든 변형: shadow/xsmall |

## 참조 사유

> Semantic을 거치지 않고 Primitive를 직접 참조하거나, 다른 컴포넌트와 값이 같아도 따로 둔 토큰의 이유다.

- `stripe-info-color-bg-default`: 스트라이프는 tone마다 바탕·테두리·아이콘·문구 색이 다른 것이 변형이라 콜아웃처럼 tone 값을 변형 자리에 쓴다
- `stripe-info-color-border-default`: 스트라이프는 tone마다 바탕·테두리·아이콘·문구 색이 다른 것이 변형이라 콜아웃처럼 tone 값을 변형 자리에 쓴다
- `stripe-info-icon-color-fg-default`: 스트라이프는 tone마다 바탕·테두리·아이콘·문구 색이 다른 것이 변형이라 콜아웃처럼 tone 값을 변형 자리에 쓴다
- `stripe-info-message-color-fg-default`: 스트라이프는 tone마다 바탕·테두리·아이콘·문구 색이 다른 것이 변형이라 콜아웃처럼 tone 값을 변형 자리에 쓴다
- `stripe-attention-color-bg-default`: 스트라이프는 tone마다 바탕·테두리·아이콘·문구 색이 다른 것이 변형이라 콜아웃처럼 tone 값을 변형 자리에 쓴다
- `stripe-attention-color-border-default`: 스트라이프는 tone마다 바탕·테두리·아이콘·문구 색이 다른 것이 변형이라 콜아웃처럼 tone 값을 변형 자리에 쓴다
- `stripe-attention-icon-color-fg-default`: 스트라이프는 tone마다 바탕·테두리·아이콘·문구 색이 다른 것이 변형이라 콜아웃처럼 tone 값을 변형 자리에 쓴다
- `stripe-attention-message-color-fg-default`: 스트라이프는 tone마다 바탕·테두리·아이콘·문구 색이 다른 것이 변형이라 콜아웃처럼 tone 값을 변형 자리에 쓴다
- `stripe-warning-color-bg-default`: 스트라이프는 tone마다 바탕·테두리·아이콘·문구 색이 다른 것이 변형이라 콜아웃처럼 tone 값을 변형 자리에 쓴다
- `stripe-warning-color-border-default`: 스트라이프는 tone마다 바탕·테두리·아이콘·문구 색이 다른 것이 변형이라 콜아웃처럼 tone 값을 변형 자리에 쓴다
- `stripe-warning-icon-color-fg-default`: 스트라이프는 tone마다 바탕·테두리·아이콘·문구 색이 다른 것이 변형이라 콜아웃처럼 tone 값을 변형 자리에 쓴다
- `stripe-warning-message-color-fg-default`: 스트라이프는 tone마다 바탕·테두리·아이콘·문구 색이 다른 것이 변형이라 콜아웃처럼 tone 값을 변형 자리에 쓴다
- `stripe-danger-color-bg-default`: 스트라이프는 tone마다 바탕·테두리·아이콘·문구 색이 다른 것이 변형이라 콜아웃처럼 tone 값을 변형 자리에 쓴다
- `stripe-danger-color-border-default`: 스트라이프는 tone마다 바탕·테두리·아이콘·문구 색이 다른 것이 변형이라 콜아웃처럼 tone 값을 변형 자리에 쓴다
- `stripe-danger-icon-color-fg-default`: 스트라이프는 tone마다 바탕·테두리·아이콘·문구 색이 다른 것이 변형이라 콜아웃처럼 tone 값을 변형 자리에 쓴다
- `stripe-danger-message-color-fg-default`: 스트라이프는 tone마다 바탕·테두리·아이콘·문구 색이 다른 것이 변형이라 콜아웃처럼 tone 값을 변형 자리에 쓴다
- `stripe-closeButton-size`: 닫기 틀 24는 문구 줄 높이에 맞춘 값으로 다른 24 치수와 같이 바꿀 일이 없다
- `stripe-shadow`: 피그마 디자인 값(shadow/xsmall)을 그대로 쓴다

## 참고

- **source**: 피그마 ❖ Stripe 페이지 Stripe(15072:520) 적용값
- **nested**: 아이콘은 IconSlot 20(Filled 계열 아이콘), 닫기 버튼은 닫기 버튼 틀(closeBox, stripe-closeButton-size 24) 가운데에 button-iconOnly(plain, large) 20을 둔다. 너비는 문구에 맞춰 늘어나고(HUG) 높이는 내용으로 정해진다
