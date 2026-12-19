import { expect, test } from 'vitest';
import { isPageScrollbarPress, shouldCloseOverlayOnClick } from '../../../../components/ui/overlay/overlayClickToClose';

test.each([
  [1263, false], [1264, true], [1279, true],
])('page press at x=%s recognizes the scrollbar: %s', (clientX, startedOnScrollbar) => {
  expect(isPageScrollbarPress(clientX, 1264)).toBe(startedOnScrollbar);
  const press = { clientX, clientY: 200, startedOnScrollbar: isPageScrollbarPress(clientX, 1264) };
  expect(shouldCloseOverlayOnClick(press, press)).toBe(!startedOnScrollbar);
});

test('an ignored scrollbar press does not make a following content click ineligible', () => {
  expect(shouldCloseOverlayOnClick({ clientX: 1279, clientY: 200, startedOnScrollbar: true }, { clientX: 1279, clientY: 200 })).toBe(false);
  expect(shouldCloseOverlayOnClick({ clientX: 100, clientY: 200, startedOnScrollbar: false }, { clientX: 100, clientY: 200 })).toBe(true);
});
