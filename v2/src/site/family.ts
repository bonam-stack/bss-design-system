// 한 페이지에서 함께 보는 컴포넌트: 부모 key → 하위 key들.
// 하위(예: RadioGroup = Radio를 묶어 놓는 배치)는 왼쪽 메뉴에 따로 두지 않고, 부모 페이지 미리보기 위 선택으로 본다.
// 하위 주소(#c-radio-group)는 그대로 열리고 왼쪽 메뉴는 부모(Radio)에 불이 들어온다.
export const FAMILY: Record<string, string[]> = {
  radio: ['radio-group'],
};

/** 하위 컴포넌트면 부모 key, 아니면 null */
export const familyParent = (key?: string | null) => (key ? Object.keys(FAMILY).find((p) => FAMILY[p].includes(key)) ?? null : null);

/** 함께 보는 묶음 [부모, ...하위] (없으면 빈 배열) */
export const familyOf = (key?: string | null) => {
  const p = familyParent(key) ?? (key && FAMILY[key] ? key : null);
  return p ? [p, ...FAMILY[p]] : [];
};
