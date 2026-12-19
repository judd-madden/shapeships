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

const nextLabels = { Human: 'Xenite', Xenite: 'Centaur', Centaur: 'Ancient', Ancient: 'Turn Phases' };

test.each(['Human', 'Xenite', 'Centaur', 'Ancient'] as const)('%s Rules markup equals its pieces composed in order', (species) => {
  const markup = renderToStaticMarkup(createElement(SpeciesRulesPanel, { species }));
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

test.each(['Human', 'Xenite', 'Centaur', 'Ancient'] as const)('%s sections draw and clip their own ring without transparent rows', (species) => {
  const markup = renderToStaticMarkup(createElement(SpeciesRulesPanel, { species }));
  expect(markup).not.toContain('inset-[-3px]');
  const sectionTags = markup.match(/<div class="bg-\[var\(--shapeships-grey-70\)\] content-stretch flex flex-col items-start relative shrink-0[^"]*">/g)!;
  expect(sectionTags).toHaveLength(2);
  for (const tag of sectionTags) {
    for (const token of ['border-[3px]', 'border-solid', 'border-[var(--shapeships-grey-70)]', 'rounded-[10px]', 'overflow-hidden', '-m-[3px]', 'w-[calc(100%+6px)]']) {
      expect(tag).toContain(token);
    }
  }
  for (const Section of [BasicShipsSection, UpgradedOrSolarSection]) {
    const section = renderToStaticMarkup(createElement(Section, { species }));
    expect(section).toContain('class="relative shrink-0 w-full bg-black"');
    expect(section).not.toContain('class="relative shrink-0 w-full "');
  }
});
