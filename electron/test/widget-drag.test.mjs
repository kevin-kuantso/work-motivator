import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createWidgetDragController } from '../desktop/widget-drag.cjs';

test('drag changes position only, ignores other senders and saves its final geometry', () => {
  let bounds = { x: 100, y: 200, width: 352, height: 310 };
  let calls = 0;
  const window = { isDestroyed: () => false, getBounds: () => ({ ...bounds }), setBounds: (next) => { bounds = next; calls++; } };
  const drag = createWidgetDragController(() => window);
  const sender = {};
  assert.equal(drag.start(sender, { screenX: 400, screenY: 500 }), true);
  assert.equal(drag.move({}, { screenX: 450, screenY: 550 }), false);
  assert.equal(drag.move(sender, { screenX: 450, screenY: 550 }), true);
  assert.deepEqual(bounds, { x: 150, y: 250, width: 352, height: 310 });
  drag.move(sender, { screenX: 450, screenY: 550 });
  assert.equal(calls, 1);
  assert.equal(drag.end({}), null);
  assert.deepEqual(drag.end(sender), bounds);
  assert.equal(drag.active(), false);
});

test('invalid drag points and destroyed windows cannot move the widget', () => {
  const drag = createWidgetDragController(() => ({ isDestroyed: () => true }));
  assert.equal(drag.start({}, { screenX: 1, screenY: 2 }), false);
  assert.equal(drag.move({}, { screenX: NaN, screenY: 2 }), false);
});
