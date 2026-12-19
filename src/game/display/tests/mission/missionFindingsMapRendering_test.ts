import { createElement, Fragment } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from 'vitest';
import { MissionFindingsMap } from '../../../../components/panels/lore/MissionFindingsMap';
import { MissionFindingCard, MissionFindingsView } from '../../../../components/panels/lore/MissionFindingsPanel';
import { missionFindings, type MissionFinding } from '../../../../components/panels/lore/loreContent';
import { MenuOverlayContext } from '../../../../components/ui/overlay/menuOverlayHost';
import { ZoomInIcon } from '../../../../components/ui/primitives/icons/ZoomInIcon';

const props = {
  findings: missionFindings,
  completedFindingIds: new Set<string>(),
  loreWidth: 1040,
  renderCard: (finding: MissionFinding) => createElement(MissionFindingCard, { finding, unlocked: false }),
};
const originalHeading = '<h3 class="text-[14px] leading-[16px] font-bold  text-shapeships-white @min-[640px]/findings:text-[16px] @min-[720px]/findings:text-[18px] @min-[720px]/findings:leading-[20px]">MILKY WAY <span class="text-shapeships-grey-70">/</span> ORION ARM <span class="text-shapeships-grey-70">/</span> 2814</h3>';

test('the 32px desktop button highlights when the map is hovered and preserves the heading height', () => {
  const markup = renderToStaticMarkup(createElement(MissionFindingsMap, { ...props, onZoom: () => {} }));
  const button = markup.match(/<button[^>]*aria-label="Zoom in on map"[\s\S]*?<\/button>/)![0];
  for (const token of ['hidden xl:inline-flex', 'size-[32px]', '!size-[32px]', 'mr-[10px]', '-my-[8px]', '@min-[720px]/findings:-my-[6px]', 'opacity-75', 'hover:opacity-100', 'xl:group-hover/mission-map:opacity-100', 'focus-visible:ring-2']) {
    expect(button).toContain(token);
  }
  expect(markup).toContain('<div class="contents xl:flex xl:items-center">');
  expect(markup).toMatch(/^<div class="relative w-full min-w-0 group\/mission-map xl:cursor-zoom-in"/);
  expect(markup.match(/<button /g)).toHaveLength(1);
  expect(markup.indexOf(button)).toBeLessThan(markup.indexOf(originalHeading));
  expect(markup).toContain('xl:pointer-events-none');
  expect(markup.match(/xl:pointer-events-auto/g)).toHaveLength(8);
});

test.each([320, 640, 720, 1040])('preserves the heading and scale-note arrangement at container width %s', (loreWidth) => {
  const original = renderToStaticMarkup(createElement(MissionFindingsMap, { ...props, loreWidth }));
  const withButton = renderToStaticMarkup(createElement(MissionFindingsMap, { ...props, loreWidth, onZoom: () => {} }));
  const row = (markup: string) => markup.match(/<div class="absolute left-\[10px\][\s\S]*?<\/p><\/div>/)![0];
  const withoutButtonGroup = row(withButton).replace(
    /<div class="contents xl:flex xl:items-center"><button[\s\S]*?<\/button>(<h3[\s\S]*?<\/h3>)<\/div>/,
    '$1',
  );
  expect(withoutButtonGroup).toBe(row(original));
  expect(row(original)).toContain(originalHeading);
  expect(row(original)).toContain('flex flex-col gap-[4px]');
  expect(row(original)).toContain('@min-[1040px]/findings:flex-row');
  expect(row(original)).toContain('@min-[1040px]/findings:justify-between');
  expect(original).not.toContain('Zoom in on map');
  expect(original).not.toContain('contents xl:flex');
  expect(original).not.toContain('group/mission-map');
  expect(original).not.toContain('cursor-zoom-in');
});

test('two maps use independent grid patterns and corresponding rect references', () => {
  const markup = renderToStaticMarkup(createElement(Fragment, null,
    createElement(MissionFindingsMap, props), createElement(MissionFindingsMap, props)));
  const ids = [...markup.matchAll(/<pattern id="([^"]+)"/g)].map((match) => match[1]);
  const references = [...markup.matchAll(/<rect width="100%" height="100%" fill="url\(#([^"]+)\)"/g)].map((match) => match[1]);
  expect(ids).toHaveLength(2);
  expect(new Set(ids).size).toBe(2);
  expect(references).toEqual(ids);
});

test('the view only offers zoom when its menu context supplies a host', () => {
  const view = createElement(MissionFindingsView, { completedFindingIds: props.completedFindingIds });
  expect(renderToStaticMarkup(view)).not.toContain('Zoom in on map');
  const withoutHost = renderToStaticMarkup(createElement(MenuOverlayContext.Provider, {
    value: { host: null, open: false, setOpen: () => {} },
  }, view));
  expect(withoutHost).not.toContain('Zoom in on map');
  const withHost = renderToStaticMarkup(createElement(MenuOverlayContext.Provider, {
    value: { host: {} as HTMLDivElement, open: false, setOpen: () => {} },
  }, view));
  expect(withHost).toContain('aria-label="Zoom in on map"');
  expect(withHost).not.toContain('role="dialog"');
});

test('ZoomInIcon renders both supplied paths with the requested color', () => {
  const markup = renderToStaticMarkup(createElement(ZoomInIcon, { color: '#62FFF6', className: 'example' }));
  expect(markup).toContain('relative size-[24px] example');
  expect(markup).toContain('viewBox="0 0 32 32"');
  expect(markup.match(/<path /g)).toHaveLength(2);
  expect(markup.match(/fill="#62FFF6"/g)).toHaveLength(2);
  expect(markup).toContain('M20.6667 18.6667H19.6133');
  expect(markup).toContain('M16.0002 13.3334H13.3335');
  expect(renderToStaticMarkup(createElement(ZoomInIcon)).match(/fill="white"/g)).toHaveLength(2);
});
