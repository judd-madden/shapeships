import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from 'vitest';
import { MissionFindingCard, MissionFindingsView } from '../../../../components/panels/lore/MissionFindingsPanel';
import { missionFindings } from '../../../../components/panels/lore/loreContent';
import { contentPlaceholder, locationsPlaceholder, matchupsPlaceholder, topicPlaceholder } from '../../../../components/panels/lore/missionFindingPlaceholder';
import { createMissionMapLayout, mapSystems, markerColors, speciesColors } from '../../../../components/panels/lore/missionFindingsMapLayout';
import { MULTI_MISSION_FINDING_REQUIREMENTS } from '../../../client/gameSession/mission/missionFindingUnlocks';

const five = new Set([
  'sol-1', 'proxima-centauri', 'delta-aquarii', 'betelgeuse',
  ...MULTI_MISSION_FINDING_REQUIREMENTS['rebel-alliance'],
]);
const all = new Set(missionFindings.flatMap((finding) => [...(finding.requiredFindingIds ?? [finding.id])]));
const crossSystemFindings = missionFindings.filter((finding) => finding.locations);
const overlayPattern = /<(div|span) aria-hidden="true" data-finding-placeholder="([^"]+)"[^>]*>[\s\S]*?<\/\1>/g;
const textMarkup = (text: string) => renderToStaticMarkup(createElement('span', null, text)).slice(6, -7);

test.each([[new Set<string>(), 0], [five, 5], [all, 10]] as const)(
  'the rendered counter counts displayed Findings and agrees with every card (%s)',
  (completedFindingIds, count) => {
    const markup = renderToStaticMarkup(createElement(MissionFindingsView, { completedFindingIds }));
    expect(markup).toContain('aria-label="' + count + ' of 10 Mission Findings unlocked"');
    expect(markup.match(/data-finding-unlocked="true"/g) ?? []).toHaveLength(count);
    expect(markup.match(/data-finding-id=/g)).toHaveLength(10);
    expect(markup.match(/data-system-marker=/g)).toHaveLength(10);
    if (count === 10) expect(markup).not.toContain('data-finding-placeholder');
  },
);

test('Ancient contributions independently color map markers before their grouped Finding unlocks', () => {
  const sol = mapSystems.find((system) => system.id === 'sol')!;
  const epsilon = mapSystems.find((system) => system.id === 'epsilon-eridani')!;
  expect(markerColors(sol, new Set(['ancient-mysteries-human']))).toEqual({
    core: 'var(--shapeships-grey-70)', ring: 'var(--shapeships-grey-50)', outer: speciesColors.ancient,
  });
  expect(markerColors(epsilon, new Set(['ancient-mysteries-centaur'])).core).toBe(speciesColors.ancient);
  expect(markerColors(epsilon, new Set(['ancient-mysteries-centaur'])).ring).toBe(speciesColors.centaur);
  for (const id of MULTI_MISSION_FINDING_REQUIREMENTS['ancient-mysteries']) {
    const markup = renderToStaticMarkup(createElement(MissionFindingsView, { completedFindingIds: new Set([id]) }));
    expect(markup).toContain('aria-label="0 of 10 Mission Findings unlocked"');
    expect(markup).toContain('data-finding-id="ancient-mysteries" data-finding-unlocked="false"');
    if (id === 'ancient-mysteries-xenite') expect(markup).toContain('data-system-marker="unknown" data-unlocked="true"');
  }
});

test('locked cards retain authored layout text with accessible hiding and a named lock state', () => {
  for (const finding of missionFindings) {
    const locked = renderToStaticMarkup(createElement(MissionFindingCard, { finding, unlocked: false }));
    const unlocked = renderToStaticMarkup(createElement(MissionFindingCard, { finding, unlocked: true }));
    expect(locked).toContain('class="invisible" aria-hidden="true"');
    expect(locked).toContain(renderToStaticMarkup(createElement('div', null, finding.content)).slice(5, -6));
    expect(locked).toContain(finding.topic.replaceAll('&', '&amp;').replaceAll("'", '&#x27;'));
    expect(locked).toContain(', locked"');
    expect(locked).toContain('LOCKED');
    expect(unlocked).not.toContain('class="invisible"');
    expect(unlocked).not.toContain('LOCKED');
  }
});

test.each(missionFindings)('only aria-hidden overlays contain placeholder text on locked $id', (finding) => {
  const index = missionFindings.indexOf(finding);
  const placeholders: Record<string, string> = {
    content: contentPlaceholder(finding, index),
    matchups: matchupsPlaceholder(finding, index),
    ...(finding.locations ? { topic: topicPlaceholder(finding, index), locations: locationsPlaceholder(finding, index) } : {}),
  };
  const locked = renderToStaticMarkup(createElement(MissionFindingCard, { finding, unlocked: false }));
  const unlocked = renderToStaticMarkup(createElement(MissionFindingCard, { finding, unlocked: true }));
  const overlays = [...locked.matchAll(overlayPattern)];
  expect(overlays.map((overlay) => overlay[2]).sort()).toEqual(Object.keys(placeholders).sort());
  for (const [kind, placeholder] of Object.entries(placeholders)) {
    const overlay = overlays.find((match) => match[2] === kind)![0];
    expect(overlay).toContain('>' + textMarkup(placeholder) + '<');
    expect(overlay).toContain('pointer-events-none select-none absolute visible overflow-hidden');
    expect(overlay).toContain('inset:-0.5em -0.5em 0;padding:0.5em 0.5em 0');
    expect(overlay).toContain('color:var(--shapeships-grey-50);opacity:0.7;filter:blur(0.385em)');
    expect(locked.replace(overlayPattern, '')).not.toContain('>' + textMarkup(placeholder) + '<');
    expect(unlocked).not.toContain('>' + textMarkup(placeholder) + '<');
  }
  expect(unlocked).not.toContain('data-finding-placeholder');
  expect(locked).not.toContain('repeating-linear-gradient');
  expect(locked).not.toContain('max-w-[48%]');
});

test.each(crossSystemFindings)('locked $id hides its authored title and locations at every width', (finding) => {
  const markup = renderToStaticMarkup(createElement(MissionFindingCard, { finding, unlocked: false }));
  expect(markup).toContain('aria-label="Cross-system finding, locked"');
  expect(markup).toMatch(/<div class="flex min-w-0 flex-wrap items-baseline gap-x-\[8px\] relative invisible" aria-hidden="true"><h3/);
  expect(markup).toMatch(/<p class="mt-\[4px\] [^"]* relative invisible" aria-hidden="true">/);
  expect(markup).toContain('data-finding-placeholder="topic"');
  expect(markup).toContain('data-finding-placeholder="locations"');
  expect(markup).not.toContain('@min-[720px]/findings:invisible');
  expect(markup).not.toContain('w-[45%]');
  expect(markup).toContain('class="h-[20px] w-[64px] shrink-0 @min-[720px]/findings:hidden"');
});

test.each(crossSystemFindings)('unlocked $id shows its authored title and locations without overlays', (finding) => {
  const markup = renderToStaticMarkup(createElement(MissionFindingCard, { finding, unlocked: true }));
  expect(markup).toContain('aria-label="' + finding.topic + ', unlocked"');
  expect(markup).toMatch(new RegExp('<h3 class="[^"]*">' + finding.topic + '</h3>'));
  for (const location of finding.locations!) expect(markup).toContain(location.name);
  expect(markup).not.toContain('invisible');
  expect(markup).not.toContain('data-finding-placeholder');
});

test.each(crossSystemFindings.flatMap((finding) => finding.requiredFindingIds!.map((missingId) => ({
  finding, missingId, completedFindingIds: new Set(finding.requiredFindingIds!.filter((id) => id !== missingId)),
}))))('$finding.id stays hidden while its $missingId contribution is missing', ({ finding, completedFindingIds }) => {
  const markup = renderToStaticMarkup(createElement(MissionFindingsView, { completedFindingIds }));
  const card = markup.match(new RegExp('<article data-finding-id="' + finding.id + '"[\\s\\S]*?</article>'))![0];
  expect(card).toContain('data-finding-unlocked="false"');
  expect(card).toContain('aria-label="Cross-system finding, locked"');
  expect([...card.matchAll(overlayPattern)]).toHaveLength(4);
});

test.each(missionFindings.filter((finding) => !finding.locations))('locked $id keeps its visible mobile system title row', (finding) => {
  const locked = renderToStaticMarkup(createElement(MissionFindingCard, { finding, unlocked: false }));
  const unlocked = renderToStaticMarkup(createElement(MissionFindingCard, { finding, unlocked: true }));
  const titleRow = (markup: string) => markup.slice(markup.indexOf('<div class="@min-[720px]/findings:hidden mb-[4px]">'), markup.indexOf('<div class="flex flex-col gap-[4px]">'));
  expect(titleRow(locked)).toBe(titleRow(unlocked));
  expect(titleRow(locked)).toContain('>' + textMarkup(finding.topic) + '</h3>');
  expect(titleRow(locked)).toContain('>' + finding.distanceLabel + '</span>');
  expect(titleRow(locked)).not.toContain('invisible');
  expect(titleRow(locked)).not.toContain('data-finding-placeholder');
  expect(locked).toContain('aria-label="' + textMarkup(finding.topic) + ', locked"');
});

test('desktop geometry follows Lore width, grows for wrapped cards and maintains stack clearances', () => {
  expect(createMissionMapLayout(651, 719).desktop).toBe(false);
  expect(createMissionMapLayout(652, 720).desktop).toBe(true);
  for (const [width, loreWidth] of [[652, 720], [932, 1040]]) {
    const layout = createMissionMapLayout(width, loreWidth, {
      'groombridge': 160, 'tau-ceti': 192, 'betelgeuse': 160, 'gamma-leporis': 144,
      'delta-aquarii': 144, 'barnards-star': 160, 'sol-1': 112, 'proxima-centauri': 144,
    });
    const right = ['delta-aquarii', 'barnards-star', 'sol-1', 'proxima-centauri'].map((id) => layout.cards[id]);
    for (let i = 1; i < right.length; i++) expect(right[i].y - right[i - 1].y - right[i - 1].height).toBeCloseTo(20);
    expect(layout.unknown.y).toBeGreaterThan(right[3].y + right[3].height);
    for (const card of Object.values(layout.cards)) {
      expect(card.x).toBeGreaterThanOrEqual(0);
      expect(card.x + card.width).toBeLessThanOrEqual(width);
      expect(card.y + card.height).toBeLessThan(layout.height - 40);
    }
  }
});

test('stored legacy completion cannot color Groombridge or contribute to the rendered count', () => {
  const markup = renderToStaticMarkup(createElement(MissionFindingsView, { completedFindingIds: new Set(['mintaka']) }));
  expect(markup).toContain('aria-label="0 of 10 Mission Findings unlocked"');
  expect(markup).toContain('data-system-marker="groombridge" data-unlocked="false"');
});
