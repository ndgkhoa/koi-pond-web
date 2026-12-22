export const TAU = Math.PI * 2;

export interface Point {
  x: number;
  y: number;
}

export const clamp = (value: number, min: number, max: number): number =>
  Math.max(min, Math.min(max, value));

export const wrapAngle = (angle: number): number => Math.atan2(Math.sin(angle), Math.cos(angle));

export const distance = (ax: number, ay: number, bx: number, by: number): number =>
  Math.hypot(ax - bx, ay - by);

export const cellHash = (x: number, y: number): number => {
  const value = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
  return value - Math.floor(value);
};
