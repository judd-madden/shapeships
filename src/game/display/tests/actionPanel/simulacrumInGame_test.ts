import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { deriveAncientSimulacrumTargetingState } from '../../../client/gameSession/ancient/ancientSolarTargeting';
import { ANCIENT_SHIPS_CANNOT_BE_COPIED } from '../../../data/ancientSimulacrumRules';
import { getShipDefinitionUI } from '../../../data/ShipDefinitionsUI';
import { AncientShipCataloguePanel } from '../../actionPanel/panels/catalogue/ancient/AncientShipCataloguePanel';
import { getSimulacrumGameCardModel } from '../../actionPanel/panels/catalogue/shared/ShipCardModel';
import { MobileSolarPowerModal } from '../../mobile/actionPanel/MobileSolarPowerModal';

const noop = () => {};

function targetsFor(shipDefId: string, owned: number, remainingBlue: number) {
  return deriveAncientSimulacrumTargetingState({
    opponentShipsVisible: [{ instanceId: 'enemy', shipDefId }],
    opponentFleet: [{
      shipDefId, stackKey: 'stack', memberInstanceIds: ['enemy'],
      condition: undefined, currentCharges: null, caption: null,
    }] as any,
    myShips: Array.from({ length: owned }, (_, index) => ({ instanceId: `own-${index}`, shipDefId })),
    localManualSolarCasts: [],
    remainingBlue,
  });
}

describe('Simulacrum during a game', () => {
  it('costs the line cost + 1 and needs room for both copies', () => {
    expect(targetsFor('DEF', 0, 3).hasEligibleTarget).toBe(true);
    expect(targetsFor('DEF', 0, 2)).toMatchObject({ hasEligibleTarget: false, hasLegalTargetBeforeAffordability: true });
    expect(targetsFor('VIG', 2, 20).hasEligibleTarget).toBe(true);
    expect(targetsFor('VIG', 3, 20).hasLegalTargetBeforeAffordability).toBe(false);
    for (const shipDefId of ['PLU', 'MER', 'NEP', 'QUA', 'SPI', 'SOL', 'CUB']) {
      expect(targetsFor(shipDefId, 0, 20).hasLegalTargetBeforeAffordability, shipDefId).toBe(false);
    }
  });

  it('keeps the Ancient sentence on the rules page and drops it from the game card', () => {
    const rules = getShipDefinitionUI('SSIM')!.extraRules;
    expect(rules).toContain(`${ANCIENT_SHIPS_CANNOT_BE_COPIED} `);
    const notes = getSimulacrumGameCardModel(false)!.italicNotes!;
    expect(notes).not.toContain('Ancient');
    expect(notes).not.toContain('  ');
    expect(notes.length).toBe(rules.length - ANCIENT_SHIPS_CANNOT_BE_COPIED.length - 1);
  });

  it('shows only the Ancient sentence, in red, in Ancient v Ancient', () => {
    const render = (isAncientMirror: boolean) => renderToStaticMarkup(createElement(MobileSolarPowerModal, {
      solarPowerId: 'SSIM', isAncientMirror, isDeclarationStageActive: false,
      actions: { onCastAncientSolarPower: noop, onOpenAncientSolarSelector: noop },
      onViewSiphon: noop, onClose: noop,
    }));
    expect(render(true)).toMatch(/pastel-red\)\]">Ancient ships cannot be copied\./);
    expect(render(true)).not.toMatch(/TWO copies|Rules Notes|MAKES SHIPS/);
    expect(render(false)).toContain('TWO copies');
    expect(render(false)).not.toContain(ANCIENT_SHIPS_CANNOT_BE_COPIED);
  });

  it('dims the icon in Ancient v Ancient, even when the catalogue is only for reference', () => {
    const slot = (simulacrumSpecies: 'ancient' | 'human') => renderToStaticMarkup(createElement(AncientShipCataloguePanel, {
      actions: {} as any,
      buildCatalogue: { context: 'reference_only', canAddShipById: {}, catalogueChallengeIndicator: null } as any,
      simulacrumSpecies, autocastEnabled: true, hoverDisabled: true,
    })).split('data-solar-power-id="SSIM"')[1].split('data-solar-power-id')[0];
    expect(slot('ancient')).toContain('opacity:0.4');
    expect(slot('human')).not.toContain('opacity:0.4');
  });
});
