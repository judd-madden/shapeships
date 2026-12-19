import { createElement } from 'react';
import { expect, test } from 'vitest';
import { missionFindings } from '../../../../components/panels/lore/loreContent';
import { contentPlaceholder, locationsPlaceholder, matchupsPlaceholder, plainText, plainTextLength, topicPlaceholder } from '../../../../components/panels/lore/missionFindingPlaceholder';

test.each(missionFindings)('$id placeholders are deterministic', (finding) => {
  const index = missionFindings.indexOf(finding);
  for (const placeholder of [contentPlaceholder, topicPlaceholder, locationsPlaceholder, matchupsPlaceholder]) {
    expect(placeholder(finding, index)).toBe(placeholder(finding, index));
  }
});

test.each(missionFindings)('$id content and topic placeholders fit their plain-text budgets', (finding) => {
  const index = missionFindings.indexOf(finding);
  const content = contentPlaceholder(finding, index);
  const topic = topicPlaceholder(finding, index);
  expect(content).toMatch(/^[A-Z][a-z]*(?: [a-z]+)*\.$/);
  expect(content.length).toBeLessThanOrEqual(plainTextLength(finding.content) * 0.85);
  expect(topic).toMatch(/^[A-Z][a-z]*(?: [a-z]+)*$/);
  expect(topic.length).toBeLessThanOrEqual(finding.topic.length * 0.85);
});

test.each(missionFindings.filter((finding) => finding.locations))('$id locations use the shorter desktop length', (finding) => {
  const locations = locationsPlaceholder(finding, missionFindings.indexOf(finding));
  const desktopText = finding.locations!.map((location) => location.name).join(' / ');
  expect(locations).toMatch(/^[A-Z][a-z]*(?: \/ [a-z]+)+$/);
  expect(locations.length).toBeLessThanOrEqual(desktopText.length * 0.85);
  expect(locations).not.toMatch(/\d|ly|\(|\)/);
});

test.each(missionFindings)('$id matchup tokens fit the species names and preserve their separators', (finding) => {
  const placeholder = matchupsPlaceholder(finding, missionFindings.indexOf(finding));
  const tokens = placeholder.split(/ v | \+ |, | & /);
  const species = finding.matchups.flat();
  expect(tokens).toHaveLength(species.length);
  tokens.forEach((token, index) => {
    expect(token).toMatch(/^[A-Z]+$/);
    expect(token.length).toBeLessThanOrEqual(species[index].length);
  });
  const expectedSeparators = finding.id === 'rebel-alliance' ? [' v ', ' + ', ' v ']
    : finding.id === 'ancient-mysteries' ? [' v ', ', ', ' & '] : [' v '];
  expect(placeholder.match(/ v | \+ |, | & /g)).toEqual(expectedSeparators);
});

test('finding indices start content at different corpus words', () => {
  const firstWords = missionFindings.map((finding, index) => contentPlaceholder(finding, index).split(' ')[0]);
  expect(firstWords).toEqual(['Lorem', 'Ipsum', 'Dolor', 'Sit', 'Amet', 'Consectetur', 'Adipiscing', 'Elit', 'Sed', 'Do']);
  expect(new Set(firstWords).size).toBe(missionFindings.length);
});

test('lorem wraps around the corpus for a longer content box', () => {
  const finding = { ...missionFindings[0], content: 'x'.repeat(1000) };
  const placeholder = contentPlaceholder(finding, 0);
  expect(placeholder.match(/lorem ipsum/gi)!.length).toBeGreaterThan(1);
  expect(placeholder.length).toBeLessThanOrEqual(850);
  expect(placeholder).toMatch(/\.$/);
});

test('plain-text length includes nested emphasis, numbers and arrays without counting markup', () => {
  const content = createElement('p', null, 'Near ', createElement('em', null, 'Sol ', createElement('em', null, 42)), [' / ', 'Earth'], null, false);
  expect(plainText(content)).toBe('Near Sol 42 / Earth');
  expect(plainTextLength(content)).toBe('Near Sol 42 / Earth'.length);
  expect(plainTextLength(['a', 12, createElement('em', null, 'bc')])).toBe(5);
  expect(plainTextLength(null)).toBe(0);
  expect(plainTextLength(true)).toBe(0);
});
