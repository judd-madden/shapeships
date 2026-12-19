import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from 'vitest';
import { MobileShipPowersTakeover } from '../../mobile/takeovers/MobileShipPowersTakeover';

const text = (markup: string) => markup.replace(/<[^>]*>/g, '').trim();

test('different species use the Rules secondary nav with yours first and selected', () => {
  const markup = renderToStaticMarkup(createElement(MobileShipPowersTakeover, {
    species: { left: 'human', right: 'xenite' }, onClose: () => {},
  }));
  const buttons = markup.match(/<button\b[^>]*>[\s\S]*?<\/button>/g)!;
  expect(buttons.map(text)).toEqual(['Close', 'Human', 'Xenite']);
  expect(buttons[1]).toContain('bg-white');
  expect(buttons[2]).toContain('bg-[var(--shapeships-grey-90)]');
  expect(markup).toContain('content-center relative flex w-full flex-wrap items-center gap-[10px] pb-[8px] md:pb-[16px] lg:pb-[24px]');
  expect(buttons[1]).toContain('[&amp;_p]:text-[13.5px] sm:[&amp;_p]:text-[18px]');
  expect(markup).toContain('gap-[32px] sm:gap-[50px]');
  expect(markup).toContain('px-[16px] pt-[8px] pb-[20px]');
  expect(markup.indexOf('data-name="Rules Header"')).toBeLessThan(markup.indexOf('Basic Ships'));
  expect(markup.indexOf('Basic Ships')).toBeLessThan(markup.indexOf('Upgraded Ships'));
  expect(markup).not.toContain('Next:');
  expect(markup).not.toContain('Metal. Explosions. Expansion.');
  expect(markup).not.toContain('zoom:');
});

test('matching Ancient species omit tabs and retain Rules page Energy order', () => {
  const markup = renderToStaticMarkup(createElement(MobileShipPowersTakeover, {
    species: { left: 'ancient', right: 'ancient' }, onClose: () => {},
  }));
  expect(markup.match(/<button\b/g)).toHaveLength(1);
  expect(markup.indexOf('data-name="Rules Header"')).toBeLessThan(markup.indexOf('is a resource unique'));
  expect(markup.indexOf('is a resource unique')).toBeLessThan(markup.indexOf('Basic Ships'));
  expect(markup.indexOf('Basic Ships')).toBeLessThan(markup.indexOf('>Solar Powers</p>'));
  expect(markup).toContain('Each requires the Energy shown to be cast.');
  expect(markup).toContain('Energy spent');
  expect(markup).not.toContain('Energy. Solar Powers.');
  expect(markup).not.toContain('Next:');
});
