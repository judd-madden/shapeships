import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from 'vitest';
import { MissionFindingsMapOverlay, MissionFindingsMapOverlayFrame } from '../../../../components/panels/lore/MissionFindingsMapOverlay';
import { MissionFindingCard } from '../../../../components/panels/lore/MissionFindingsPanel';
import { missionFindings, type MissionFinding } from '../../../../components/panels/lore/loreContent';

const props = {
  findings: missionFindings,
  completedFindingIds: new Set<string>(),
  renderCard: (finding: MissionFinding) => createElement(MissionFindingCard, { finding, unlocked: false }),
  onClose: () => {},
};

test('the measured frame magnifies only the map and its eight system cards', () => {
  const markup = renderToStaticMarkup(createElement(MissionFindingsMapOverlayFrame, { ...props, scale: 1.2 }));
  expect(markup).toContain('role="dialog" aria-modal="true" aria-label="Mission Findings map"');
  expect(markup).toContain('aria-label="Close Mission Findings map"');
  expect(markup).toContain('class="@container/findings" style="width:1040px;zoom:1.2"');
  expect(markup).toContain('data-mission-map-layout="desktop"');
  expect(markup).toContain('MILKY WAY');
  expect(markup).toContain('Toward Galactic Center');
  expect(markup.match(/data-finding-id=/g)).toHaveLength(8);
  expect(markup.match(/data-map-card=/g)).toHaveLength(8);
  for (const excluded of ['CROSS-SYSTEM FINDINGS', 'Reset Mission Findings', 'Zoom in on map', 'Mission Findings unlocked']) {
    expect(markup).not.toContain(excluded);
  }
});

test('the unzoomed sticky close row reserves the 74px top band without a scroll container', () => {
  const markup = renderToStaticMarkup(createElement(MissionFindingsMapOverlayFrame, { ...props, scale: 1.2 }));
  const frame = markup.match(/^<section[^>]*>/)![0];
  for (const token of ['overflow-visible', 'rounded-[10px]', 'border-2', 'border-[var(--shapeships-grey-70)]', 'bg-[#101010]', 'px-[20px]', 'pb-[20px]', 'pt-[12px]']) {
    expect(frame).toContain(token);
  }
  expect(frame).not.toMatch(/overflow-(hidden|auto|scroll)/);
  expect(markup).toContain('sticky top-[20px] z-10 mr-[4px] flex h-[50px] justify-end');
  expect(markup).toContain('<div class="mt-[12px]"><div class="@container/findings"');
  expect(markup).toContain('!size-[50px]');
  expect(markup).toContain('focus-visible:ring-[var(--shapeships-white)]');
});

test('the live overlay stays hidden until its first frame measurement', () => {
  const markup = renderToStaticMarkup(createElement(MissionFindingsMapOverlay, {
    ...props, session: { scrollY: 800, trigger: {} as HTMLButtonElement },
  }));
  expect(markup).toContain('visibility:hidden');
  expect(markup).toContain('aria-label="Close Mission Findings map"');
  expect(markup).not.toContain('data-mission-map-stage');
});
