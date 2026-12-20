// JSON 스키마 검사기 (의존성 없이 쓰는 작은 부분집합): $ref(#/$defs/…) · type · enum · const · required · properties ·
// additionalProperties(false) · items · minItems · minLength · pattern · minimum. 스키마 파일은 v2/components/schema/.
const typeOf = (v) => (v === null ? 'null' : Array.isArray(v) ? 'array' : typeof v);
const okType = (v, t) => (t === 'integer' ? Number.isInteger(v) : t === 'number' ? typeof v === 'number' : typeOf(v) === t);

/** 오류 문구 배열을 돌려준다 (경로: 오류). max개까지만 모은다 */
export function validate(schema, data, max = 5) {
  const errs = [];
  const at = (p) => p || '(맨 위)';
  const ref = (r) => r.replace(/^#\//, '').split('/').reduce((o, k) => o[k], schema);
  const walk = (s, v, p) => {
    if (errs.length >= max) return;
    if (s.$ref) return walk(ref(s.$ref), v, p);
    if ('const' in s && v !== s.const) return errs.push(`${at(p)}: ${JSON.stringify(s.const)}이어야 함`);
    if (s.enum && !s.enum.includes(v)) return errs.push(`${at(p)}: ${JSON.stringify(v)}는 ${s.enum.join(' · ')} 중 하나여야 함`);
    if (s.type) {
      const ts = [].concat(s.type);
      if (!ts.some((t) => okType(v, t))) return errs.push(`${at(p)}: ${ts.join(' 또는 ')}여야 함 (지금 ${typeOf(v)})`);
    }
    if (typeof v === 'string') {
      if (s.minLength && v.length < s.minLength) errs.push(`${at(p)}: 비어 있음`);
      if (s.pattern && !new RegExp(s.pattern).test(v)) errs.push(`${at(p)}: ${JSON.stringify(v)}가 형식 ${s.pattern}에 맞지 않음`);
    }
    if (typeof v === 'number' && 'minimum' in s && v < s.minimum) errs.push(`${at(p)}: ${s.minimum} 이상이어야 함`);
    if (Array.isArray(v)) {
      if (s.minItems && v.length < s.minItems) errs.push(`${at(p)}: 항목이 ${s.minItems}개 이상이어야 함`);
      if (s.items) v.forEach((x, i) => walk(s.items, x, `${p}[${i}]`));
    }
    if (typeOf(v) === 'object') {
      for (const k of s.required || []) if (!(k in v)) errs.push(`${at(p)}: ${k} 없음`);
      for (const [k, x] of Object.entries(v)) {
        if (s.properties?.[k]) walk(s.properties[k], x, p ? `${p}.${k}` : k);
        else if (s.additionalProperties === false) errs.push(`${at(p)}: 스키마에 없는 필드 ${k}`);
      }
    }
  };
  walk(schema, data, '');
  return errs.slice(0, max);
}
