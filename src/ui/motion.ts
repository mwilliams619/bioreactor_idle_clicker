const query = window.matchMedia('(prefers-reduced-motion: reduce)');

/** Read on every use, so changing the system setting works without a reload. */
export const reducedMotion = () => query.matches;
