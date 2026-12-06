export const MIN_PPS = 10;
export const MAX_PPS = 400;

export interface View {
  pps: number;
  scrollLeft: number;
}

/**
 * Zooms by `factor`, keeping the time under `pointerX` (pixels from the left edge of the
 * visible lane area) at the same screen position.
 */
export function zoomAt(view: View, pointerX: number, factor: number): View {
  const pps = Math.min(MAX_PPS, Math.max(MIN_PPS, view.pps * factor));
  if (pps === view.pps) return view;
  const time = (view.scrollLeft + pointerX) / view.pps;
  return { pps, scrollLeft: Math.max(0, time * pps - pointerX) };
}
