# 컴포넌트 토큰: calendar

> DS 토큰 원본에서 생성한 문서다. 직접 고치지 않고, 변경이 필요하면 DS에 요청한다.

## 컴포넌트

| 컴포넌트 | 피그마 컴포넌트 세트 |
| --- | --- |
| calendar | 5711:17631 |
| 조합: DatePicker (dateField + calendar) | 5711:15939 |

## 글자 스타일

> 컴포넌트 글자에는 Component 토큰이 없다. 피그마는 글자 레이어에 텍스트 스타일을, 코드는 Semantic 글자 변수를 그대로 쓴다. `+ tabular-nums`가 붙은 대상은 숫자 폭을 고정한다(코드 `font-variant-numeric: tabular-nums`, 피그마 `label/[크기]/tabular/[굵기]` 스타일).

| 대상 키 | 대상 | 글자 스타일 | 피그마 텍스트 스타일 | 값 (크기/줄 높이 굵기 자간) | 피그마 근거 |
| --- | --- | --- | --- | --- | --- |
| `calendar-title` | 달력 연월 제목 | `font-label-18-600` | `label/18/600` | 18px/26px 600 -0.2px | 5711:17631 titleGroup, selector: text style label/18/600 |
| `calendar-label` | 달력 시간 입력 라벨 | `font-label-12-600` | `label/12/600` | 12px/16px 600 -0.2px | 5711:17609 label: text style label/12/600 |
| `calendar-weekday` | 달력 요일 머리 | `font-label-12-600` | `label/12/600` | 12px/16px 600 -0.2px | 5711:17595 모든 dayType: text style label/12/600 |
| `calendar-date` | 달력 날짜 숫자 | `font-label-14-500` | `label/14/500` | 14px/20px 500 -0.2px | 5711:17035 모든 변형: text style label/14/500 |
| `calendar-separator` | 달력 시간 입력(시·분·초) 사이 구분 기호(:) | `font-label-16-400` | `label/16/400` | 16px/24px 400 -0.2px | 5711:17608 type=range·single, 시·분·초 사이 separator: text style label/16/400 |

## 토큰 (54개: confirmed 54)

| 토큰 | CSS | 설명 | 값 | 참조 | 상태 | 운영 | 피그마 근거 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `calendar-color-bg-default` | `--calendar-color-bg-default` | 달력 상자의 바탕 색(흰색)으로, calendar 상자에만 쓴다. | #FFFFFF | color-bg-base → color-white | confirmed | O | 5711:17631 selectionMode=single·range: #FFFFFF |
| `calendar-color-border-default` | `--calendar-color-border-default` | 달력 상자 테두리 색(gray 300)으로, calendar 상자에만 쓴다. | #C4C9CF | color-border-neutral-strong → color-gray-300 | confirmed | O | 5711:17631 selectionMode=single·range: #C4C9CF |
| `calendar-title-color-fg-default` | `--calendar-title-color-fg-default` | 달력 머리의 연월 제목(2026.10) 글자 색으로, 달력 제목에만 쓴다. | #1C1F23 | color-fg-neutral-strongest → color-gray-900 | confirmed | O | 5711:17631 titleGroup, selector: #1C1F23 |
| `calendar-label-color-fg-default` | `--calendar-label-color-fg-default` | 달력 시간 입력의 라벨(시작·종료) 글자 색으로, 달력 시간 항목에만 쓴다. | #1C1F23 | color-fg-neutral-strongest → color-gray-900 | confirmed | O | 5711:17609 startTime·endTime, label: #1C1F23 |
| `calendar-label-space-gap` | `--calendar-label-space-gap` | 달력 시간 영역에서 라벨(시간·시작·끝)과 시·분·초 선택 칸 사이 가로 간격(12px)으로, 달력 시간 영역(_Item/Calendar/Time)에만 쓰며 시작·끝 묶음 사이는 calendar-time-space-gap을 쓴다. | 12px | space-12 | confirmed | O | 5711:17608 type=range·single, time·startTime·endTime 가로 간격(label–Select(시·분·초)): 12 |
| `calendar-weekday-color-fg-default` | `--calendar-weekday-color-fg-default` | 달력 요일 머리(월~금) 글자 색으로, 평일 요일 머리에만 쓰며, 일·토요일은 calendar-sunday-·calendar-saturday-weekday-color-fg-default를 쓴다. | #697582 | color-fg-neutral-muted-default → color-gray-600 | confirmed | O | 5711:17595 dayType=weekday: #697582 |
| `calendar-sunday-weekday-color-fg-default` | `--calendar-sunday-weekday-color-fg-default` | 달력 일요일 요일 머리 글자 색(빨강)으로, 일요일 머리에만 쓴다. | #ED3B3E | color-fg-danger-strong → color-red-600 | confirmed | O | 5711:17595 dayType=sunday: #ED3B3E |
| `calendar-sunday-date-color-fg-default` | `--calendar-sunday-date-color-fg-default` | 선택되지 않은 일요일 날짜 숫자의 기본 상태 색(빨강)으로, 이번 달 일요일에만 쓴다. | #ED3B3E | color-fg-danger-strong → color-red-600 | confirmed | O | 5711:17035 selection=unselected, rangePosition=none, monthPosition=current, state=default, dayType=sunday: #ED3B3E |
| `calendar-sunday-date-color-fg-hover` | `--calendar-sunday-date-color-fg-hover` | 선택되지 않은 일요일 날짜 숫자의 hover 상태 색(빨강)으로, 이번 달 일요일에만 쓴다. | #ED3B3E | color-fg-danger-strong → color-red-600 | confirmed | O | 5711:17035 selection=unselected, rangePosition=none, monthPosition=current, state=hover, dayType=sunday: #ED3B3E |
| `calendar-sunday-date-color-fg-pressed` | `--calendar-sunday-date-color-fg-pressed` | 선택되지 않은 일요일 날짜 숫자의 pressed 상태 색(빨강)으로, 이번 달 일요일에만 쓴다. | #ED3B3E | color-fg-danger-strong → color-red-600 | confirmed | O | 5711:17035 selection=unselected, rangePosition=none, monthPosition=current, state=pressed, dayType=sunday: #ED3B3E |
| `calendar-sunday-date-color-fg-disabled` | `--calendar-sunday-date-color-fg-disabled` | 선택되지 않은 일요일 날짜 숫자의 비활성 상태 색(빨강)으로, 이번 달 일요일에만 쓴다. | #F87275 | color-fg-danger-disabled → color-red-400 | confirmed | O | 5711:17035 selection=unselected, rangePosition=none, monthPosition=current, state=disabled, dayType=sunday: #F87275 |
| `calendar-saturday-weekday-color-fg-default` | `--calendar-saturday-weekday-color-fg-default` | 달력 토요일 요일 머리 글자 색(파랑)으로, 토요일 머리에만 쓴다. | #2E7AFF | color-fg-info-strong → color-blue-600 | confirmed | O | 5711:17595 dayType=saturday: #2E7AFF |
| `calendar-saturday-date-color-fg-default` | `--calendar-saturday-date-color-fg-default` | 선택되지 않은 토요일 날짜 숫자의 기본 상태 색(파랑)으로, 이번 달 토요일에만 쓴다. | #2E7AFF | color-fg-info-strong → color-blue-600 | confirmed | O | 5711:17035 selection=unselected, rangePosition=none, monthPosition=current, state=default, dayType=saturday: #2E7AFF |
| `calendar-saturday-date-color-fg-hover` | `--calendar-saturday-date-color-fg-hover` | 선택되지 않은 토요일 날짜 숫자의 hover 상태 색(파랑)으로, 이번 달 토요일에만 쓴다. | #2E7AFF | color-fg-info-strong → color-blue-600 | confirmed | O | 5711:17035 selection=unselected, rangePosition=none, monthPosition=current, state=hover, dayType=saturday: #2E7AFF |
| `calendar-saturday-date-color-fg-pressed` | `--calendar-saturday-date-color-fg-pressed` | 선택되지 않은 토요일 날짜 숫자의 pressed 상태 색(파랑)으로, 이번 달 토요일에만 쓴다. | #2E7AFF | color-fg-info-strong → color-blue-600 | confirmed | O | 5711:17035 selection=unselected, rangePosition=none, monthPosition=current, state=pressed, dayType=saturday: #2E7AFF |
| `calendar-saturday-date-color-fg-disabled` | `--calendar-saturday-date-color-fg-disabled` | 선택되지 않은 토요일 날짜 숫자의 비활성 상태 색(파랑)으로, 이번 달 토요일에만 쓴다. | #7FAEFF | color-fg-info-disabled → color-blue-400 | confirmed | O | 5711:17035 selection=unselected, rangePosition=none, monthPosition=current, state=disabled, dayType=saturday: #7FAEFF |
| `calendar-date-color-bg-default` | `--calendar-date-color-bg-default` | 선택되지 않은 날짜 칸의 기본 상태 바탕 색으로, 이번 달·다른 달 날짜에 쓰며, 선택된 날짜는 calendar-selected-date-color-bg-*를 쓴다. | #00000000 | color-bg-transparent → color-transparent | confirmed | O | 5711:17035 selection=unselected, rangePosition=none, monthPosition=current, state=default, 모든 dayType: #00000000 |
| `calendar-date-color-bg-hover` | `--calendar-date-color-bg-hover` | 선택되지 않은 날짜 칸의 hover 상태 바탕 색으로, 이번 달·다른 달 날짜에 쓰며, 선택된 날짜는 calendar-selected-date-color-bg-*를 쓴다. | #F8F9FB | color-bg-neutral-faint → color-gray-50 | confirmed | O | 5711:17035 selection=unselected, rangePosition=none, monthPosition=current, state=hover, 모든 dayType: #F8F9FB |
| `calendar-date-color-bg-pressed` | `--calendar-date-color-bg-pressed` | 선택되지 않은 날짜 칸의 pressed 상태 바탕 색으로, 이번 달·다른 달 날짜에 쓰며, 선택된 날짜는 calendar-selected-date-color-bg-*를 쓴다. | #F1F3F5 | color-bg-neutral-muted → color-gray-80 | confirmed | O | 5711:17035 selection=unselected, rangePosition=none, monthPosition=current, state=pressed, 모든 dayType: #F1F3F5 |
| `calendar-date-color-bg-disabled` | `--calendar-date-color-bg-disabled` | 선택되지 않은 날짜 칸의 비활성 상태 바탕 색으로, 이번 달·다른 달 날짜에 쓰며, 선택된 날짜는 calendar-selected-date-color-bg-*를 쓴다. | #00000000 | color-bg-transparent → color-transparent | confirmed | O | 5711:17035 selection=unselected, rangePosition=none, monthPosition=current, state=disabled, 모든 dayType: #00000000 |
| `calendar-date-color-fg-default` | `--calendar-date-color-fg-default` | 선택되지 않은 평일 날짜 숫자의 기본 상태 색으로, 이번 달 평일에 쓰며, 일·토요일과 다른 달 날짜는 각 변형 토큰을 쓴다. | #1C1F23 | color-fg-neutral-strongest → color-gray-900 | confirmed | O | 5711:17035 selection=unselected, rangePosition=none, monthPosition=current, state=default, dayType=weekday: #1C1F23 |
| `calendar-date-color-fg-hover` | `--calendar-date-color-fg-hover` | 선택되지 않은 평일 날짜 숫자의 hover 상태 색으로, 이번 달 평일에 쓰며, 일·토요일과 다른 달 날짜는 각 변형 토큰을 쓴다. | #1C1F23 | color-fg-neutral-strongest → color-gray-900 | confirmed | O | 5711:17035 selection=unselected, rangePosition=none, monthPosition=current, state=hover, dayType=weekday: #1C1F23 |
| `calendar-date-color-fg-pressed` | `--calendar-date-color-fg-pressed` | 선택되지 않은 평일 날짜 숫자의 pressed 상태 색으로, 이번 달 평일에 쓰며, 일·토요일과 다른 달 날짜는 각 변형 토큰을 쓴다. | #1C1F23 | color-fg-neutral-strongest → color-gray-900 | confirmed | O | 5711:17035 selection=unselected, rangePosition=none, monthPosition=current, state=pressed, dayType=weekday: #1C1F23 |
| `calendar-date-color-fg-disabled` | `--calendar-date-color-fg-disabled` | 선택되지 않은 평일 날짜 숫자의 비활성 상태 색으로, 이번 달 평일에 쓰며, 일·토요일과 다른 달 날짜는 각 변형 토큰을 쓴다. | #B3B9C0 | color-fg-neutral-disabled → color-gray-400 | confirmed | O | 5711:17035 selection=unselected, rangePosition=none, monthPosition=current, state=disabled, dayType=weekday: #B3B9C0 |
| `calendar-date-size-width` | `--calendar-date-size-width` | 달력 날짜 칸과 요일 머리 칸의 너비(36px)로, 달력 표 칸에만 쓴다. | 36px | size-36 | confirmed | O | 5711:17035 모든 변형: 36<br>5711:17595 모든 변형: 36 |
| `calendar-date-size-height` | `--calendar-date-size-height` | 달력 날짜 칸과 요일 머리 칸의 높이(36px)로, 달력 표 칸에만 쓴다. | 36px | size-36 | confirmed | O | 5711:17035 모든 변형: 36<br>5711:17595 모든 변형: 36 |
| `calendar-date-radius` | `--calendar-date-radius` | 날짜 칸의 hover·pressed 바탕과 선택 원의 모서리(원형)로, 달력 날짜에 쓰며, 범위 시작·끝 날짜 칸은 바깥쪽 두 모서리에만 쓰고, 범위 가운데 띠는 모서리가 없다. | 9999px | radius-full → radius-9999 | confirmed | O | 5711:17035 rangePosition=none, 모든 상태: 9999<br>5711:17035 rangePosition=start(왼쪽 두 모서리)·end(오른쪽 두 모서리), 각 24개 변형: 9999 |
| `calendar-selected-date-color-bg-default` | `--calendar-selected-date-color-bg-default` | 선택된 날짜(단일 선택, 범위의 시작·끝)의 기본 상태 원형 채움 색(브랜드)으로, [aria-selected=true] 날짜에 쓰며, 범위 가운데 날짜는 calendar-rangeMiddle-date-color-bg-default를 쓴다. | #3617CE | color-bg-brand-strongest-default → color-tBlue-600 | confirmed | O | 5711:17035 selection=selected, rangePosition=none·start·end, state=default: #3617CE |
| `calendar-selected-date-color-bg-hover` | `--calendar-selected-date-color-bg-hover` | 선택된 날짜(단일 선택, 범위의 시작·끝)의 hover 상태 원형 채움 색(브랜드)으로, [aria-selected=true] 날짜에 쓰며, 범위 가운데 날짜는 calendar-rangeMiddle-date-color-bg-default를 쓴다. | #2F15B2 | color-bg-brand-strongest-hover → color-tBlue-700 | confirmed | O | 5711:17035 selection=selected, rangePosition=none·start·end, state=hover: #2F15B2 |
| `calendar-selected-date-color-bg-pressed` | `--calendar-selected-date-color-bg-pressed` | 선택된 날짜(단일 선택, 범위의 시작·끝)의 pressed 상태 원형 채움 색(브랜드)으로, [aria-selected=true] 날짜에 쓰며, 범위 가운데 날짜는 calendar-rangeMiddle-date-color-bg-default를 쓴다. | #261091 | color-bg-brand-strongest-pressed → color-tBlue-800 | confirmed | O | 5711:17035 selection=selected, rangePosition=none·start·end, state=pressed: #261091 |
| `calendar-selected-date-color-bg-disabled` | `--calendar-selected-date-color-bg-disabled` | 선택된 날짜(단일 선택, 범위의 시작·끝)의 비활성 상태 원형 채움 색(브랜드)으로, [aria-selected=true] 날짜에 쓰며, 범위 가운데 날짜는 calendar-rangeMiddle-date-color-bg-default를 쓴다. | #B4B7FF | color-bg-brand-disabled → color-tBlue-200 | confirmed | O | 5711:17035 selection=selected, rangePosition=none·start·end, state=disabled: #B4B7FF |
| `calendar-selected-date-color-fg-default` | `--calendar-selected-date-color-fg-default` | 선택된 날짜 숫자 색(모든 상태 흰색)으로, 브랜드 원형 채움 위 숫자에만 쓴다. | #FFFFFF | color-fg-onStrongest → color-white | confirmed | O | 5711:17035 selection=selected, rangePosition=none·start·end, state=모두: #FFFFFF |
| `calendar-selected-today-dot-color-bg-default` | `--calendar-selected-today-dot-color-bg-default` | 선택된 오늘 날짜(단일 선택, 범위 시작·끝) 칸 위쪽 가운데(숫자 위) 표시 점의 색(흰색)으로, 브랜드 원형 채움 위의 오늘 점에만 쓰며, 선택되지 않은 오늘 날짜의 점은 calendar-today-dot-color-bg-default를 쓴다. | #FFFFFF | color-bg-onStrongest → color-white | confirmed | O | 5711:17035 rangePosition=none·start·end 선택 72개 변형의 today 점: #FFFFFF |
| `calendar-rangeMiddle-date-color-fg-default` | `--calendar-range-middle-date-color-fg-default` | 범위 선택 가운데 날짜 숫자의 기본 상태 색으로, 범위 가운데 날짜에만 쓰며 일·토요일도 같은 색이다. | #1C1F23 | color-fg-neutral-strongest → color-gray-900 | confirmed | O | 5711:17035 selection=selected, rangePosition=middle, state=default, 모든 dayType: #1C1F23 |
| `calendar-rangeMiddle-date-color-fg-hover` | `--calendar-range-middle-date-color-fg-hover` | 범위 선택 가운데 날짜 숫자의 hover 상태 색으로, 범위 가운데 날짜에만 쓰며 일·토요일도 같은 색이다. | #1C1F23 | color-fg-neutral-strongest → color-gray-900 | confirmed | O | 5711:17035 selection=selected, rangePosition=middle, state=hover, 모든 dayType: #1C1F23 |
| `calendar-rangeMiddle-date-color-fg-pressed` | `--calendar-range-middle-date-color-fg-pressed` | 범위 선택 가운데 날짜 숫자의 pressed 상태 색으로, 범위 가운데 날짜에만 쓰며 일·토요일도 같은 색이다. | #1C1F23 | color-fg-neutral-strongest → color-gray-900 | confirmed | O | 5711:17035 selection=selected, rangePosition=middle, state=pressed, 모든 dayType: #1C1F23 |
| `calendar-rangeMiddle-date-color-fg-disabled` | `--calendar-range-middle-date-color-fg-disabled` | 범위 선택 가운데 날짜 숫자의 비활성 상태 색으로, 범위 가운데 날짜에만 쓰며 일·토요일도 같은 색이다. | #B3B9C0 | color-fg-neutral-disabled → color-gray-400 | confirmed | O | 5711:17035 selection=selected, rangePosition=middle, state=disabled, 모든 dayType: #B3B9C0 |
| `calendar-rangeMiddle-date-color-bg-default` | `--calendar-range-middle-date-color-bg-default` | 범위 선택 띠의 바탕 색(옅은 브랜드)으로, 범위 가운데 날짜 칸 전체와 시작·끝 날짜의 안쪽 반쪽에 쓰며, 모든 상태에서 같다. | #F1F2FF | color-bg-brand-faint-default → color-tBlue-50 | confirmed | O | 5711:17035 selection=selected, rangePosition=middle·start·end, state=모두: #F1F2FF |
| `calendar-adjacent-date-color-fg-default` | `--calendar-adjacent-date-color-fg-default` | 다른 달 날짜(이번 달 앞뒤에 보이는 날짜) 숫자 색(gray 500, 모든 상태 같음)으로, 선택되지 않은 다른 달 날짜에만 쓰며, 비활성 날짜(gray 400)는 calendar-date-color-fg-disabled를 쓴다. | #8B949E | color-fg-neutral-faint → color-gray-500 | confirmed | O | 5711:17035 monthPosition=adjacent, selection=unselected, state=default·hover·pressed: #8B949E |
| `calendar-space-paddingX` | `--calendar-space-padding-x` | 달력 상자의 좌우 안쪽 여백(16px)으로, calendar에만 쓴다. | 16px | space-16 | confirmed | O | 5711:17631 모든 변형: 16 |
| `calendar-space-paddingY` | `--calendar-space-padding-y` | 달력 상자의 위아래 안쪽 여백(16px)으로, calendar에만 쓴다. | 16px | space-16 | confirmed | O | 5711:17631 모든 변형: 16 |
| `calendar-space-gap` | `--calendar-space-gap` | 달력 상자 안 묶음(빠른 선택 칩·머리·날짜 표·시간·버튼) 사이 간격(16px)으로, calendar에만 쓴다. | 16px | space-16 | confirmed | O | 5711:17631 모든 변형: 16 |
| `calendar-header-space-gap` | `--calendar-header-space-gap` | 달력 머리에서 이전·다음 달 버튼과 연월 제목 사이 간격(8px)으로, 달력 머리에만 쓴다. | 8px | space-8 | confirmed | O | 5711:17631 titleGroup: 8 |
| `calendar-group-space-gap` | `--calendar-group-space-gap` | 달력 안에서 같은 종류 요소를 나란히 둔 묶음(위 빠른 기간 선택 칩, 아래 버튼 묶음)의 요소 사이 간격(4px)으로, 달력 안 묶음에만 쓰며, 모달·다이얼로그의 버튼 묶음은 overlay-group-space-gap을 쓴다. | 4px | space-4 | confirmed | O | 5711:17631 filterGroup: 4<br>5711:17623 _Item/Calendar/ButtonGroup (모든 buttonCount): 4 |
| `calendar-time-space-gap` | `--calendar-time-space-gap` | 달력 시간 범위에서 시작 시간칸과 끝 시간칸 사이 간격(8px)으로, 달력의 시간 범위 입력에만 쓰며, 필드명과 입력 상자 사이 간격은 따로 둔다. | 8px | space-8 | confirmed | O | 5711:17608 _Item/Calendar/Time type=range(5711:17609), startTime–endTime: 8<br>5711:17631 selectionMode=range, _Item/Calendar/Time 인스턴스: 8 |
| `calendar-radius` | `--calendar-radius` | 달력 상자의 모서리(6px)로, calendar에만 쓴다. | 6px | radius-small → radius-6 | confirmed | O | 5711:17631 모든 변형: 6 |
| `calendar-borderWidth` | `--calendar-border-width` | 달력 상자 테두리 두께(1px)로, calendar에만 쓴다. | 1px | borderWidth-thin → borderWidth-1 | confirmed | O | 5711:17631 모든 변형: 1 |
| `calendar-focusRing-radius` | `--calendar-focus-ring-radius` | 달력 날짜 키보드 포커스 링의 모서리(원형)로, :focus-visible 링에만 쓰며, 날짜가 원형이라 링도 원형(radius-full)이다. | 9999px | radius-full → radius-9999 | confirmed | O | 5711:17035 _FocusRing 40×40: 9999 |
| `calendar-shadow` | `--calendar-shadow` | 달력 상자의 그림자(small)로, 날짜 선택 달력 상자에만 쓰며, 셀렉트 옵션 목록도 같은 단계(select-list-shadow)를 쓴다. | 0px 2px 12px 0px #0000003D | shadow-small | confirmed | O | 규칙 도출 |
| `calendar-dot-size` | `--calendar-dot-size` | 달력 오늘 날짜 표시 점의 크기(4px, 너비·높이)로, 달력 오늘 점에만 쓰며, 점 색은 calendar-today-dot-color-bg-default·calendar-selected-today-dot-color-bg-default를 쓴다. | 4px | size-dot-small → size-4 | confirmed | O | 5711:17035 120개 변형 today 점 4×4: 4 |
| `calendar-dot-radius` | `--calendar-dot-radius` | 달력 오늘 날짜 표시 점의 모서리(원형)로, 달력 오늘 점에만 쓴다. | 9999px | radius-full → radius-9999 | confirmed | O | 5711:17035 120개 변형 today 점(원), 원형(ellipse): 9999 |
| `calendar-today-dot-color-bg-default` | `--calendar-today-dot-color-bg-default` | 오늘 날짜 칸 위쪽 가운데(숫자 위) 표시 점의 채움 색(브랜드)으로, 선택되지 않은 오늘 날짜와 범위 가운데 오늘 날짜에 쓰며, 선택된 오늘 날짜(단일·범위 시작·끝)의 점은 calendar-selected-today-dot-color-bg-default(흰색)를 쓴다. | #3617CE | color-bg-brand-strongest-default → color-tBlue-600 | confirmed | O | 5711:17035 selection=unselected 48개, rangePosition=middle 24개 변형의 today 점(showToday로 표시): #3617CE |
| `calendar-value-space-gap` | `--calendar-value-space-gap` | 달력 시간 영역에서 시·분·초 선택 칸(Select small)과 구분 기호(:) 사이 가로 간격(4px)으로, 달력 시간 영역(_Item/Calendar/Time)의 timeGroup에만 쓰며 라벨과 선택 칸 사이는 calendar-label-space-gap을 쓴다. | 4px | space-4 | confirmed | O | 5711:17608 type=range·single, timeGroup 가로 간격(Select–구분 기호(:)): 4 |
| `calendar-separator-color-fg-default` | `--calendar-separator-color-fg-default` | 달력 시간 영역에서 시·분·초 선택 칸 사이 구분 기호(:) 색(gray 600)으로, 달력 시간 영역에만 쓰며, 날짜 필드 기간의 구분 기호(-)는 dateField-separator-color-fg-*를 쓴다. | #697582 | color-fg-neutral-muted-default → color-gray-600 | confirmed | O | 5711:17608 type=range·single, timeGroup separator(:): #697582 |

## 참조 사유

> Semantic을 거치지 않고 Primitive를 직접 참조하거나, 다른 컴포넌트와 값이 같아도 따로 둔 토큰의 이유다.

- `calendar-date-size-width`: size-36를 다른 컴포넌트도 쓰지만 역할이 달라 같이 바꿀 일이 없다
- `calendar-date-size-height`: size-36를 다른 컴포넌트도 쓰지만 역할이 달라 같이 바꿀 일이 없다
- `calendar-adjacent-date-color-fg-default`: 흰 바탕 위 흐린 보조 글자 color-fg-neutral-faint(gray 500)
- `calendar-focusRing-radius`: 원형 요소의 링은 원형. 사이즈가 없어 [컴포넌트]-focusRing-radius
- `calendar-shadow`: 떠 있는 작은 상자로 shadow-small을 쓴다(피그마 이펙트 스타일 shadow/small)

## 참고

- **source**: 피그마 ❖ Date Field / Date Picker 페이지 ❖ Calendar Components. DatePicker(5711:15939)는 DateField + Calendar 조합이라 필드–달력 사이 거리(datePicker-space-offset)만 따로 둔다
- **shadow**: 그림자: calendar-shadow(→ shadow-medium)
- **range**: 범위 시작·끝 날짜: 원형 채움은 calendar-selected-date-color-bg-*, 안쪽 반쪽 띠는 calendar-rangeMiddle-date-color-bg-default. 가운데 날짜의 hover·pressed는 기본과 같다
- **adjacent**: 다른 달 날짜의 hover·pressed 바탕은 calendar-date-color-bg-*와 같다. 다른 달 날짜 선택 시에는 selected 토큰을 쓴다
- **nested**: 이전·다음 달 버튼은 Button(type=icon, outlined small) = button-iconOnly 토큰, 빠른 선택 칩은 chip-filter small, 시간 입력은 textField small, 아래 버튼은 button-action 토큰을 쓴다. 칩 사이와 버튼 사이 간격은 calendar-group-space-gap
- **timeGap**: 시간 항목의 시작·끝 시간칸 사이 간격 4는 calendar-time-space-gap을 쓴다. 라벨·입력 사이 6은 부품 안 배치라 구현값으로 둔다
