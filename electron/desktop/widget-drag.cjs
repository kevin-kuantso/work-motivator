'use strict';

function createWidgetDragController(getWindow) {
  let state = null;
  const live = () => {
    const win = getWindow();
    return win && !win.isDestroyed() ? win : null;
  };
  const valid = (point) => Number.isFinite(point?.screenX) && Number.isFinite(point?.screenY);
  return {
    start(sender, point) {
      const win = live();
      if (state || !win || !sender || !valid(point)) return false;
      const bounds = win.getBounds();
      state = { sender, bounds, screenX: point.screenX, screenY: point.screenY, x: bounds.x, y: bounds.y };
      return true;
    },
    move(sender, point) {
      const win = live();
      if (!state || state.sender !== sender || !win || !valid(point)) return false;
      const x = Math.round(state.bounds.x + point.screenX - state.screenX);
      const y = Math.round(state.bounds.y + point.screenY - state.screenY);
      if (x !== state.x || y !== state.y) {
        state.x = x;
        state.y = y;
        win.setBounds({ ...state.bounds, x, y });
      }
      return true;
    },
    end(sender) {
      if (!state || sender !== state.sender) return null;
      const win = live();
      const bounds = win?.getBounds() ?? null;
      if (win && bounds && (bounds.width !== state.bounds.width || bounds.height !== state.bounds.height)) {
        win.setBounds({ ...bounds, width: state.bounds.width, height: state.bounds.height });
      }
      state = null;
      return win?.getBounds() ?? null;
    },
    clear() { state = null; },
    active() { return state !== null; },
  };
}

module.exports = { createWidgetDragController };
