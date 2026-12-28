import { createElement, type ComponentProps } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from 'vitest';
import type { ActionPanelViewModel, GameSessionActions } from '../../../client/gameSession/types';
import { deriveWinStreakGameViewModel } from '../../../client/winStreak/authoritative';
import { createEmptyWinStreakProfile } from '../../../client/winStreak/profile';
import { ActionPanelFrame } from '../../actionPanel/ActionPanelFrame';
import { MenuActionPanel } from '../../actionPanel/panels/MenuActionPanel';
import { EndOfGameActionPanel } from '../../actionPanel/panels/EndOfGameActionPanel';
import { MobileMenuTakeover } from '../../mobile/takeovers/MobileMenuTakeover';
import { MobileEndOfGameMenuTakeover } from '../../mobile/takeovers/MobileEndOfGameMenuTakeover';

const noop = () => {};
const buttons = (markup: string) => markup.match(/<button\b[^>]*>[\s\S]*?<\/button>/g) ?? [];
const label = (markup: string) => markup.replace(/<[^>]*>/g, '').trim();
const powersButton = (markup: string) => buttons(markup).find((button) => label(button) === 'All Ship Powers')!;
const preferences = { fastModeEnabled: false, onFastModeEnabledChange: noop };
const actions = { onOfferDraw: noop, onResignGame: noop } as unknown as GameSessionActions;
const winStreak = deriveWinStreakGameViewModel({
  profile: createEmptyWinStreakProfile(), game: null, resetBusy: false, resetError: null, resetRetryAvailable: false,
});
const menu: ActionPanelViewModel['menu'] = {
  title: 'Game', subtitle: 'In Progress', turnNumber: 1, phaseKey: 'build.drawing',
  isSpectator: false, hasActionsForMe: false, canOfferDraw: true, canResign: true,
  shipPowersSpecies: { left: 'human', right: 'xenite' },
};
const desktopProps: ComponentProps<typeof MenuActionPanel> = {
  ...preferences, ...menu, canAbortGame: false, canOpenShipPowers: true, showShipPowers: true,
  onOpenShipPowers: noop, showChallengeAction: true, onOpenChallenge: noop,
  onOfferDraw: noop, onResignGame: noop, onAbortGame: noop, onReturnToMainMenu: noop,
};
const mobileProps: ComponentProps<typeof MobileMenuTakeover> = {
  ...preferences, vm: menu, actions, winStreak,
  turnPhasesVm: { turnNumber: 1, currentMilestone: null, context: 'turn', milestones: [] },
  turnPhasePresentation: {
    presentedMilestone: null, presentedTurnNumber: 1, slabPositionIndex: null,
    wrapStage: 'idle', headingContext: 'turn', movementDurationMs: 0, movementEasing: 'linear', reducedMotion: true,
  },
  showChallengeAction: true, onOpenChallenge: noop, onOpenShipPowers: noop,
  onClose: noop, onReturnToMainMenu: noop, onToggleFastMode: noop,
};

function menuVm(overrides: Partial<ActionPanelViewModel['menu']> = {}): ActionPanelViewModel {
  return {
    activePanelId: 'ap.menu.root', tabs: [], menu: { ...menu, ...overrides },
    ancientAutocastEnabled: false, availableActions: [], selectedChoiceIdBySourceInstanceId: {},
    buildCatalogue: {
      context: 'reference_only', unavailableExplanation: null, canAddShipById: {},
      displayCostByShipId: {}, eligibilityByShipId: {}, catalogueChallengeIndicator: null,
    },
  };
}

test.each(['setup.species_selection', 'setup.loading'])('all %s menus omit powers and retain their previous action order', (phaseKey) => {
  for (const isSpectator of [false, true]) {
    for (const shipPowersSpecies of [menu.shipPowersSpecies, null]) {
      const vm = menuVm({ phaseKey, isSpectator, shipPowersSpecies });
      const desktop = renderToStaticMarkup(createElement(ActionPanelFrame, {
        ...preferences, vm, actions, onReturnToMainMenu: noop, onOpenShipPowers: noop,
        showChallengeAction: true, onOpenChallenge: noop,
      }));
      const mobile = renderToStaticMarkup(createElement(MobileMenuTakeover, { ...mobileProps, vm: vm.menu }));
      expect(desktop).not.toContain('All Ship Powers');
      expect(mobile).not.toContain('All Ship Powers');
      const desktopOrder = isSpectator ? ['Back to Main Menu'] : ['Mission', 'Offer Draw', 'Resign Game'];
      const mobileOrder = isSpectator ? ['Close', 'Back to Main Menu'] : ['Close', 'Offer Draw', 'Resign Game', 'Mission'];
      expect(buttons(desktop).map(label).slice(0, desktopOrder.length)).toEqual(desktopOrder);
      expect(buttons(mobile).map(label).slice(0, mobileOrder.length)).toEqual(mobileOrder);
    }
  }
});

test.each([false, true])('desktop menu order and default powers-button dimensions (spectator: %s)', (isSpectator) => {
  const markup = renderToStaticMarkup(createElement(MenuActionPanel, { ...desktopProps, isSpectator }));
  const expected = isSpectator
    ? ['All Ship Powers', 'Back to Main Menu']
    : ['Mission', 'All Ship Powers', 'Offer Draw', 'Resign Game'];
  expect(buttons(markup).map(label).slice(0, expected.length)).toEqual(expected);
  const button = powersButton(markup);
  expect(button).toContain('w-[170px] 2xl:w-[210px]');
  expect(button).toContain('h-[50px]');
  expect(button).not.toContain('disabled=""');
  expect(button).not.toContain('Confirm');
});

test('desktop without Mission preserves Abort ordering', () => {
  const markup = renderToStaticMarkup(createElement(MenuActionPanel, {
    ...desktopProps, showChallengeAction: false, canAbortGame: true,
  }));
  expect(buttons(markup).map(label).slice(0, 3)).toEqual(['All Ship Powers', 'Offer Draw', 'Abort Game']);
});

test.each([false, true])('mobile menu puts powers first without reordering existing actions (spectator: %s)', (isSpectator) => {
  const markup = renderToStaticMarkup(createElement(MobileMenuTakeover, {
    ...mobileProps, vm: { ...menu, isSpectator },
  }));
  const expected = isSpectator
    ? ['Close', 'All Ship Powers', 'Back to Main Menu']
    : ['Close', 'All Ship Powers', 'Offer Draw', 'Resign Game', 'Mission'];
  expect(buttons(markup).map(label).slice(0, expected.length)).toEqual(expected);
  expect(powersButton(markup)).toContain('h-[54px] w-[260px] max-w-full');
  expect(powersButton(markup)).not.toContain('disabled=""');
});

test.each([null, undefined, { left: 'human', right: 'xenite' }] as const)(
  'ActionPanelFrame requires both species and an opener (%j)', (shipPowersSpecies) => {
    const vm = menuVm({ shipPowersSpecies });
    for (const onOpenShipPowers of [undefined, noop]) {
      const markup = renderToStaticMarkup(createElement(ActionPanelFrame, {
        ...preferences, vm, actions, onReturnToMainMenu: noop, onOpenShipPowers,
      }));
      expect(powersButton(markup).includes('disabled=""')).toBe(shipPowersSpecies == null || !onOpenShipPowers);
    }
  },
);

test.each([false, true])('unavailable species disable both menu buttons (spectator: %s)', (isSpectator) => {
  const desktop = renderToStaticMarkup(createElement(MenuActionPanel, { ...desktopProps, isSpectator, canOpenShipPowers: false }));
  const mobile = renderToStaticMarkup(createElement(MobileMenuTakeover, {
    ...mobileProps, vm: { ...menu, isSpectator, shipPowersSpecies: null },
  }));
  expect(powersButton(desktop)).toContain('disabled=""');
  expect(powersButton(mobile)).toContain('disabled=""');
});

test('both end-of-game menus omit All Ship Powers', () => {
  const endOfGame = {
    bannerText: 'Game Over', bannerBgCssVar: 'var(--shapeships-pastel-blue)',
    metaLeftText: 'Game Over', metaRightText: 'Game', rematchHelperText: '',
  };
  const desktop = renderToStaticMarkup(createElement(EndOfGameActionPanel, {
    ...endOfGame, onReturnToMainMenu: noop, onRematch: noop, onDownloadBattleLog: noop,
  }));
  const mobile = renderToStaticMarkup(createElement(MobileEndOfGameMenuTakeover, {
    endOfGame, winStreak, canViewGameStats: true, showChallengeAction: true,
    onOpenChallenge: noop, onOpenGameStats: noop, onClose: noop,
    onReturnToMainMenu: noop, onRematch: noop, onDownloadBattleLog: noop,
  }));
  expect(desktop).not.toContain('All Ship Powers');
  expect(mobile).not.toContain('All Ship Powers');
});

test.each([false, true])('both menus append the Expert suffix after the title (spectator: %s)', (isSpectator) => {
  const vm = menuVm({ title: 'Judd vs Computer', isSpectator, opponentIsExpertComputer: true });
  const desktop = renderToStaticMarkup(createElement(ActionPanelFrame, {
    ...preferences, vm, actions, onReturnToMainMenu: noop, onOpenShipPowers: noop,
  }));
  const mobile = renderToStaticMarkup(createElement(MobileMenuTakeover, { ...mobileProps, vm: vm.menu }));
  for (const markup of [desktop, mobile]) {
    expect(label(markup)).toContain('Judd vs Computer / Expert');
    expect(markup).toContain('Judd vs Computer <span class="whitespace-nowrap"><span class="text-[var(--shapeships-grey-50)]">/</span> Expert</span>');
  }
});

test.each([false, undefined])('both Normal menus omit the optional Expert suffix (%s)', (opponentIsExpertComputer) => {
  const vm = menuVm({ title: 'Judd vs Computer', opponentIsExpertComputer });
  const desktop = renderToStaticMarkup(createElement(ActionPanelFrame, {
    ...preferences, vm, actions, onReturnToMainMenu: noop,
  }));
  const mobile = renderToStaticMarkup(createElement(MobileMenuTakeover, { ...mobileProps, vm: vm.menu }));
  for (const markup of [desktop, mobile]) {
    expect(label(markup)).toContain('Judd vs Computer');
    expect(markup).not.toContain('Expert');
  }
});
