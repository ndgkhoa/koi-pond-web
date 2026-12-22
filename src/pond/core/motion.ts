export interface MotionPreference {
  readonly reduced: boolean;
  readonly scale: number;
}

const REDUCED_MOTION_SCALE = 0.45;

export const createMotionPreference = (reduced: boolean): MotionPreference => ({
  reduced,
  scale: reduced ? REDUCED_MOTION_SCALE : 1,
});
