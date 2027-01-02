import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Tab } from '../../../../components/ui/primitives/navigation/Tab';
import type { ActionPanelViewModel, GameSessionActions } from '../../../client/useGameSession';
import type { ShipDefId } from '../../../types/ShipTypes.engine';
import { FleetArea, getFleetRow } from '../../layout/boardStage/FleetArea';
import { AncientSimulacrumLedgerGraphic } from '../../layout/boardStage/ancient/AncientSimulacrumLedgerGraphic';
import { MobileBottomTabs } from '../../mobile/MobileBottomTabs';

const rowsOf = (shipIds: string, species: 'human' | 'centaur' | 'ancient') =>
  shipIds.split(' ').map((id) => getFleetRow(id as ShipDefId, species)).join('');

describe('copied ships on the Ancient board', () => {
  it('go below the Ancient ships, upper rows of their own species first', () => {
    expect(rowsOf('PLU MER NEP QUA SPI SOL CUB', 'ancient')).toBe('1111222');
    expect(rowsOf('ORB STA BAT SCI CAR', 'ancient')).toBe('33333');
    expect(rowsOf('DEF FIG COM INT FRI TAC GUA EAR DRE LEV', 'ancient')).toBe('4444444444');
    expect(rowsOf('ZEN BUG QUE XEN ANT EVO AST OXI', 'ancient')).toBe('33333333');
    expect(rowsOf('MAN HEL DSW AAR OXF ASF SAC CHR HVE', 'ancient')).toBe('444444444');
    expect(rowsOf('VIG POW RED KNO LEG FEA ANG TER FUR ENT', 'ancient')).toBe('3333333333');
    expect(rowsOf('WIS FAM EQU DES DOM', 'ancient')).toBe('44444');
  });

  it('leave the other species as they were', () => {
    expect(rowsOf('ORB CAR DEF TAC', 'human')).toBe('1234');
    expect(rowsOf('VIG FEA FAM EQU CAR DEF', 'centaur')).toBe('123444');
  });

  it('are drawn in both layouts, and both rows count as the copied band on a phone', () => {
    const ship = (shipDefId: string) => ({ shipDefId, count: 3, stackKey: shipDefId, renderKey: shipDefId });
    for (const liveRowsLayout of ['stacked', 'ancientFourRows'] as const) {
      const draw = (ids: string) => renderToStaticMarkup(createElement(FleetArea, {
        title: '', species: 'ancient', side: 'my', liveRowsLayout,
        ships: ids.split(' ').map(ship),
        turnPulse: { isActive: false, onAnimationEnd: () => {} } as any,
      })).match(/>3</g)?.length;
      expect(draw('NEP CUB ORB TAC'), liveRowsLayout).toBe(4);
      expect(draw('NEP TAC'), liveRowsLayout).toBe(2);
    }
  });

  it('show a cyan 2 beside a cast Simulacrum', () => {
    const markup = renderToStaticMarkup(createElement(AncientSimulacrumLedgerGraphic, {
      presentation: { copiedShipDefId: 'FIG' },
    }));
    expect(markup).toMatch(/text-\[50px\][^"]*shapeships-cyan[^"]*">2</);
  });
});

describe('a tab that needs attention', () => {
  const pulsing = (markup: string) => (markup.match(/ss-tabAttention/g) ?? []).length;

  it('pulses on desktop', () => {
    expect(pulsing(renderToStaticMarkup(createElement(Tab, { label: 'Human', attention: true })))).toBe(1);
    expect(pulsing(renderToStaticMarkup(createElement(Tab, { label: 'Human' })))).toBe(0);
  });

  it('pulses on a phone, until it is the open tab', () => {
    const draw = (activePanelId: string) => pulsing(renderToStaticMarkup(createElement(MobileBottomTabs, {
      vm: {
        activePanelId, menu: {}, tabs: [
          { tabId: 'tab.catalog.self', label: 'Ancient', visible: true, targetPanelId: 'ap.catalog.ships.ancient' },
          { tabId: 'tab.catalog.opponent', label: 'Human', visible: true, targetPanelId: 'ap.catalog.ships.human', needsAttention: true },
        ],
      } as unknown as ActionPanelViewModel,
      actions: {} as GameSessionActions,
    })));
    expect(draw('ap.catalog.ships.ancient')).toBe(1);
    expect(draw('ap.catalog.ships.human')).toBe(0);
  });
});
