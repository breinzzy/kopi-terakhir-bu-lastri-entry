// Keyboard and pointer input for a point-and-click game: pointer position (for hover
// and tooltips) and one-shot clicks, queued so a click between two frames is never
// lost and never counted twice. Keys: 1-4 select inventory, M mute, R restart.
export const ACTION_RESTART = 1;
export const ACTION_MUTE = 2;

export function createInput(canvas, toLogical) {
  let actions = 0;
  let pos = { x: -1, y: -1 };
  const clicks = [];

  function logicalFromEvent(event) {
    return toLogical(event.clientX, event.clientY);
  }

  canvas.addEventListener('pointermove', (event) => {
    pos = logicalFromEvent(event);
  });
  canvas.addEventListener('pointerdown', (event) => {
    clicks.push(logicalFromEvent(event));
  });
  canvas.addEventListener('pointerleave', () => {
    pos = { x: -1, y: -1 };
  });

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    if (event.code === 'KeyR') actions |= ACTION_RESTART;
    else if (event.code === 'KeyM') actions |= ACTION_MUTE;
    else if (event.code === 'Digit1') clicks.push({ key: '1' });
    else if (event.code === 'Digit2') clicks.push({ key: '2' });
    else if (event.code === 'Digit3') clicks.push({ key: '3' });
    else if (event.code === 'Digit4') clicks.push({ key: '4' });
    else if (event.code === 'Escape') clicks.push({ key: 'Escape' });
    else return;
    event.preventDefault();
  });
  window.addEventListener('blur', () => {
    pos = { x: -1, y: -1 };
  });

  return {
    pointer() {
      return pos;
    },
    takeClicks() {
      const taken = clicks.splice(0, clicks.length);
      return taken;
    },
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
