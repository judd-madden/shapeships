/**
 * Action Panel Frame
 * Container for action panels with debug display
 */

import type { ReactNode } from 'react';
import type { SpeciesId } from '../../../components/ui/primitives/buttons/SpeciesCardButton';
import { ACTION_PANEL_DISPLAY_NAMES } from './ActionPanelRegistry';
import type { ActionPanelViewModel, GameSessionActions } from '../../client/useGameSession';
import { HumanShipCataloguePanel } from './panels/catalogue/human/HumanShipCataloguePanel';
import { XeniteShipCataloguePanel } from './panels/catalogue/xenite/XeniteShipCataloguePanel';
import { CentaurShipCataloguePanel } from './panels/catalogue/centaur/CentaurShipCataloguePanel';
import {
  ANCIENT_CATALOGUE_CANVAS_BY_LAYOUT,
  ANCIENT_ENERGY_HEADER_POSITION_BY_LAYOUT,
  AncientShipCataloguePanel,
} from './panels/catalogue/ancient/AncientShipCataloguePanel';
import { AncientEnergyDisplay } from './panels/catalogue/ancient/AncientEnergyDisplay';
import { MenuActionPanel } from './panels/MenuActionPanel';
import { isShipPowersButtonShown } from '../shipPowers/shipPowersLayout';
import { EndOfGameActionPanel } from './panels/EndOfGameActionPanel';
import { getShipChoicePanelSpec } from './panels/ShipChoiceRegistry';
import { ShipChoicesPanel } from './panels/ShipChoicesPanel';
import { LargeStyleChoicePanel } from './panels/LargeStyleChoicePanel';
import { FrigateDrawingPanel } from './panels/FrigateDrawingPanel';
import { QuantumMysticDrawingPanel } from './panels/QuantumMysticDrawingPanel';
import { EvolverDrawingPanel } from './panels/EvolverDrawingPanel';
import { HealthResolutionPanel } from './panels/HealthResolutionPanel';
import { ActionPanelScrollArea } from './primitives/ActionPanelScrollArea';
import { useLaptopCatalogueLayout, useLongCatalogueLayout } from './useLongCatalogueLayout';
import { DesktopScaledCatalogueCanvas } from './panels/catalogue/shared/DesktopScaledCatalogueCanvas';
import { CubeDiceChoicePanel } from './panels/CubeDiceChoicePanel';

interface ActionPanelFrameProps {
  vm: ActionPanelViewModel;
  actions: GameSessionActions;
  isGameStatsOpen?: boolean;
  canViewGameStats?: boolean;
  onOpenGameStats?: () => void;
  onToggleGameStats?: () => void;
  isPostgameMissionOpen?: boolean;
  missionSucceeded?: boolean;
  showPostgameChallengeAction?: boolean;
  onTogglePostgameChallenge?: () => void;
  soundEnabled: boolean;
  fastModeEnabled: boolean;
  onSoundEnabledChange: (checked: boolean) => void;
  onFastModeEnabledChange: (checked: boolean) => void;
  onReturnToMainMenu: () => void;
  showChallengeAction?: boolean;
  onOpenChallenge?: () => void;
  onOpenShipPowers?: () => void;
  simulacrumSpecies?: SpeciesId;
  siphonInspectionOpen?: boolean;
  onOpenSiphonInspection?: () => void;
  onCloseSiphonInspection?: () => void;
}

const ANCIENT_ACTIONS_VERTICAL_GAP_PX = 20;
const ANCIENT_ENERGY_ROW_HEIGHT_PX = 26;

export function ActionPanelFrame({
  vm,
  actions,
  isGameStatsOpen = false,
  canViewGameStats = false,
  onOpenGameStats,
  onToggleGameStats,
  isPostgameMissionOpen = false,
  missionSucceeded = false,
  showPostgameChallengeAction = false,
  onTogglePostgameChallenge,
  soundEnabled,
  fastModeEnabled,
  onSoundEnabledChange,
  onFastModeEnabledChange,
  onReturnToMainMenu,
  showChallengeAction = false,
  onOpenChallenge,
  onOpenShipPowers,
  simulacrumSpecies = 'human',
  siphonInspectionOpen = false,
  onOpenSiphonInspection,
  onCloseSiphonInspection,
}: ActionPanelFrameProps) {
  const displayName = ACTION_PANEL_DISPLAY_NAMES[vm.activePanelId];
  const healthResolutionOverlay = vm.healthResolutionOverlay;
  const hoverDisabled = Boolean(healthResolutionOverlay);
  const phaseLocalFamilySwitch = vm.phaseLocalFamilySwitch;
  const isLaptopCatalogueLayout = useLaptopCatalogueLayout();
  const isLongCatalogueLayout = useLongCatalogueLayout();
  const catalogueLayout = isLongCatalogueLayout ? 'long' : 'standard';
  const laptopCatalogueCanvas = ANCIENT_CATALOGUE_CANVAS_BY_LAYOUT.long;

  function renderWithOverlay(content: ReactNode) {
    return (
      <div className="relative size-full">
        <div className="size-full">{content}</div>
        {healthResolutionOverlay ? (
          <div className="absolute inset-0 z-[70]">
            <HealthResolutionPanel
              key={healthResolutionOverlay.presentationKey}
              vm={healthResolutionOverlay}
            />
          </div>
        ) : null}
      </div>
    );
  }

  function renderAncientChargeEnergyOverlay(): ReactNode {
    const declarationVm = vm.ancientChargeDeclaration;
    if (
      vm.activePanelId !== 'ap.battle.charges.ancient' ||
      declarationVm == null
    ) {
      return null;
    }

    const layout = isLaptopCatalogueLayout ? 'long' : catalogueLayout;
    const canvas = ANCIENT_CATALOGUE_CANVAS_BY_LAYOUT[layout];
    const position = ANCIENT_ENERGY_HEADER_POSITION_BY_LAYOUT[layout];
    const energyHeader = (
      <div
        className="relative"
        style={{ width: `${canvas.width}px`, height: `${canvas.height}px` }}
      >
        <div
          className="absolute"
          style={{ left: position.x, top: position.y }}
        >
          <AncientEnergyDisplay
            mode="active"
            pool={declarationVm.provisionalEnergy}
            capacity={declarationVm.provisionalEnergyCapacity}
          />
        </div>
      </div>
    );

    return (
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 z-10"
        style={{ top: `${ANCIENT_ACTIONS_VERTICAL_GAP_PX}px` }}
      >
        {isLaptopCatalogueLayout ? (
          <DesktopScaledCatalogueCanvas {...ANCIENT_CATALOGUE_CANVAS_BY_LAYOUT.long}>
            {energyHeader}
          </DesktopScaledCatalogueCanvas>
        ) : (
          <div
            className="mx-auto"
            style={{ width: `${canvas.width}px`, height: `${canvas.height}px` }}
          >
            {energyHeader}
          </div>
        )}
      </div>
    );
  }

  function renderPhaseLocalFamilySwitch(): ReactNode {
    if (!phaseLocalFamilySwitch || phaseLocalFamilySwitch.availableFamilies.length < 2) {
      return null;
    }

    const entries = phaseLocalFamilySwitch.availableFamilies.map((family) => ({
      family,
      label:
        family === 'evolver'
          ? 'Evolver'
          : family === 'quantum_mystic'
            ? 'Quantum Mystic'
            : 'Frigate',
      selected: phaseLocalFamilySwitch.activeFamily === family,
      onClick: () => actions.onSelectBuildDrawingFamily?.(family),
    }));

    return (
      <div className="inline-flex items-center gap-[12px] rounded-[10px] bg-[var(--shapeships-grey-90)] p-[4px]">
        {entries.map((entry) => (
          <button
            key={entry.family}
            type="button"
            className="min-w-[132px] rounded-[8px] px-[20px] py-[10px] disabled:opacity-50"
            style={{ backgroundColor: entry.selected ? 'var(--shapeships-grey-70)' : 'var(--shapeships-grey-90)' }}
            onClick={entry.onClick}
          >
            <p
              className="font-bold leading-[normal] text-[18px] text-nowrap text-white"
            >
              {entry.label}
            </p>
          </button>
        ))}
      </div>
    );
  }

  // TODO (PASS 2+): Replace this if/else panel selection with a mapping object
  // (ActionPanelId -> component) once multiple panels are implemented.

  // Render the appropriate panel based on activePanelId
  if (vm.activePanelId === 'ap.catalog.ships.human') {
    if (isLaptopCatalogueLayout) {
      return renderWithOverlay(
        <ActionPanelScrollArea horizontalOverflow="auto">
          <DesktopScaledCatalogueCanvas {...laptopCatalogueCanvas}>
            <HumanShipCataloguePanel
              actions={actions}
              buildCatalogue={vm.buildCatalogue}
              frame="bare"
              catalogueLayout="long"
              hoverDisabled={hoverDisabled}
            />
          </DesktopScaledCatalogueCanvas>
        </ActionPanelScrollArea>
      );
    }

    return renderWithOverlay(
      <div className="size-full">
        <HumanShipCataloguePanel
          actions={actions}
          buildCatalogue={vm.buildCatalogue}
          catalogueLayout={catalogueLayout}
          hoverDisabled={hoverDisabled}
        />
      </div>
    );
  }

  if (vm.activePanelId === 'ap.catalog.ships.xenite') {
    if (isLaptopCatalogueLayout) {
      return renderWithOverlay(
        <ActionPanelScrollArea horizontalOverflow="auto">
          <DesktopScaledCatalogueCanvas {...laptopCatalogueCanvas}>
            <XeniteShipCataloguePanel
              actions={actions}
              buildCatalogue={vm.buildCatalogue}
              frame="bare"
              catalogueLayout="long"
              hoverDisabled={hoverDisabled}
            />
          </DesktopScaledCatalogueCanvas>
        </ActionPanelScrollArea>
      );
    }

    return renderWithOverlay(
      <div className="size-full">
        <XeniteShipCataloguePanel
          actions={actions}
          buildCatalogue={vm.buildCatalogue}
          catalogueLayout={catalogueLayout}
          hoverDisabled={hoverDisabled}
        />
      </div>
    );
  }

  if (vm.activePanelId === 'ap.catalog.ships.centaur') {
    if (isLaptopCatalogueLayout) {
      return renderWithOverlay(
        <ActionPanelScrollArea horizontalOverflow="auto">
          <DesktopScaledCatalogueCanvas {...laptopCatalogueCanvas}>
            <CentaurShipCataloguePanel
              actions={actions}
              buildCatalogue={vm.buildCatalogue}
              frame="bare"
              catalogueLayout="long"
              hoverDisabled={hoverDisabled}
            />
          </DesktopScaledCatalogueCanvas>
        </ActionPanelScrollArea>
      );
    }

    return renderWithOverlay(
      <div className="size-full">
        <CentaurShipCataloguePanel
          actions={actions}
          buildCatalogue={vm.buildCatalogue}
          catalogueLayout={catalogueLayout}
          hoverDisabled={hoverDisabled}
        />
      </div>
    );
  }

  if (
    vm.activePanelId === 'ap.catalog.ships.ancient' ||
    vm.activePanelId === 'ap.battle.solar_powers.ancient'
  ) {
    const declarationVm = vm.ancientChargeDeclaration;
    const isDeclaration =
      vm.menu.phaseKey === 'battle.charge_declaration' &&
      declarationVm?.stage === 'powers';
    const declarationBlocked =
      declarationVm?.attemptUnresolved === true ||
      declarationVm?.rejectionRecoveryPending === true;
    if (isLaptopCatalogueLayout) {
      return renderWithOverlay(
        <ActionPanelScrollArea horizontalOverflow="auto">
          <DesktopScaledCatalogueCanvas {...laptopCatalogueCanvas}>
            <AncientShipCataloguePanel
              actions={actions}
              buildCatalogue={vm.buildCatalogue}
              frame="bare"
              catalogueLayout="long"
              hoverDisabled={hoverDisabled}
              simulacrumSpecies={simulacrumSpecies}
              siphonInspectionOpen={siphonInspectionOpen}
              onOpenSiphonInspection={onOpenSiphonInspection}
              onCloseSiphonInspection={onCloseSiphonInspection}
              interactionDisabled={isDeclaration}
              presentation={isDeclaration ? 'declaration' : 'reference'}
              catalogueEnergy={vm.ancientCatalogueEnergy}
              declarationEnergy={declarationVm?.provisionalEnergy}
              declarationEnergyCapacity={declarationVm?.provisionalEnergyCapacity}
              declarationStage={declarationVm?.stage}
              canCastManualSolarPowerById={declarationVm?.canCastManualSolarPowerById}
              solarHoverValuesById={declarationVm?.solarHoverValuesById}
              selectorMode={declarationVm?.selectorMode}
              siphonSelector={declarationVm?.siphonSelector}
              simulacrumSelector={declarationVm?.simulacrumSelector}
              blackHoleSelector={declarationVm?.blackHoleSelector}
              autocastEnabled={declarationVm?.autocastEnabled ?? vm.ancientAutocastEnabled}
              autocastDisabled={declarationBlocked}
              declarationBlocked={declarationBlocked}
            />
          </DesktopScaledCatalogueCanvas>
        </ActionPanelScrollArea>
      );
    }

    return renderWithOverlay(
      <div className="size-full">
        <AncientShipCataloguePanel
          actions={actions}
          buildCatalogue={vm.buildCatalogue}
          catalogueLayout={catalogueLayout}
          hoverDisabled={hoverDisabled}
          simulacrumSpecies={simulacrumSpecies}
          siphonInspectionOpen={siphonInspectionOpen}
          onOpenSiphonInspection={onOpenSiphonInspection}
          onCloseSiphonInspection={onCloseSiphonInspection}
          interactionDisabled={isDeclaration}
          presentation={isDeclaration ? 'declaration' : 'reference'}
          catalogueEnergy={vm.ancientCatalogueEnergy}
          declarationEnergy={declarationVm?.provisionalEnergy}
          declarationEnergyCapacity={declarationVm?.provisionalEnergyCapacity}
          declarationStage={declarationVm?.stage}
          canCastManualSolarPowerById={declarationVm?.canCastManualSolarPowerById}
          solarHoverValuesById={declarationVm?.solarHoverValuesById}
          selectorMode={declarationVm?.selectorMode}
          siphonSelector={declarationVm?.siphonSelector}
          simulacrumSelector={declarationVm?.simulacrumSelector}
          blackHoleSelector={declarationVm?.blackHoleSelector}
          autocastEnabled={declarationVm?.autocastEnabled ?? vm.ancientAutocastEnabled}
          autocastDisabled={declarationBlocked}
          declarationBlocked={declarationBlocked}
        />
      </div>
    );
  }

  if (vm.activePanelId === 'ap.menu.root') {
    return (
      <div className="size-full">
        <MenuActionPanel
          title={vm.menu.title}
          subtitle={vm.menu.subtitle}
          isSpectator={vm.menu.isSpectator}
          showShipPowers={isShipPowersButtonShown(vm.menu.phaseKey)}
          canOpenShipPowers={vm.menu.shipPowersSpecies != null && onOpenShipPowers != null}
          onOpenShipPowers={onOpenShipPowers}
          canOfferDraw={vm.menu.canOfferDraw}
          canResign={vm.menu.canResign}
          canAbortGame={vm.menu.canAbortGame === true}
          onOfferDraw={actions.onOfferDraw}
          onResignGame={actions.onResignGame}
          onAbortGame={onReturnToMainMenu}
          onReturnToMainMenu={onReturnToMainMenu}
          showChallengeAction={showChallengeAction}
          onOpenChallenge={onOpenChallenge}
          soundEnabled={soundEnabled}
          fastModeEnabled={fastModeEnabled}
          onSoundEnabledChange={onSoundEnabledChange}
          onFastModeEnabledChange={onFastModeEnabledChange}
        />
      </div>
    );
  }

  if (vm.activePanelId === 'ap.idle.blank') {
    return renderWithOverlay(<div className="size-full" />);
  }

  if (vm.activePanelId === 'ap.end_of_game.result') {
    // Task 2: Safe fallback if endOfGame is missing
    const endOfGame = vm.endOfGame ?? {
      bannerText: 'Game Over',
      bannerBgCssVar: 'var(--shapeships-grey-50)',
      metaLeftText: '',
      metaRightText: '',
      rematchHelperText: 'Link will be posted in chat',
    };

    return renderWithOverlay(
      <div className="size-full">
        <EndOfGameActionPanel
          bannerText={endOfGame.bannerText}
          bannerBgCssVar={endOfGame.bannerBgCssVar}
          metaLeftText={endOfGame.metaLeftText}
          metaRightText={endOfGame.metaRightText}
          rematchHelperText={endOfGame.rematchHelperText}
          isGameStatsOpen={isGameStatsOpen}
          canViewGameStats={canViewGameStats}
          onOpenGameStats={onOpenGameStats}
          onToggleGameStats={onToggleGameStats}
          isPostgameMissionOpen={isPostgameMissionOpen}
          missionSucceeded={missionSucceeded}
          showChallengeAction={showPostgameChallengeAction}
          onToggleChallenge={onTogglePostgameChallenge}
          onReturnToMainMenu={onReturnToMainMenu}
          onRematch={actions.onRematch}
          onDownloadBattleLog={actions.onDownloadBattleLog}
        />
      </div>
    );
  }

  // ============================================================================
  // SPECIAL DRAWING PANELS (explicit routing before registry)
  // ============================================================================

  if (vm.activePanelId === 'ap.build.drawing.human') {
    return renderWithOverlay(
      <div className="size-full flex flex-col items-center gap-[20px] pt-[16px]">
        {renderPhaseLocalFamilySwitch()}
        <div className="relative flex w-full justify-center">
          <div className="w-fit">
            <FrigateDrawingPanel
              frigateCount={vm.frigateDrawing?.frigateCount ?? 0}
              selectedTriggers={vm.frigateDrawing?.selectedTriggers ?? []}
              onSelectTrigger={actions.onSelectFrigateTrigger}
            />
          </div>
          <div className="absolute top-[20px] right-[50px] text-[var(--shapeships-pastel-red)]">^ Return to Drawing</div>
        </div>
      </div>
    );
  }

  if (vm.activePanelId === 'ap.build.drawing.xenite') {
    return renderWithOverlay(
      <div className="size-full flex flex-col items-center gap-[20px] pt-[16px]">
        {renderPhaseLocalFamilySwitch()}
        <div className="relative flex w-full justify-center">
          <div className="w-fit">
            <EvolverDrawingPanel
              rows={vm.evolverDrawing?.rows ?? []}
              onSelectChoice={actions.onSelectEvolverChoice}
            />
          </div>
          <div className="absolute top-[20px] right-[50px] text-[var(--shapeships-pastel-red)]">^ Return to Drawing</div>
        </div>
      </div>
    );
  }

  if (vm.activePanelId === 'ap.build.drawing.ancient') {
    return renderWithOverlay(
      <div className="size-full flex flex-col items-center gap-[20px] pt-[16px]">
        {renderPhaseLocalFamilySwitch()}
        <div className="relative flex w-full justify-center">
          <div className="w-fit">
            <QuantumMysticDrawingPanel
              quantumMysticCount={vm.quantumMysticDrawing?.quantumMysticCount ?? 0}
              selectedNumbers={vm.quantumMysticDrawing?.selectedNumbers ?? []}
              onSelectNumber={actions.onSelectQuantumMysticNumber}
            />
          </div>
          <div className="absolute top-[20px] right-[50px] text-[var(--shapeships-pastel-red)]">^ Return to Drawing</div>
        </div>
      </div>
    );
  }

  if (vm.activePanelId === 'ap.build.dice_roll.cube') {
    if (!vm.cubeDiceChoice) {
      return renderWithOverlay(
        <div className="size-full flex items-center justify-center">
          <p className="text-[var(--shapeships-grey-50)] text-[18px]">
            No actions available.
          </p>
        </div>
      );
    }

    return renderWithOverlay(
      <ActionPanelScrollArea>
        <CubeDiceChoicePanel
          vm={vm.cubeDiceChoice}
          onSelectChoice={actions.onSelectShipChoiceForInstance}
        />
      </ActionPanelScrollArea>
    );
  }

  // ============================================================================
  // SHIP CHOICE PANELS (from ShipChoiceRegistry)
  // ============================================================================

  const shipChoiceSpec = getShipChoicePanelSpec(vm.activePanelId);

  if (shipChoiceSpec) {
    // --------------------------------------------------------------------------
    // KIND: BUTTONS (ShipChoicesPanel with groups from VM)
    // --------------------------------------------------------------------------
    if (shipChoiceSpec.kind === 'buttons') {
      const isAncientChargePanel = vm.activePanelId === 'ap.battle.charges.ancient';
      const ancientChargeContentSpacing = isAncientChargePanel
        ? {
            paddingTop: `${
              ANCIENT_ENERGY_ROW_HEIGHT_PX + ANCIENT_ACTIONS_VERTICAL_GAP_PX
            }px`,
          }
        : undefined;

      // If no groups available, show "No actions available"
      if (!vm.shipChoices?.groups || vm.shipChoices.groups.length === 0) {
        return renderWithOverlay(
          <div className="relative size-full">
            <div
              className="size-full flex flex-col items-center justify-center gap-[20px]"
              style={ancientChargeContentSpacing}
            >
              {renderPhaseLocalFamilySwitch()}
              <p className="text-[var(--shapeships-grey-50)] text-[18px]">
                No actions available.
              </p>
            </div>
            {renderAncientChargeEnergyOverlay()}
          </div>
        );
      }

      // Render ShipChoicesPanel with derived groups from VM
      return renderWithOverlay(
        <div className="relative size-full">
          <ActionPanelScrollArea>
            <div
              className="flex min-h-full flex-col items-center gap-[20px]"
              style={ancientChargeContentSpacing}
            >
              {renderPhaseLocalFamilySwitch()}
              <ShipChoicesPanel
                groups={vm.shipChoices.groups}
                selectedChoiceIdBySourceInstanceId={vm.shipChoices.selectedChoiceIdBySourceInstanceId}
                centaurChargeTabs={vm.shipChoices.centaurChargeTabs}
                onSelectChoiceForInstance={actions.onSelectShipChoiceForInstance}
                onSelectCentaurChargeSubTab={actions.onSelectCentaurChargeSubTab}
              />
            </div>
          </ActionPanelScrollArea>
          {renderAncientChargeEnergyOverlay()}
        </div>
      );
    }

    // --------------------------------------------------------------------------
    // KIND: LARGE (LargeStyleChoicePanel)
    // --------------------------------------------------------------------------
    if (shipChoiceSpec.kind === 'large') {
      return renderWithOverlay(
        <ActionPanelScrollArea>
          <div className="flex min-h-full w-full flex-col items-center justify-center gap-[20px]">
            {renderPhaseLocalFamilySwitch()}
            <LargeStyleChoicePanel
              shipDefId={shipChoiceSpec.shipDefId}
              title={vm.largeChoicePanel?.title ?? shipChoiceSpec.title}
              instruction={vm.largeChoicePanel?.instruction ?? shipChoiceSpec.instruction}
              helpText={shipChoiceSpec.helpText}
              className="w-auto h-auto"
            />
          </div>
        </ActionPanelScrollArea>
      );
    }

    // --------------------------------------------------------------------------
    // KIND: PLACEHOLDER
    // --------------------------------------------------------------------------
    if (shipChoiceSpec.kind === 'placeholder') {
      return renderWithOverlay(
        <ActionPanelScrollArea>
          <div className="size-full flex flex-col items-center justify-center gap-4">
            <p className="text-white text-[18px] font-bold">
              {shipChoiceSpec.title}
            </p>
            <p className="text-[var(--shapeships-grey-50)] text-[16px] text-center max-w-[600px]">
              {shipChoiceSpec.message}
            </p>
          </div>
        </ActionPanelScrollArea>
      );
    }
  }

  // ============================================================================
  // FALLBACK DEBUG DISPLAY
  // ============================================================================

  // Fallback debug display for panels not yet implemented
  return renderWithOverlay(
    <div className="size-full flex flex-col items-center justify-center p-6">
      {/* Debug info */}
      <p className="text-white text-sm font-bold mb-2">
        AP: {displayName}
      </p>
      
      {/* Placeholder message */}
      <p className="text-[var(--shapeships-grey-50)] text-base text-center">
        (Panel content will be implemented in next pass)
      </p>
    </div>
  );
}
