import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from 'vitest';
import type { ChooseSpeciesBoardVm, HudViewModel, LeftRailViewModel } from '../../client/gameSession/types';
import { ComputerDifficultyControl } from '../shared/ComputerDifficultyControl';
import { ChooseSpeciesStage } from '../layout/boardModes/ChooseSpeciesStage';
import { MobileSpeciesSelectionView } from '../mobile/MobileSpeciesSelectionView';
import { TopHud } from '../layout/TopHud';

const noop = () => {};
const actions = { onSelectSpecies: noop, onSelectBotSpecies: noop, onSelectBotDifficulty: noop, onCopyGameUrl: noop };
const board: ChooseSpeciesBoardVm = {
  mode: 'choose_species', selectedSpecies: 'human', isComputerGame: true,
  selectedBotSpecies: 'centaur', selectedBotDifficulty: 'normal', gameUrl: 'https://example.test/?game=game',
  isSpectator: false, canConfirmSpecies: true, isSpeciesSelectionComplete: false,
  speciesConfirmationPending: false, submittedSpecies: null, speciesControlsLocked: false,
  isSpeciesConfirmedForDisplay: false,
};
const hud: HudViewModel = {
  clockIncrementSeconds: null, clockIncrementScopeKey: null, clockIncrementTurnNumber: null,
  p1Name: 'Judd', p1Species: 'Human', p1IsOnline: true, p1Clock: '00:00', p1IsReady: false, p1StatusTone: 'hidden',
  p2Name: 'Computer', p2Species: 'Centaur', p2IsOnline: true, p2Clock: '00:00', p2IsReady: false, p2StatusTone: 'hidden',
};
const leftRail = { diceValue: 1, diceAnimateKey: 0 } as LeftRailViewModel;
const radios = (markup: string) => markup.match(/<button\b[^>]*role="radio"[^>]*>/g) ?? [];
const text = (markup: string) => markup.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();

test.each(['normal', 'expert'] as const)('difficulty group labels and selects %s', (selectedDifficulty) => {
  const markup = renderToStaticMarkup(createElement(ComputerDifficultyControl, {
    selectedDifficulty, disabled: false, onSelectDifficulty: noop,
  }));
  expect(markup).toContain('role="radiogroup" aria-label="Computer difficulty"');
  const options = markup.match(/<label\b[^>]*>[\s\S]*?<\/label>/g) ?? [];
  expect(options.map(text)).toEqual(['Normal', 'Expert']);
  expect(radios(markup)).toHaveLength(2);
  options.forEach((option, index) => {
    expect(radios(option)[0]).toContain(`aria-checked="${(index === 1) === (selectedDifficulty === 'expert')}"`);
  });
});

test.each([false, true])('both difficulty radios are disabled when locked (compact: %s)', (compact) => {
  const markup = renderToStaticMarkup(createElement(ComputerDifficultyControl, {
    selectedDifficulty: 'expert', disabled: true, onSelectDifficulty: noop, compact,
  }));
  expect(radios(markup)).toHaveLength(2);
  expect(radios(markup).every(radio => radio.includes('disabled=""'))).toBe(true);
  expect(markup.includes('size-[28px]!')).toBe(compact);
});

const renderers = {
  desktop: (vm: ChooseSpeciesBoardVm) => renderToStaticMarkup(createElement(ChooseSpeciesStage, {
    vm, ...actions, onConfirmSpecies: noop,
  })),
  phone: (boardVm: ChooseSpeciesBoardVm) => renderToStaticMarkup(createElement(MobileSpeciesSelectionView, {
    boardVm, hudVm: hud, leftRailVm: leftRail, actions,
  })),
};

for (const [layout, render] of Object.entries(renderers)) {
  test.each([
    [true, false, true], [true, true, false], [false, false, false], [false, true, false],
  ])(`${layout} difficulty visibility (computer: %s, spectator: %s)`, (isComputerGame, isSpectator, visible) => {
    const markup = render({ ...board, isComputerGame, isSpectator });
    expect(markup.includes('aria-label="Computer difficulty"')).toBe(visible);
    expect(radios(markup)).toHaveLength(visible ? 2 : 0);
  });

  test.each(['normal', 'expert'] as const)(`${layout} renders selected %s and locks its control`, (selectedBotDifficulty) => {
    const markup = render({ ...board, selectedBotDifficulty, speciesControlsLocked: true });
    const options = radios(markup);
    expect(options).toHaveLength(2);
    expect(options[0]).toContain(`aria-checked="${selectedBotDifficulty === 'normal'}"`);
    expect(options[1]).toContain(`aria-checked="${selectedBotDifficulty === 'expert'}"`);
    expect(options.every(option => option.includes('disabled=""'))).toBe(true);
  });
}

test.each([false, true])('phone names-and-dice strip is removed only for computer games (spectator: %s)', (isSpectator) => {
  const computer = renderers.phone({ ...board, isSpectator });
  const multiplayer = renderers.phone({ ...board, isComputerGame: false, isSpectator });
  expect(text(computer)).not.toContain('Judd');
  expect(computer).not.toContain('>Computer<');
  expect(text(multiplayer)).toContain('Judd');
  expect(multiplayer).toContain('>Computer<');
});

test.each(['left', 'right'] as const)('HUD appends Expert only on the %s computer side', (side) => {
  const vm = { ...hud, p1IsExpertComputer: side === 'left', p2IsExpertComputer: side === 'right' };
  if (side === 'left') {
    vm.p1Name = 'Computer'; vm.p1Species = 'Centaur'; vm.p2Name = 'Judd'; vm.p2Species = 'Human';
  }
  const markup = renderToStaticMarkup(createElement(TopHud, { vm }));
  const headers = markup.split('data-name="Opponent Header"');
  expect(text(markup)).toContain('Centaur / Expert');
  expect(text(markup)).not.toContain('Human / Expert');
  expect(markup).toContain('title="Centaur / Expert"');
  expect(markup.match(/> Expert/g)).toHaveLength(1);
  expect(headers[side === 'left' ? 0 : 1]).toContain('title="Centaur / Expert"');
  expect(markup).toContain('<span class="whitespace-nowrap"><span class="text-[var(--shapeships-grey-50)]">/</span> Expert</span>');
  expect(markup).toMatch(/<p class="[^"]*whitespace-nowrap[^"]*" title="Centaur \/ Expert"/);
});

test('Normal HUD has no Expert suffix and preserves species truncation', () => {
  const markup = renderToStaticMarkup(createElement(TopHud, { vm: hud }));
  expect(markup).not.toContain('Expert');
  expect(markup).toMatch(/<p class="[^"]*truncate[^"]*" title="Centaur"/);
});
