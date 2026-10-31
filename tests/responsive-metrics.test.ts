import test from 'node:test';
import assert from 'node:assert/strict';
import { responsiveScale, scaleStyle } from '../src/services/responsive-metrics.ts';

test('phone and tablet scaling is bounded and stable at the design width', () => {
  assert.equal(responsiveScale(320), 0.85);
  assert.equal(responsiveScale(390), 1);
  assert.equal(responsiveScale(768), 1.25);
  assert.equal(responsiveScale(1366), 1.25);
});
test('responsive styles preserve measured paging widths, touch sizes and layout', () => {
  const style = { width: 343, minHeight: 44, height: '100%', aspectRatio: 1.3, flex: 1, opacity: 0.7, fontSize: 20, padding: 16, gap: 12 };
  const adapted = scaleStyle(style, 1.25);
  assert.equal(adapted.fontSize, 25);
  assert.equal(adapted.padding, 20);
  for (const key of ['width', 'minHeight', 'height', 'aspectRatio', 'flex', 'opacity'])
    assert.equal(adapted[key], style[key as keyof typeof style]);
  assert.equal(style.fontSize, 20);
});
