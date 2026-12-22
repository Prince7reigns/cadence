export const SPRING_SNAPPY = {
  type: 'spring',
  stiffness: 420,
  damping: 34,
  mass: 0.8,
};

export const EASE_OUT = [0.22, 1, 0.36, 1];

export const TAP_BUTTON = { scale: 0.97 };
export const TAP_TILE = { scale: 0.88 };
export const HOVER_TILE = { scale: 1.08 };

export const ROUTE_TRANSITION = {
  initial: { opacity: 0, y: 6 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -4 },
  transition: { duration: 0.18, ease: EASE_OUT },
};

export const MODAL_BACKDROP = {
  initial: { opacity: 0 },
  animate: { opacity: 1 },
  exit: { opacity: 0 },
  transition: { duration: 0.16, ease: EASE_OUT },
};

export const MODAL_PANEL = {
  initial: { opacity: 0, scale: 0.96, y: 8 },
  animate: { opacity: 1, scale: 1, y: 0 },
  exit: { opacity: 0, scale: 0.97, y: 6 },
  transition: SPRING_SNAPPY,
};
