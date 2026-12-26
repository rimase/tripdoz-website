// Keyframe helpers shared by the whole showcase.
const clamp01 = (x) => Math.min(1, Math.max(0, x));
export const ease = {
  linear: (x) => x,
  inOut: (x) => (x < 0.5 ? 8 * x ** 4 : 1 - (-2 * x + 2) ** 4 / 2),
  soft: (x) => (x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2),
  out: (x) => 1 - (1 - x) ** 4,
  // Settles with a small overshoot, like a physical object.
  spring: (x) => (x >= 1 ? 1 : 1 - Math.exp(-6.5 * x) * Math.cos(5.2 * x) * (1 - x * 0.15)),
};
/** 0 to 1 between a and b. */
export const ramp = (t, a, b, e = ease.soft) => e(clamp01((t - a) / (b - a)));
export const mix = (a, b, p) => a + (b - a) * p;
/** Reads a list of keyframes: [time, [values], ease]. The ease shapes the move that arrives at the key. */
export const track = (t, keys) => {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    if (t <= keys[i][0]) {
      const p = ramp(t, keys[i - 1][0], keys[i][0], keys[i][2] ?? ease.soft);
      return keys[i][1].map((v, k) => mix(keys[i - 1][1][k], v, p));
    }
  }
  return keys[keys.length - 1][1];
};
