// interaction-core.js의 타입 (인터랙션 토큰 공용 계산)
export interface MotionToken {
  /** 원본 경로 (semantic.motion.duration.enterSmall) */
  id: string;
  /** CSS 변수 이름 (--motion-duration-enter-small) */
  name: string;
  /** 토큰 경로 (motion/duration/enterSmall) */
  figma: string;
  collection: 'Primitive' | 'Semantic' | 'Component';
  type: 'duration' | 'cubicBezier';
  raw: unknown;
  /** 끝까지 푼 값 (100ms · cubic-bezier(…)) */
  value: string;
  ref: string | null;
  description: string;
  /** proposed 연결해 쓰는 중 · planned 예정 */
  status: 'proposed' | 'planned';
  /** 예정이면 몇 차에 연결하는지 */
  stage?: number;
  ms: number | null;
  curve: [number, number, number, number] | null;
}
export interface MotionRoleRow {
  role: string;
  duration: MotionToken;
  easing: MotionToken | null;
  status: MotionToken['status'];
  stage?: number;
}
export function cssOf(path: string[]): string;
export function flatten(json: unknown): MotionToken[];
export function roles(list: MotionToken[]): MotionRoleRow[];
export function toCss(list: MotionToken[], version: string): string;
export function usesRole(source: string, role: string): boolean;
