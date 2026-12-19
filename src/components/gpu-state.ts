// Shared between the scroll timeline / pointer handlers (write) and the 3D scene (reads every frame).
export const gpu = {
  // Scroll-driven pose
  x: 0, y: 1.05, z: 0,
  rx: 0.3, ry: -0.5, rz: 0.04,
  s: 1,
  spin: 1, // fan speed multiplier
  glow: 0.35, // top light bar intensity
  on: 1, // 0 = off screen, skip rendering
  // Pointer interaction (hero only)
  hover: 0, // 0..1, eased by the scene
  dragging: false,
  ready: false, // first frame rendered
  dragY: 0, // extra yaw from dragging (radians)
  dragX: 0, // extra pitch from dragging
  velY: 0,
  velX: 0,
};
