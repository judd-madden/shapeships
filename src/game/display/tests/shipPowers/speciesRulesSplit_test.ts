import { createHash } from 'node:crypto';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from 'vitest';
import {
  AncientEnergyNote,
  BasicShipsSection,
  SpeciesRulesHeader,
  SpeciesRulesPanel,
  UpgradedOrSolarSection,
} from '../../../../components/panels/SpeciesRulesPanel';

// Captured from the unchanged Rules pages immediately before this extraction.
const originalMarkupHashes = {
  Human: '7d9a8918102245e339c3d0ac6569c720ea60165d0f0d58e536866c7053b3307d',
  Xenite: '1a894162eb0f4133fea80fb04acb26a22ab05b00b493105ae0db6e25c1a727bd',
  Centaur: '8b7e1da2293af7387ccb0f514f2ac5e095b064e6a01072cfde167712cccbbc2f',
  Ancient: '179a887e17303728605691cfafecbd08ae18ad7edb66107a4d22a59ffb25f594',
};
const nextLabels = { Human: 'Xenite', Xenite: 'Centaur', Centaur: 'Ancient', Ancient: 'Turn Phases' };

test.each(['Human', 'Xenite', 'Centaur', 'Ancient'] as const)('%s Rules markup remains identical after extraction', (species) => {
  const markup = renderToStaticMarkup(createElement(SpeciesRulesPanel, { species }));
  expect(createHash('sha256').update(markup).digest('hex')).toBe(originalMarkupHashes[species]);
  expect(markup).toContain('whitespace-pre-line');
  expect(markup).toContain(`Next: ${nextLabels[species]}`);

  const composed = renderToStaticMarkup(createElement('div', {
    className: 'content-stretch flex flex-col gap-[24px] sm:gap-[48px] items-start relative shrink-0 w-full',
  },
  createElement(SpeciesRulesHeader, { species }),
  species === 'Ancient' ? createElement(AncientEnergyNote) : null,
  createElement(BasicShipsSection, { species }),
  createElement(UpgradedOrSolarSection, { species }),
  createElement('div', { className: 'content-stretch relative flex shrink-0 flex-col items-start' },
    createElement('button', {
      className: 'bg-white content-stretch flex items-center justify-center px-[30px] py-[20px] relative rounded-[10px] shrink-0 cursor-pointer hover:opacity-90 transition-opacity',
    }, createElement('p', {
      className: 'font-bold leading-[normal] relative shrink-0 text-[13.5px] text-black text-nowrap sm:text-[18px]',
    }, 'Next: ', nextLabels[species]))),
  ));
  expect(markup).toBe(composed);
});
