// RemoveChipGroup: RemoveChip을 가로로 나란히 놓아 고른 값 여러 개를 보여 주고, 칩마다 × 버튼으로 지운다. items로 넘기거나 children으로 RemoveChip을 넣는다.
// Figma: BSS DS Library ❖ Chip › RemoveChipGroup (18884:2924) · 속성 없음(변형 1개). chipItems 프레임(가로)에 RemoveChip Item1~20(기본 3개 보임),
//        칩 사이 간격 chip/select/group/space/gap(8). 칸이 좁으면 다음 줄로 넘긴다(Figma는 한 줄 · 줄 바꿈 정의 없음, 줄 사이도 같은 간격)
// 지우기: 칩은 스스로 사라지지 않는다. onRemove(항목, 순서)를 받은 화면이 값을 지우고 items에서 뺀다.
//        키보드로 지워 포커스가 사라지면 같은 자리(없으면 마지막) 칩의 × 버튼으로 포커스를 옮긴다
// 읽기: 고른 값의 목록(list)이고 칩마다 listitem이다
import { Children, cloneElement, isValidElement, useEffect, useRef } from 'react';
import type { HTMLAttributes, ReactElement, ReactNode } from 'react';
import { RemoveChip } from './RemoveChip';
import type { RemoveChipProps } from './RemoveChip';
import { tok, ds, useMergedRef } from '../shared';

/** 그룹에 넣는 칩 하나 (글만 넘겨도 된다) */
export interface RemoveChipGroupItem {
  label: string;
  /** React key (없으면 순서) */
  id?: string;
  disabled?: boolean;
  /** × 버튼의 보조기기용 이름 (비우면 '<label> 지우기') */
  removeLabel?: string;
}

export interface RemoveChipGroupProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  /** 넣을 칩 (Figma chipItems의 Item1~20 자리). children도 없으면 Figma 기본처럼 'Label' 3개 */
  items?: (string | RemoveChipGroupItem)[];
  /** 칩의 × 버튼(마우스로는 칩 어디든)을 눌렀을 때. 받은 항목(넘긴 그대로)과 순서로 값을 지우고 items에서 뺀다 */
  onRemove?: (item: string | RemoveChipGroupItem, index: number) => void;
  /** 모든 칩을 끈다 (지울 수 없음) */
  disabled?: boolean;
  /** items 대신 직접 넣는 RemoveChip들 (각각 listitem으로 감싼다, 지우기는 칩마다 직접 다룬다) */
  children?: ReactNode;
}

const SAMPLE = ['Label', 'Label', 'Label'];

export const RemoveChipGroup = ds<HTMLDivElement, RemoveChipGroupProps>(function RemoveChipGroup({ items, onRemove, disabled, children, style, ...rest }: RemoveChipGroupProps, ref) {
  const list = children ? null : items ?? SAMPLE;
  const box = useRef<HTMLDivElement>(null);
  const merged = useMergedRef(ref, box);
  // 지운 칩의 순서 i와 그때의 칩 수 n: 칩 수가 바뀐 뒤(화면이 칩을 뺌) 포커스가 사라졌으면(지운 칩의 × 버튼이 빠짐) 같은 자리 칩으로 옮긴다.
  // 칩 수가 바뀌면 한 번만 보고 지운다 (순서 key라 같은 × 버튼이 다음 칩 것으로 남아 포커스가 그대로인 경우에도 — 남겨 두면 나중에 포커스를 빼앗는다)
  const lost = useRef<{ i: number; n: number } | null>(null);
  const count = list ? list.length : Children.count(children);
  useEffect(() => {
    const l = lost.current;
    const el = box.current;
    if (!l || !el) return;
    const a = el.ownerDocument.activeElement;
    const gone = !a || a === el.ownerDocument.body || !a.isConnected;
    if (count === l.n) {
      // 아직 칩을 빼지 않음: 포커스가 그룹 안에 있으면 기다리고, 그룹 밖(또는 빈 곳)으로 갔으면 그만둔다
      if (gone || !el.contains(a)) lost.current = null;
      return;
    }
    lost.current = null;
    if (!gone) return;
    const buttons = el.querySelectorAll<HTMLButtonElement>('button:not(:disabled)');
    buttons[Math.min(l.i, buttons.length - 1)]?.focus();
  });
  const remove = (x: string | RemoveChipGroupItem, i: number) => {
    // 그룹 안에 포커스가 있을 때만 (마우스로 칩 바탕을 누른 경우 등은 포커스를 옮기지 않음)
    const el = box.current;
    lost.current = el && el.contains(el.ownerDocument.activeElement) ? { i, n: count } : null;
    onRemove?.(x, i);
  };
  return (
    <div
      role="list"
      {...rest}
      ref={merged}
      data-part="chipItems"
      style={{ display: 'inline-flex', flexWrap: 'wrap', alignItems: 'center', gap: tok('chip-select-group-space-gap'), maxWidth: '100%', ...style }}
    >
      {list
        ? list.map((x, i) => {
            const o = typeof x === 'string' ? { label: x } : x;
            return <RemoveChip key={o.id ?? i} role="listitem" className="ds-remove-chip-group__removeChip" label={o.label} removeLabel={o.removeLabel} disabled={disabled || o.disabled} onRemove={() => remove(x, i)} />;
          })
        : // 그룹 disabled는 넣은 RemoveChip에도 건다. 감싸는 칸 key는 칩의 key(없으면 순서)
          Children.toArray(children).map((child, i) => (
            <span key={(isValidElement(child) && child.key) || i} role="listitem" data-part="item" style={{ display: 'flex', flexShrink: 0, maxWidth: '100%' }}>
              {disabled && isValidElement(child) && child.type === RemoveChip ? cloneElement(child as ReactElement<RemoveChipProps>, { disabled: true }) : child}
            </span>
          ))}
    </div>
  );
});

RemoveChipGroup.meta = { texts: {} };
