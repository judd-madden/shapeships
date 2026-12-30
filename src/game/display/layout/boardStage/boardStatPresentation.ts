import type {
  BoardStatBreakdownRowVm,
  ThisTurnMetricPairVm,
  ThisTurnMetricVm,
  ThisTurnPresentationVm,
} from '../../../client/gameSession/types';

export type BoardStatMetricTone = 'damage' | 'healing';

export interface BoardStatHoverSectionVm {
  kind: 'this_turn_estimate' | 'this_turn' | 'last_turn' | 'final_turn';
  heading: 'THIS TURN' | 'LAST TURN' | 'FINAL TURN';
  showEstimateQualifier: boolean;
  estimateQualifierText?: 'AUTOCAST ESTIMATE';
  estimateNoteText?: 'Might not Autocast';
  totalText: string;
  rows: BoardStatBreakdownRowVm[];
}

export interface BoardCombatColumnVm {
  label: string;
  tone: BoardStatMetricTone;
  totalText: string;
  section: BoardStatHoverSectionVm | null;
  unavailableText?: 'Concealed' | 'Breakdown unavailable';
}

export interface BoardCombatBreakdownVm {
  heading: BoardStatHoverSectionVm['heading'];
  damage: BoardCombatColumnVm;
  healing: BoardCombatColumnVm;
}

export function getBoardCombatHeadingPresentation(card: BoardCombatBreakdownVm): {
  heading: BoardCombatBreakdownVm['heading'];
  qualifier: 'ESTIMATE' | null;
} {
  return {
    heading: card.heading,
    qualifier: card.heading === 'THIS TURN' &&
      (card.damage.section?.showEstimateQualifier || card.healing.section?.showEstimateQualifier)
      ? 'ESTIMATE' : null,
  };
}

/** Damage fields remain damage dealt; only their presentation side changes. */
export function getAffectedHealthMetrics(
  presentation: ThisTurnPresentationVm | null,
  side: 'my' | 'opponent',
) {
  return {
    damage: (side === 'my' ? presentation?.opponent : presentation?.me)?.damage,
    healing: (side === 'my' ? presentation?.me : presentation?.opponent)?.healing,
  };
}

export function buildCurrentBoardCombatBreakdown(args: {
  presentation: ThisTurnPresentationVm | null;
  side: 'my' | 'opponent';
  damageLabel: string;
  healingLabel: string;
}): BoardCombatBreakdownVm {
  const metrics = getAffectedHealthMetrics(args.presentation, args.side);
  const column = (tone: BoardStatMetricTone, label: string): BoardCombatColumnVm => {
    const current = metrics[tone]?.current;
    // Do not include the separate last slot in a current-only inspection.
    const section = current ? buildBoardStatHoverSections({
      current,
      last: { state: 'unavailable', turnNumber: 0 },
    })[0] ?? null : null;
    return {
      label,
      tone,
      totalText: section?.totalText ?? formatBoardStatMetric(current, 'current'),
      section,
      ...(!section ? {
        unavailableText: current?.state === 'concealed'
          ? 'Concealed' as const : 'Breakdown unavailable' as const,
      } : {}),
    };
  };
  const damage = column('damage', args.damageLabel);
  const healing = column('healing', args.healingLabel);
  return {
    heading: damage.section?.heading === 'FINAL TURN' || healing.section?.heading === 'FINAL TURN'
      ? 'FINAL TURN' : 'THIS TURN',
    damage,
    healing,
  };
}

export interface BoardStatHoverRect {
  left: number;
  right: number;
  top: number;
  height: number;
}

export interface BoardStatHoverLayout {
  left: number;
  top: number;
  placement: 'left' | 'right';
  tailOffset: number;
}

const VIEWPORT_PADDING_PX = 12;
const SIDE_OFFSET_PX = 14;
const MIN_TAIL_INSET_PX = 18;

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function isAvailableMetric(
  metric: ThisTurnMetricVm | null | undefined,
): metric is Extract<ThisTurnMetricVm, { state: 'zero' | 'value' }> {
  return metric?.state === 'zero' || metric?.state === 'value';
}

function isAvailableLastMetric(
  metric: ThisTurnMetricVm | null | undefined,
): metric is Extract<ThisTurnMetricVm, { state: 'zero' | 'value' }> {
  return isAvailableMetric(metric) && metric.turnNumber > 0;
}

export function formatBoardStatMetric(
  metric: ThisTurnMetricVm | null | undefined,
  slot: 'current' | 'last',
): string {
  if (!metric || (slot === 'last' && metric.turnNumber <= 0)) {
    return '0';
  }

  switch (metric.state) {
    case 'concealed':
      return slot === 'current' ? '?' : '0';
    case 'pending':
    case 'unavailable':
      return '0';
    case 'zero':
    case 'value':
      return `${metric.total}${
        slot === 'current' && metric.chargeDeclarationUncertain ? '?' : ''
      }`;
  }
}

export function buildBoardStatHoverSections(
  pair: ThisTurnMetricPairVm | null | undefined,
): BoardStatHoverSectionVm[] {
  if (!pair) {
    return [];
  }

  const current = pair.current;
  const sections: BoardStatHoverSectionVm[] = [];
  if (isAvailableMetric(current) && current.source === 'final_actual') {
    sections.push({
      kind: 'final_turn',
      heading: 'FINAL TURN',
      showEstimateQualifier: false,
      totalText: String(current.total),
      rows: current.rows,
    });
  } else if (isAvailableMetric(current)) {
    const isEstimate =
      current.source === 'estimated' ||
      current.source === 'turn_start_baseline' ||
      current.source === 'privacy_frozen';
    sections.push({
      kind: isEstimate ? 'this_turn_estimate' : 'this_turn',
      heading: 'THIS TURN',
      showEstimateQualifier: isEstimate,
      ...(isEstimate && current.estimateMode === 'with_autocast'
        ? {
            estimateQualifierText: 'AUTOCAST ESTIMATE' as const,
            ...(current.otherSolarPowersPossible
              ? { estimateNoteText: 'Might not Autocast' as const }
              : {}),
          }
        : {}),
      totalText: `${isEstimate ? '~' : ''}${current.total}${
        current.chargeDeclarationUncertain ? '?' : ''
      }`,
      rows: current.rows,
    });
  }

  if (isAvailableLastMetric(pair.last)) {
    sections.push({
      kind: 'last_turn',
      heading: 'LAST TURN',
      showEstimateQualifier: false,
      totalText: String(pair.last.total),
      rows: pair.last.rows,
    });
  }

  return sections;
}

export function formatBoardMetricBreakdownAmount(
  row: BoardStatBreakdownRowVm,
): string {
  return row.rowKind === 'adjustment'
    ? row.amountText
    : String(Math.abs(row.amount));
}

export function calculateBoardStatHoverLayout(args: {
  anchorRect: BoardStatHoverRect;
  cardWidth: number;
  cardHeight: number;
  viewportWidth: number;
  viewportHeight: number;
  preferredPlacement: 'left' | 'right';
}): BoardStatHoverLayout {
  const {
    anchorRect,
    cardWidth,
    cardHeight,
    viewportWidth,
    viewportHeight,
    preferredPlacement,
  } = args;
  const leftSpace = anchorRect.left - SIDE_OFFSET_PX - VIEWPORT_PADDING_PX;
  const rightSpace = viewportWidth - VIEWPORT_PADDING_PX - anchorRect.right - SIDE_OFFSET_PX;
  const preferredFits = preferredPlacement === 'left'
    ? leftSpace >= cardWidth
    : rightSpace >= cardWidth;
  const oppositeFits = preferredPlacement === 'left'
    ? rightSpace >= cardWidth
    : leftSpace >= cardWidth;
  const placement = preferredFits
    ? preferredPlacement
    : oppositeFits
      ? preferredPlacement === 'left' ? 'right' : 'left'
      : leftSpace >= rightSpace ? 'left' : 'right';
  const desiredLeft = placement === 'left'
    ? anchorRect.left - SIDE_OFFSET_PX - cardWidth
    : anchorRect.right + SIDE_OFFSET_PX;
  const maxLeft = Math.max(
    VIEWPORT_PADDING_PX,
    viewportWidth - VIEWPORT_PADDING_PX - cardWidth,
  );
  const left = clamp(desiredLeft, VIEWPORT_PADDING_PX, maxLeft);
  const anchorCenterY = anchorRect.top + (anchorRect.height / 2);
  const desiredTop = anchorCenterY - (cardHeight / 2);
  const maxTop = Math.max(
    VIEWPORT_PADDING_PX,
    viewportHeight - VIEWPORT_PADDING_PX - cardHeight,
  );
  const top = clamp(desiredTop, VIEWPORT_PADDING_PX, maxTop);
  const tailMax = Math.max(MIN_TAIL_INSET_PX, cardHeight - MIN_TAIL_INSET_PX);
  const tailOffset = clamp(
    anchorCenterY - top,
    MIN_TAIL_INSET_PX,
    tailMax,
  );

  return { left, top, placement, tailOffset };
}
