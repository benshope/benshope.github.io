// How many pixels to draw. A screen gets every pixel it has, up to a sensible total; only a machine that really cannot keep up gets fewer, and it gets them back.
const MOST = 15e6, STEPS = [1, .75, .5];
/** Canvas pixels for each page pixel. */
export const density = (W, H, screen, step = 0) => Math.min(screen || 1, 3, Math.sqrt(MOST / (W * H))) * STEPS[step];
/** Watches the frames. Browsers hold pages to 30 a second to save power, so only gaps longer than that, or drawing that is itself slow, count as struggling. */
export function pace() {
  let step = 0, bad = 0, good = 0, wait = 8;
  return { get step() { return step; },
    /** Takes the seconds since the last frame and the milliseconds spent drawing it. True when the step has changed. */
    frame(gap, drawing) {
      if (gap > .2) return false;    // the browser is resting the page, not struggling with it
      if (gap > .045 || drawing > 14) { bad++; good = 0; } else { bad = Math.max(0, bad - .5); good += gap; }
      if (bad > 45 && step < STEPS.length - 1) { step++; bad = good = 0; wait = Math.min(240, wait * 2); return true; }
      if (step && good > wait) { step--; bad = good = 0; return true; }    // each failed try makes the next one wait longer
      return false;
    } };
}
