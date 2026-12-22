export const actions = ["left", "right", "up", "down", "pinch"] as const;
export type Bindings = Record<(typeof actions)[number], string>;
export const allowedKeys = [
  "left",
  "right",
  "up",
  "down",
  "space",
  ..."abcdefghijklmnopqrstuvwxyz0123456789",
];
export const runner: Bindings = {
  left: "left",
  right: "right",
  up: "up",
  down: "down",
  pinch: "space",
};
export const wasd: Bindings = {
  left: "a",
  right: "d",
  up: "w",
  down: "s",
  pinch: "space",
};
