import { Children, createElement, isValidElement, type ReactElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { ResolvedHealthPresentation } from '../../client/gameSession/types';
import { HealthBar, HealthBarLegend, HealthBarPair } from '../healthBars/HealthBar';
import { prepareHealthBarOutcome } from '../healthBars/healthBarOutcomePresentation';
import {
  calculateHealthBarGeometry, healthBarIntervalRectangle, healthBarValuePosition,
  HEALTH_BAR_PADDING,
  type HealthBarPresentationState,
} from '../healthBars/healthBarPresentation';
import {
  calculateHealthBarLegend, mapHealthBarValue, prepareHealthBarScale,
  type HealthBarOrientation,
} from '../healthBars/healthBarScale';

const identity = { gameId: 'g', viewerId: 'a', viewerRole: 'player' as const, leftPlayerId: 'a', rightPlayerId: 'b' };
function scale(min = -60, leftCap: number | null = 35, rightCap: number | null = 50, orientation: HealthBarOrientation = 'desktop') {
  const presentation: ResolvedHealthPresentation = { mode: 'settled', identity,
    left: { playerId: 'a', health: min, previousHealth: min, maxHealth: leftCap },
    right: { playerId: 'b', health: 25, previousHealth: 25, maxHealth: rightCap },
    outcome: { isTerminal: false, winnerPlayerId: null, resultReason: null } };
  const result = prepareHealthBarScale(presentation, { identity, continuityKey: 'test' }, { orientation });
  if (!result) throw new Error('Expected scale');
  return result;
}

type Element = ReactElement<Record<string, any>>;
function elements(node: ReactNode): Element[] {
  return Children.toArray(node).flatMap((child) => {
    if (!isValidElement(child)) return [];
    const element = child as Element;
    return [element, ...elements(element.props.children)];
  });
}

describe('health-bar production geometry', () => {
  for (const orientation of ['desktop', 'mobile'] as const) {
    it(`${orientation}: maps both endpoints before orienting crossing and reversed intervals`, () => {
      const prepared = scale(-300, 35, 50, orientation);
      for (const [from, to] of [[-200, 25], [25, -200], [-150, -50], [0, 35]]) {
        const bounds = healthBarIntervalRectangle(prepared, { from, to }, orientation, 320)!;
        const positions = [from, to].map((value) => mapHealthBarValue(prepared, value)!);
        const lower = Math.min(...positions);
        const upper = Math.max(...positions);
        expect(orientation === 'desktop' ? bounds.height : bounds.width).toBeCloseTo((upper - lower) * 320);
        expect(orientation === 'desktop' ? bounds.top : bounds.left).toBeCloseTo(HEALTH_BAR_PADDING + (orientation === 'desktop' ? 1 - upper : lower) * 320);
      }
    });

    it(`${orientation}: positive white fill stops at the player's cap`, () => {
      const prepared = scale(-60, 35, 50, orientation);
      const geometry = calculateHealthBarGeometry(prepared, 'left', { health: 48 }, orientation, 256);
      expect(geometry.white).toEqual(healthBarIntervalRectangle(prepared, { from: 0, to: 35 }, orientation, 256));
      expect(calculateHealthBarGeometry(prepared, 'right', { health: 48 }, orientation, 256).white)
        .toEqual(healthBarIntervalRectangle(prepared, { from: 0, to: 48 }, orientation, 256));
      for (const health of [-60, -1, 0]) {
        expect(calculateHealthBarGeometry(prepared, 'left', { health }, orientation, 256).white).toBeNull();
      }
    });

    it(`${orientation}: preserves exact small intervals, omits invalid and empty intervals`, () => {
      const prepared = scale();
      const tiny = healthBarIntervalRectangle(prepared, { from: 10, to: 10.001 }, orientation, 100)!;
      expect(orientation === 'desktop' ? tiny.height : tiny.width).toBeLessThan(0.01);
      for (const interval of [{ from: 5, to: 5 }, { from: -61, to: 0 }, { from: 0, to: 51 }, { from: NaN, to: 0 }, { from: 0, to: Infinity }]) {
        expect(healthBarIntervalRectangle(prepared, interval, orientation, 100)).toBeNull();
      }
    });

    it(`${orientation}: keeps a complete zero marker at the edge and over zero-crossing fills`, () => {
      const edge = calculateHealthBarGeometry(scale(0, 35, 35), 'left', { health: 25 }, orientation, 100);
      const markerStart = orientation === 'desktop' ? edge.zero.top : edge.zero.left;
      const markerLength = orientation === 'desktop' ? edge.zero.height : edge.zero.width;
      expect(markerLength).toBeGreaterThan(0);
      expect(markerStart).toBeGreaterThanOrEqual(HEALTH_BAR_PADDING);
      expect(markerStart + markerLength).toBeLessThanOrEqual(HEALTH_BAR_PADDING + 100);
      expect(edge.zeroPosition).toBeGreaterThanOrEqual(markerStart);
      expect(edge.zeroPosition).toBeLessThanOrEqual(markerStart + markerLength);
      const prepared = scale();
      const crossing = calculateHealthBarGeometry(prepared, 'left', {
        health: 10, red: { from: -60, to: 0 }, green: { from: -60, to: 10 },
      }, orientation, 256);
      expect(orientation === 'desktop' ? crossing.zero.top + crossing.zero.height / 2 : crossing.zero.left + crossing.zero.width / 2)
        .toBeCloseTo(healthBarValuePosition(prepared, 0, orientation, 256)!);
      expect(crossing.red).not.toBeNull();
      expect(crossing.green).not.toBeNull();
    });

    it(`${orientation}: unknown caps remain unknown and compression alone enables the cue`, () => {
      const unknown = scale(-60, null, null, orientation);
      const geometry = calculateHealthBarGeometry(unknown, 'left', { health: 30 }, orientation, 256);
      expect(geometry.capPosition).toBeNull();
      expect(geometry.white).toEqual(healthBarIntervalRectangle(unknown, { from: 0, to: 30 }, orientation, 256));
      expect(geometry.compressionPosition).toBeNull();
      const compressed = scale(-300, 35, 50, orientation);
      const marked = calculateHealthBarGeometry(compressed, 'left', { health: -25 }, orientation, 256);
      expect(marked.compressionPosition).not.toBeNull();
      expect(orientation === 'desktop' ? marked.compressionPosition! > marked.zeroPosition : marked.compressionPosition! < marked.zeroPosition).toBe(true);
      expect(marked.capPosition).toBe(healthBarValuePosition(compressed, 35, orientation, 256));
      expect(calculateHealthBarGeometry(compressed, 'right', { health: 25 }, orientation, 256).capPosition).toBeNull();
    });
  }
});

describe('health-bar rendered structure', () => {
  for (const orientation of ['desktop', 'mobile'] as const) {
    it(`${orientation}: anchors outcomes to mapped zero across resize and health endpoints, with clipped fill contrast`, () => {
      const prepared = scale(-60, 35, 50, orientation);
      const pair = prepareHealthBarOutcome(identity, { isTerminal: true, winnerPlayerId: 'a', resultReason: 'narrow' })!;
      let offset: number | undefined;
      for (const axisLength of [100, 320]) {
        for (const health of [-5, 0, 0.25, 25]) {
          const state = { health };
          const tree = HealthBar({ scale: prepared, orientation, axisLength, side: 'left', state,
            label: 'A', outcome: pair.left, outcomeOpacity: 0.5 });
          const nodes = elements(tree);
          const overlay = nodes.find((node) => node.props['data-health-outcome'] === 'NV')!;
          const glyph = nodes.find((node) => node.props['data-health-outcome-contrast'] === 'track')!;
          const geometry = calculateHealthBarGeometry(prepared, 'left', state, orientation, axisLength);
          const position = orientation === 'desktop' ? glyph.props.style.top : glyph.props.style.left;
          const gap = orientation === 'desktop' ? geometry.zeroPosition - position : position - geometry.zeroPosition;
          expect(gap).toBeGreaterThan(0);
          if (offset === undefined) offset = gap;
          expect(gap).toBeCloseTo(offset);
          expect(orientation === 'desktop' ? glyph.props.style.left : glyph.props.style.top)
            .toBe((orientation === 'desktop' ? geometry.width : geometry.height) / 2);
          expect(overlay.props.style.opacity).toBe(0.5);
          expect(overlay.props['aria-hidden']).toBe('true');
          const clip = nodes.find((node) => node.props['data-health-outcome-clip'] === 'white');
          expect(!!clip).toBe(!!geometry.white);
          if (geometry.white) {
            const white = geometry.white;
            expect(clip!.props.style.clipPath).toBe(`inset(${white.top}px ${geometry.width - white.left - white.width}px ${
              geometry.height - white.top - white.height}px ${white.left}px)`);
            const dark = nodes.find((node) => node.props['data-health-outcome-contrast'] === 'fill')!;
            expect(dark.props.style).toEqual(glyph.props.style);
          }
          expect(nodes.indexOf(overlay)).toBeLessThan(nodes.findIndex((node) => node.props['data-health-marker'] === 'zero'));
          expect(tree.props['aria-label']).toContain('Narrow victory');
          const opaque = HealthBar({ scale: prepared, orientation, axisLength, side: 'left', state,
            label: 'A', outcome: pair.left, outcomeOpacity: 1 });
          expect(opaque.props['aria-label']).toBe(tree.props['aria-label']);
          expect(nodes.some((node) => node.props['aria-live'])).toBe(false);
        }
      }
    });
  }

  it('passes paired letters and shared opacity to the correct desktop tracks', () => {
    const pair = prepareHealthBarOutcome(identity, { isTerminal: true, winnerPlayerId: 'b', resultReason: 'narrow' })!;
    const tree = HealthBarPair({ scale: scale(), orientation: 'desktop', axisLength: 256,
      left: { health: -5 }, right: { health: 0 }, leftLabel: 'A', rightLabel: 'B', outcome: { ...pair, opacity: 0.5 } });
    const bars = elements(tree).filter((node) => node.type === HealthBar);
    expect(bars.map((bar) => bar.props.outcome.letters)).toEqual(['NL', 'NV']);
    expect(bars.map((bar) => bar.props.outcomeOpacity)).toEqual([0.5, 0.5]);
  });

  it('preserves mobile player labels and compact legend value mapping', () => {
    const prepared = scale(-300, 35, 45, 'mobile');
    const upper = HealthBar({ scale: prepared, orientation: 'mobile', axisLength: 256,
      side: 'right', state: { health: 21 }, label: 'Upper player', mobileMarkerEdge: 'top' });
    const lower = HealthBar({ scale: prepared, orientation: 'mobile', axisLength: 256,
      side: 'left', state: { health: -12, red: { from: -12, to: 0 } }, label: 'Lower player', mobileMarkerEdge: 'bottom' });
    const legend = HealthBarLegend({ scale: prepared, orientation: 'mobile', axisLength: 256, compactMobile: true });
    expect(upper.props['aria-label']).toContain('Upper player: displayed health 21; maximum 45');
    expect(lower.props['aria-label']).toContain('Lower player: displayed health -12; maximum 35');
    const ticks = elements(legend).filter((node) => node.props['data-health-tick'] !== undefined);
    expect(ticks.map((tick) => tick.props['data-health-tick']))
      .toEqual(calculateHealthBarLegend(prepared, { axisLength: 256, orientation: 'mobile' }).map((tick) => tick.value));
    for (const tick of ticks) {
      expect(tick.props.style.left).toBe(healthBarValuePosition(prepared, tick.props['data-health-tick'], 'mobile', 256));
    }
  });

  it('keeps independent red/green layers in order with the zero marker last', () => {
    const prepared = scale(-300);
    const state: HealthBarPresentationState = { health: 12, red: { from: -60, to: 0 }, green: { from: -60, to: 12 } };
    const props = { scale: prepared, side: 'left' as const, state, orientation: 'desktop' as const, axisLength: 320, label: 'Player A' };
    const tree = HealthBar(props);
    const nodes = elements(tree);
    const ordered = nodes.map((node) => node.props['data-health-layer'] ??
      (node.props['data-health-marker'] === 'zero' ? 'zero' : undefined)).filter(Boolean);
    expect(ordered).toEqual(['white', 'red', 'green', 'zero']);
    const markup = renderToStaticMarkup(createElement(HealthBar, props));
    expect(markup).toContain('role="img"');
    expect(markup).toContain('red interval -60 to 0; green interval -60 to 12');
    const moved = elements(HealthBar({ ...props, state: { ...state, red: { from: -20, to: 0 } } }));
    expect(moved.find((node) => node.props['data-health-layer'] === 'green')!.props.style)
      .toEqual(nodes.find((node) => node.props['data-health-layer'] === 'green')!.props.style);
    const cleared = elements(HealthBar({ ...props, state: { health: 12, green: state.green } }));
    expect(cleared.some((node) => node.props['data-health-layer'] === 'red')).toBe(false);
    expect(cleared.some((node) => node.props['data-health-layer'] === 'green')).toBe(true);
  });

  for (const orientation of ['desktop', 'mobile'] as const) {
    it(`${orientation}: handoff renders zero-length intervals without visible minimums`, () => {
      const prepared = scale(-60, 35, 50, orientation);
      for (const health of [13, -60]) {
        const state: HealthBarPresentationState = { health,
          red: { from: health, to: health < 0 ? 0 : health }, green: { from: health, to: health } };
        const geometry = calculateHealthBarGeometry(prepared, 'left', state, orientation, 256);
        expect(geometry.green).toBeNull();
        if (health >= 0) expect(geometry.red).toBeNull();
        else expect(geometry.red).toEqual(healthBarIntervalRectangle(prepared, { from: -60, to: 0 }, orientation, 256));
        const markup = renderToStaticMarkup(createElement(HealthBar, { scale: prepared, orientation,
          axisLength: 256, side: 'left', state, label: 'A' }));
        expect(markup).not.toContain('data-health-layer="green"');
        expect(markup.includes('data-health-layer="red"')).toBe(health < 0);
        expect(markup).toContain('data-health-marker="zero"');
      }
    });

    it(`${orientation}: keeps the negative red rectangle behind green through zero crossing`, () => {
      const prepared = scale(-60, 35, 50, orientation);
      const red = healthBarIntervalRectangle(prepared, { from: -60, to: 0 }, orientation, 256);
      for (const health of [-47.55, -18.5, 23]) {
        const state = { health, red: { from: -60, to: 0 }, green: { from: -60, to: health } };
        const geometry = calculateHealthBarGeometry(prepared, 'left', state, orientation, 256);
        expect(geometry.red).toEqual(red);
        const nodes = elements(HealthBar({ scale: prepared, orientation, axisLength: 256, side: 'left', state, label: 'A' }));
        const order = nodes.map((node) => node.props['data-health-layer'] ?? node.props['data-health-marker']).filter(Boolean);
        expect(order.indexOf('red')).toBeLessThan(order.indexOf('green'));
        expect(order.at(-1)).toBe('zero');
        if (health < 0) expect(geometry.white).toBeNull();
      }
    });

    it(`${orientation}: negative settled red is explicit and maps final health to zero`, () => {
      const prepared = scale(-60, 35, 50, orientation);
      const state = { health: -13, red: { from: -13, to: 0 } };
      const geometry = calculateHealthBarGeometry(prepared, 'left', state, orientation, 256);
      expect(geometry.red).toEqual(healthBarIntervalRectangle(prepared, { from: -13, to: 0 }, orientation, 256));
      expect(geometry.white).toBeNull();
      expect(geometry.green).toBeNull();
      const props = { scale: prepared, orientation, axisLength: 256, side: 'left' as const, label: 'A' };
      const final = renderToStaticMarkup(createElement(HealthBar, { ...props, state }));
      expect(final).toContain('data-health-layer="red"');
      expect(final).not.toContain('data-health-layer="white"');
      expect(final).not.toContain('data-health-layer="green"');
      for (const health of [-13, 0]) {
        const uncoloured = renderToStaticMarkup(createElement(HealthBar, { ...props, state: { health } }));
        expect(uncoloured).not.toContain('data-health-layer="red"');
        expect(uncoloured).not.toContain('data-health-layer="white"');
        expect(uncoloured).toContain('data-health-marker="zero"');
      }
    });

    it(`${orientation}: pair shares scale, inner length and aligned legend positions`, () => {
      const prepared = scale(-300, 35, 50, orientation);
      const tree = HealthBarPair({ scale: prepared, orientation, axisLength: 256,
        left: { health: 25 }, right: { health: 30 }, leftLabel: 'A', rightLabel: 'B' });
      const children = elements(tree).filter((node) => node.type === HealthBar || node.type === HealthBarLegend);
      expect(children.filter((node) => node.type === HealthBar).map((node) => node.props.side)).toEqual(['left', 'right']);
      expect(children.filter((node) => node.type === HealthBarLegend)).toHaveLength(1);
      for (const child of children) {
        expect(child.props.scale).toBe(prepared);
        expect(child.props.axisLength).toBe(256);
      }
      const legend = HealthBarLegend({ scale: prepared, orientation, axisLength: 256 });
      const labels = elements(legend).filter((node) => node.props['data-health-tick'] !== undefined);
      expect(labels.map((node) => node.props['data-health-tick'])).toEqual(calculateHealthBarLegend(prepared, { axisLength: 256, orientation }).map((tick) => tick.value));
      for (const node of labels) {
        expect(orientation === 'desktop' ? node.props.style.top : node.props.style.left)
          .toBe(healthBarValuePosition(prepared, node.props['data-health-tick'], orientation, 256));
      }
      const unknown = renderToStaticMarkup(createElement(HealthBar, { scale: scale(0, null, null), side: 'left', state: { health: -1 }, orientation, axisLength: 256, label: 'A' }));
      expect(unknown).toContain('maximum unknown');
      expect(unknown).not.toContain('data-health-marker="cap"');
      expect(unknown).not.toContain('data-health-marker="compression"');
      expect(unknown).not.toContain('data-health-layer="white"');
      expect(unknown).toContain('data-health-marker="zero"');
    });
  }
});

describe('last-turn marker geometry and rendering', () => {
  it.each(['desktop', 'mobile'] as const)('%s places the marker beyond equal white health and keeps it inside both ends', orientation => {
    const prepared = scale(-60, 35, 50, orientation), axisLength = 320;
    const geometry = calculateHealthBarGeometry(prepared, 'left', { health: 25, previous: 25 }, orientation, axisLength);
    const marker = geometry.previous!, position = healthBarValuePosition(prepared, 25, orientation, axisLength)!;
    if (orientation === 'desktop') {
      expect([marker.width, marker.height]).toEqual([24, 3]);
      expect(marker.top + marker.height).toBeCloseTo(position);
    } else {
      expect([marker.width, marker.height]).toEqual([2, 10]); expect(marker.left).toBe(position);
    }
    for (const previous of [prepared.domainMin, 0, prepared.domainMax]) {
      const box = calculateHealthBarGeometry(prepared, 'left', { health: 25, previous }, orientation, axisLength).previous!;
      const start = orientation === 'desktop' ? box.top : box.left;
      const size = orientation === 'desktop' ? box.height : box.width;
      expect(start).toBeGreaterThanOrEqual(2); expect(start + size).toBeLessThanOrEqual(axisLength + 2);
    }
    const tiny = calculateHealthBarGeometry(prepared, 'left', { health: 25, previous: 25 }, orientation, 0).previous!;
    expect(Object.values(tiny).every(Number.isFinite)).toBe(true);
    expect(orientation === 'desktop' ? tiny.height : tiny.width).toBe(0);
    expect(calculateHealthBarGeometry(prepared, 'left', { health: 25 }, orientation, axisLength).previous).toBeNull();
  });

  it('renders previous above colors, below outcomes and zero, and describes its value', () => {
    const prepared = scale();
    const outcome = prepareHealthBarOutcome(identity, { isTerminal: true, winnerPlayerId: 'a', resultReason: 'decisive' })!.left;
    const tree = HealthBar({ scale: prepared, orientation: 'desktop', axisLength: 320, side: 'left', label: 'A',
      state: { health: 25, previous: 30, red: { from: -10, to: 0 }, green: { from: -10, to: 25 } }, outcome });
    const order = elements(tree).map(node => node.props['data-health-layer'] ?? node.props['data-health-marker'] ??
      (node.props['data-health-outcome'] ? 'outcome' : undefined)).filter(Boolean);
    expect(order.indexOf('previous')).toBeGreaterThan(order.indexOf('green'));
    expect(order.indexOf('previous')).toBeLessThan(order.indexOf('outcome')); expect(order.at(-1)).toBe('zero');
    expect(tree.props['aria-label']).toContain('last turn 30');
  });
});
