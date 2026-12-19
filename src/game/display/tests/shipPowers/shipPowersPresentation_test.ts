import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from 'vitest';
import { AncientEnergyNote, UpgradedOrSolarSection } from '../../../../components/panels/SpeciesRulesPanel';
import { ShipPowersBodyContent, ShipPowersHeadingStrip, ShipPowersOverlay } from '../../shipPowers/ShipPowersOverlay';
import { computeShipPowersLayout, type ShipPowersSpecies } from '../../shipPowers/shipPowersLayout';

function render(species: ShipPowersSpecies) {
  const layout = computeShipPowersLayout(1229)!;
  const headings = renderToStaticMarkup(createElement(ShipPowersHeadingStrip, { species, layout }));
  const body = renderToStaticMarkup(createElement(ShipPowersBodyContent, { species, layout }));
  const rightStart = body.indexOf('data-ship-powers-column="right"');
  return { headings, body, left: body.slice(0, rightStart), right: body.slice(rightStart) };
}

test('Human versus Xenite shares heading/body geometry and preserves each Rules section', () => {
  const { headings, body, left, right } = render({ left: 'human', right: 'xenite' });
  expect(headings.match(/data-name="Rules Header"/g)).toHaveLength(2);
  expect(headings.indexOf('>Human</p>')).toBeLessThan(headings.indexOf('>Xenite</p>'));
  for (const column of [left, right]) {
    expect(column.indexOf('Basic Ships')).toBeGreaterThan(0);
    expect(column.indexOf('Basic Ships')).toBeLessThan(column.indexOf('Upgraded Ships'));
  }
  expect(right).toContain('Oxite');
  expect(right).toContain('Asterite');
  expect(right).toContain('Xenites within upgraded ships cannot be Evolved');
  for (const markup of [headings, body]) {
    expect(markup).not.toContain('Next:');
    expect(markup).not.toContain('Metal. Explosions. Expansion.');
    expect(markup).not.toContain('Swarm. Queen. Hive.');
  }
  expect(headings.match(/style="([^"]+)"/)![1]).toBe(body.match(/style="([^"]+)"/)![1]);
});

test('matching Human species have one heading, Basic left and Upgraded right', () => {
  const { headings, left, right } = render({ left: 'human', right: 'human' });
  expect(headings.match(/data-name="Rules Header"/g)).toHaveLength(1);
  expect(left).toContain('Basic Ships');
  expect(left).not.toContain('Upgraded Ships');
  expect(right).toContain('Upgraded Ships');
  expect(right).not.toContain('Basic Ships');
});

test.each(['centaur', 'ancient'] as const)('Ancient versus %s places Energy immediately before Solar', (opponent) => {
  const { body, left, right } = render({ left: 'ancient', right: opponent });
  const noteAndSolar = renderToStaticMarkup(createElement(AncientEnergyNote)) +
    renderToStaticMarkup(createElement(UpgradedOrSolarSection, { species: 'Ancient' }));
  expect(body.match(/is a resource unique to the Ancient species/g)).toHaveLength(1);
  expect(opponent === 'ancient' ? right : left).toContain(noteAndSolar);
  expect(body).toContain('Each requires the Energy shown to be cast.');
  expect(body).toContain('Energy spent');
  expect(body).toContain('of each colour');
  expect(body).not.toContain('Energy. Solar Powers.');
});

test('the live overlay starts mounted and hidden without measured layout', () => {
  const markup = renderToStaticMarkup(createElement(ShipPowersOverlay, {
    species: { left: 'human', right: 'xenite' }, rowRef: { current: null }, onClose: () => {},
  }));
  expect(markup).toContain('role="dialog" aria-modal="true" aria-label="All Ship Powers"');
  expect(markup).toContain('visibility:hidden');
  expect(markup).toContain('scrollbar-gutter:stable');
  expect(markup).not.toContain('data-name="Rules Header"');
  expect(markup).toContain('aria-label="Close All Ship Powers"');
  expect(markup).toContain('!size-[50px]');
});
