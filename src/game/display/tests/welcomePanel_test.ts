import { createElement, Fragment } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { getShipTooltip, type MenuShipId } from '../../../components/panels/MenuShip';
import { PLAY_TUTORIAL_ENABLED, WelcomePanel } from '../../../components/panels/WelcomePanel';
import { getShipById } from '../../data/ShipDefinitions.core';

const render = (props = {}) => renderToStaticMarkup(createElement(WelcomePanel, props));
const tooltipText = (shipId: MenuShipId) =>
  renderToStaticMarkup(createElement(Fragment, null, getShipTooltip(shipId)))
    .replace(/<br\/>/g, '\n')
    .replace(/<[^>]+>/g, '');

describe('Welcome page', () => {
  it('shows the four steps in order, with nothing under the heading', () => {
    const labels = [...render().matchAll(/<p[^>]*>([^<]+)<\/p>/g)].map((match) => match[1]);
    expect(labels).toEqual([
      'Choose your species', 'The dice makes lines', 'Lines make ships', 'Ships make bigger ships',
    ]);
  });

  it('ships with the tutorial button off, and renders it only when asked', () => {
    expect(PLAY_TUTORIAL_ENABLED).toBe(false);
    expect(render()).not.toContain('PLAY TUTORIAL');
    expect(render()).not.toContain('<button');
    expect(render({ showPlayTutorial: true })).toContain('PLAY TUTORIAL');
  });

  it('builds ship tooltips from the ship definitions', () => {
    expect(tooltipText('FIG')).toBe('3 lines = Fighter\nDeal 1 damage.');
    expect(tooltipText('DEF')).toBe('2 lines = Defender\nHeal 1.');
    expect(tooltipText('TAC')).toBe(
      'Tactical Cruiser\n1 Fighter, 2 Defenders and 3 joining lines\nDeal 1 damage for each TYPE of ship you have.',
    );
    expect(tooltipText('ORB')).toBe('6 lines = Orbital\nGenerate an additional line each future turn.');
    expect(tooltipText('BAT')).toBe(
      'Battlecruiser\n1 Defender, 2 Fighters, 1 Orbital and 6 joining lines\n' +
      'Generate TWO additional lines each future turn.\nDeal 2 damage.\nHeal 3.',
    );
  });

  it.each([
    { shipId: 'TAC', joiningLines: 3, components: ['DEF', 'DEF', 'FIG'] },
    { shipId: 'BAT', joiningLines: 6, components: ['DEF', 'FIG', 'FIG', 'ORB'] },
  ] as const)('keeps the written $shipId recipe in step with its definition', ({ shipId, joiningLines, components }) => {
    const ship = getShipById(shipId)!;
    expect(ship.joiningLineCost).toBe(joiningLines);
    expect([...ship.componentShips].sort()).toEqual(components);
  });
});
