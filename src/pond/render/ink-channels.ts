import { clamp } from '~/pond/core/math';

const channel = (value: number): number => Math.round(clamp(value, 0, 1) * 255);

const rgb = (r: number, g: number, b: number): string => `rgb(${r},${g},${b})`;

export const sumiInk = (value: number): string => rgb(channel(value), 0, 0);
export const beniInk = (value: number): string => rgb(0, channel(value), 0);
export const mossInk = (value: number): string => rgb(0, 0, channel(value));
export const creamInk = (value: number): string => rgb(channel(value), channel(value), 0);
export const goldInk = (value: number): string => rgb(0, channel(value), channel(value));
export const glintInk = (value: number): string => rgb(channel(value), 0, channel(value));
export const blossomInk = (value: number): string =>
  rgb(channel(value), channel(value), channel(value));
export const eraseInk = (alpha: number): string => `rgba(0,0,0,${alpha})`;
