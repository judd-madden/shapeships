/**
 * 25.1b extraction fixtures: captured from the pre-extraction GET at fixed nowMs.
 * Later passes intentionally changing the view must regenerate these expectations.
 * To regenerate offline, set PHASE25_PRINT_VIEW_FIXTURES=1 and run
 * game_state_view_parity_test.ts with --allow-env --allow-read and no network permission;
 * copy its EXTRACTED_FIXTURES JSON into this constant, retaining the original inputs.
 * Ordinary tests never regenerate expectations. All data is synthetic.
 */
export const extractionFixtures: Array<{ name: string; state: any; viewer: string; nowMs: number; json: string }> = [
  {
    "name": "8-ship-drawing-p1",
    "state": {
      "gameId": "perf-representative-drawing",
      "status": "active",
      "stateRevision": 12,
      "players": [
        {
          "id": "p1",
          "name": "One",
          "role": "player",
          "faction": "xenite",
          "health": 20,
          "lines": 60,
          "joiningLines": 30
        },
        {
          "id": "p2",
          "name": "Two",
          "role": "player",
          "faction": "ancient",
          "health": 18,
          "lines": 30,
          "joiningLines": 15
        },
        {
          "id": "spec",
          "name": "Watcher",
          "role": "spectator",
          "faction": null
        }
      ],
      "gameData": {
        "turnNumber": 8,
        "currentPhase": "build",
        "currentSubPhase": "drawing",
        "phaseReadiness": [],
        "ships": {
          "p1": [
            {
              "instanceId": "p1-def",
              "shipDefId": "DEF",
              "createdTurn": 4
            },
            {
              "instanceId": "p1-fig",
              "shipDefId": "FIG",
              "createdTurn": 4
            },
            {
              "instanceId": "p1-com",
              "shipDefId": "COM",
              "createdTurn": 4
            },
            {
              "instanceId": "p1-fri",
              "shipDefId": "FRI",
              "createdTurn": 4
            },
            {
              "instanceId": "p1-sci",
              "shipDefId": "SCI",
              "createdTurn": 4
            },
            {
              "instanceId": "p1-sol",
              "shipDefId": "SOL",
              "createdTurn": 4,
              "chargesCurrent": 1
            }
          ],
          "p2": [
            {
              "instanceId": "p2-def",
              "shipDefId": "DEF",
              "createdTurn": 4
            },
            {
              "instanceId": "p2-fig",
              "shipDefId": "FIG",
              "createdTurn": 4
            }
          ]
        },
        "voidShipsByPlayerId": {
          "p1": [],
          "p2": []
        },
        "powerMemory": {
          "onceOnlyFired": {},
          "frigateTriggerByInstanceId": {
            "p1-fri": 4
          },
          "quantumMysticRevealByInstanceId": {}
        },
        "ancient": {
          "schemaVersion": 1,
          "energyByPlayerId": {},
          "acceptedDeclarationByPlayerId": {},
          "solarLedgerByPlayerId": {},
          "pendingSimulacrumCopies": [],
          "pendingBlackHoleDestructions": []
        },
        "turnData": {
          "turnNumber": 8,
          "currentMajorPhase": "build",
          "currentSubPhase": "drawing",
          "commitments": {},
          "baseDiceRoll": 4,
          "diceRoll": 4,
          "effectiveDiceRoll": 4,
          "effectiveDiceRollByPlayerId": {
            "p1": 4,
            "p2": 4
          },
          "diceOverrideSourceByPlayerId": {
            "p1": "main",
            "p2": "main"
          },
          "chronoswarmRolls": [],
          "drawingPreludeByPlayerId": {
            "p1": {
              "turnNumber": 8,
              "requiredPassCount": 1,
              "activePassIndex": 1,
              "status": "complete",
              "eligibleSourcePowers": [],
              "resolvedSourcePowerKeysByPass": {}
            },
            "p2": {
              "turnNumber": 8,
              "requiredPassCount": 1,
              "activePassIndex": 1,
              "status": "complete",
              "eligibleSourcePowers": [],
              "resolvedSourcePowerKeysByPass": {}
            }
          },
          "buildDrawingPublicFleetByPlayerId": {
            "p1": [
              {
                "instanceId": "p1-def",
                "shipDefId": "DEF",
                "createdTurn": 4
              },
              {
                "instanceId": "p1-fig",
                "shipDefId": "FIG",
                "createdTurn": 4
              },
              {
                "instanceId": "p1-com",
                "shipDefId": "COM",
                "createdTurn": 4
              },
              {
                "instanceId": "p1-fri",
                "shipDefId": "FRI",
                "createdTurn": 4
              },
              {
                "instanceId": "p1-sci",
                "shipDefId": "SCI",
                "createdTurn": 4
              },
              {
                "instanceId": "p1-sol",
                "shipDefId": "SOL",
                "createdTurn": 4,
                "chargesCurrent": 1
              }
            ],
            "p2": [
              {
                "instanceId": "p2-def",
                "shipDefId": "DEF",
                "createdTurn": 4
              },
              {
                "instanceId": "p2-fig",
                "shipDefId": "FIG",
                "createdTurn": 4
              }
            ]
          },
          "buildDrawingPublicSavedResourcesByPlayerId": {
            "p1": {
              "savedLines": 60,
              "savedJoiningLines": 30
            },
            "p2": {
              "savedLines": 30,
              "savedJoiningLines": 15
            }
          }
        }
      },
      "actions": [],
      "battleLogScratch": {
        "currentTurnCapture": null,
        "lastFinalizedTurnNumber": 7,
        "archiveCheckpoint": null
      }
    },
    "viewer": "p1",
    "nowMs": 1800000000000,
    "json": "{\"gameId\":\"perf-representative-drawing\",\"status\":\"active\",\"stateRevision\":12,\"players\":[{\"id\":\"p1\",\"name\":\"One\",\"role\":\"player\",\"faction\":\"xenite\",\"health\":20,\"lines\":60,\"joiningLines\":30,\"isReady\":false},{\"id\":\"p2\",\"name\":\"Two\",\"role\":\"player\",\"faction\":\"ancient\",\"health\":18,\"lines\":30,\"joiningLines\":15,\"isReady\":false},{\"id\":\"spec\",\"name\":\"Watcher\",\"role\":\"spectator\",\"faction\":null,\"isReady\":false}],\"gameData\":{\"turnNumber\":8,\"currentPhase\":\"build\",\"currentSubPhase\":\"drawing\",\"phaseReadiness\":[],\"ships\":{\"p1\":[{\"instanceId\":\"p1-def\",\"shipDefId\":\"DEF\",\"createdTurn\":4},{\"instanceId\":\"p1-fig\",\"shipDefId\":\"FIG\",\"createdTurn\":4},{\"instanceId\":\"p1-com\",\"shipDefId\":\"COM\",\"createdTurn\":4},{\"instanceId\":\"p1-fri\",\"shipDefId\":\"FRI\",\"createdTurn\":4},{\"instanceId\":\"p1-sci\",\"shipDefId\":\"SCI\",\"createdTurn\":4},{\"instanceId\":\"p1-sol\",\"shipDefId\":\"SOL\",\"createdTurn\":4,\"chargesCurrent\":1}],\"p2\":[{\"instanceId\":\"p2-def\",\"shipDefId\":\"DEF\",\"createdTurn\":4},{\"instanceId\":\"p2-fig\",\"shipDefId\":\"FIG\",\"createdTurn\":4}]},\"voidShipsByPlayerId\":{\"p1\":[],\"p2\":[]},\"powerMemory\":{\"onceOnlyFired\":{},\"frigateTriggerByInstanceId\":{\"p1-fri\":4},\"quantumMysticRevealByInstanceId\":{}},\"turnData\":{\"turnNumber\":8,\"currentMajorPhase\":\"build\",\"currentSubPhase\":\"drawing\",\"commitments\":{},\"baseDiceRoll\":4,\"diceRoll\":4,\"effectiveDiceRoll\":4,\"effectiveDiceRollByPlayerId\":{\"p1\":4,\"p2\":4},\"diceOverrideSourceByPlayerId\":{\"p1\":\"main\",\"p2\":\"main\"},\"chronoswarmRolls\":[],\"buildDrawingPublicSavedResourcesByPlayerId\":{\"p1\":{\"savedLines\":60,\"savedJoiningLines\":30},\"p2\":{\"savedLines\":30,\"savedJoiningLines\":15}},\"chronoswarmCountByPlayerId\":{},\"pendingKnoRerollChoiceByPassByPlayerId\":{},\"pendingCubeDiceChoiceByPlayerId\":{}}},\"actions\":[],\"currentPhase\":\"build\",\"currentSubPhase\":\"drawing\",\"clock\":null,\"meta\":{\"turnNumber\":8,\"phaseKey\":\"build.drawing\",\"subPhaseKey\":\"drawing\"},\"publicState\":{\"players\":[{\"id\":\"p1\",\"name\":\"One\",\"role\":\"player\",\"faction\":\"xenite\",\"health\":20,\"lines\":60,\"joiningLines\":30,\"isReady\":false,\"maxHealth\":35},{\"id\":\"p2\",\"name\":\"Two\",\"role\":\"player\",\"faction\":\"ancient\",\"health\":18,\"lines\":30,\"joiningLines\":15,\"isReady\":false,\"maxHealth\":35},{\"id\":\"spec\",\"name\":\"Watcher\",\"role\":\"spectator\",\"faction\":null,\"isReady\":false,\"maxHealth\":35}],\"phaseReadiness\":[],\"clock\":null,\"ships\":{\"p1\":[{\"instanceId\":\"p1-def\",\"shipDefId\":\"DEF\",\"createdTurn\":4},{\"instanceId\":\"p1-fig\",\"shipDefId\":\"FIG\",\"createdTurn\":4},{\"instanceId\":\"p1-com\",\"shipDefId\":\"COM\",\"createdTurn\":4},{\"instanceId\":\"p1-fri\",\"shipDefId\":\"FRI\",\"createdTurn\":4},{\"instanceId\":\"p1-sci\",\"shipDefId\":\"SCI\",\"createdTurn\":4},{\"instanceId\":\"p1-sol\",\"shipDefId\":\"SOL\",\"createdTurn\":4,\"chargesCurrent\":1}],\"p2\":[{\"instanceId\":\"p2-def\",\"shipDefId\":\"DEF\",\"createdTurn\":4},{\"instanceId\":\"p2-fig\",\"shipDefId\":\"FIG\",\"createdTurn\":4}]},\"voidShipsByPlayerId\":{\"p1\":[],\"p2\":[]},\"visibleDice\":{\"diceRoll\":4,\"baseDiceRoll\":4,\"effectiveDiceRoll\":4,\"effectiveDiceRollByPlayerId\":{\"p1\":4,\"p2\":4},\"chronoswarmRolls\":[],\"cubeDiceValueByPlayerId\":{}},\"lastTurnStats\":{\"netByPlayerId\":{},\"damageByPlayerId\":{},\"healByPlayerId\":{}},\"controllersByPlayerId\":{},\"winStreakBonus\":{\"appliedCount\":0,\"recipientPlayerId\":null},\"savedLinesByPlayerId\":{\"p1\":60,\"p2\":30},\"joiningLinesByPlayerId\":{\"p1\":30,\"p2\":15},\"bonusLinesByPlayerId\":{\"p1\":0,\"p2\":0},\"bonusLinesOnEvenByPlayerId\":{\"p1\":0,\"p2\":0},\"joiningBonusLinesByPlayerId\":{\"p1\":0,\"p2\":0},\"bonusBreakdownByPlayerId\":{\"p1\":[],\"p2\":[]},\"presentationEvents\":{\"shipActivationCueBatches\":[]},\"ancient\":{\"schemaVersion\":1,\"energyByPlayerId\":{\"p1\":{\"battleTurnNumber\":null,\"pool\":{\"green\":0,\"red\":0,\"blue\":0},\"sources\":[]},\"p2\":{\"battleTurnNumber\":null,\"pool\":{\"green\":0,\"red\":0,\"blue\":0},\"sources\":[]}},\"solarLedgerByPlayerId\":{\"p1\":{\"battleTurnNumber\":null,\"entries\":[]},\"p2\":{\"battleTurnNumber\":null,\"entries\":[]}},\"materializedSimulacrumFleetInstanceIdsByPlayerId\":{\"p1\":[],\"p2\":[]},\"materializedSimulacrumLedgerEntryIdsByPlayerId\":{\"p1\":[],\"p2\":[]}},\"thisTurn\":{\"identity\":{\"gameId\":\"perf-representative-drawing\",\"turnNumber\":8,\"phaseKey\":\"build.drawing\",\"sourceContextKey\":\"6948f040910f2930\"},\"battleLog\":{\"turnNumber\":8,\"diceValue\":null,\"buildLinesByPlayerId\":{\"p1\":[],\"p2\":[]},\"battleLinesByPlayerId\":{\"p1\":[],\"p2\":[]},\"concealedBuildPlayerIds\":[\"p1\",\"p2\"]},\"estimatesByPlayerId\":{\"p1\":{\"status\":\"estimated\",\"identity\":{\"sourceContextKey\":\"8d4733ea0726e4b3\",\"draftKey\":\"5b9bc4ba528108e4\"},\"damage\":{\"total\":7,\"rows\":[{\"rowKind\":\"ship\",\"label\":\"Frigate\",\"count\":1,\"amount\":6,\"amountText\":\"6\"},{\"rowKind\":\"ship\",\"label\":\"Fighter\",\"count\":1,\"amount\":1,\"amountText\":\"1\"}]},\"healing\":{\"total\":10,\"rows\":[{\"rowKind\":\"adjustment\",\"label\":\"Science Vessel\",\"amount\":5,\"amountText\":\"5\"},{\"rowKind\":\"ship\",\"label\":\"Frigate\",\"count\":1,\"amount\":2,\"amountText\":\"2\"},{\"rowKind\":\"ship\",\"label\":\"Solar Grid\",\"count\":1,\"amount\":2,\"amountText\":\"2\"},{\"rowKind\":\"ship\",\"label\":\"Defender\",\"count\":1,\"amount\":1,\"amountText\":\"1\"}]},\"chargeDeclarationUncertain\":true},\"p2\":{\"status\":\"estimated\",\"identity\":{\"sourceContextKey\":\"a11f23789aa0dede\",\"draftKey\":\"5b9bc4ba528108e4\"},\"damage\":{\"total\":1,\"rows\":[{\"rowKind\":\"ship\",\"label\":\"Fighter\",\"count\":1,\"amount\":1,\"amountText\":\"1\"}]},\"healing\":{\"total\":1,\"rows\":[{\"rowKind\":\"ship\",\"label\":\"Defender\",\"count\":1,\"amount\":1,\"amountText\":\"1\"}]},\"chargeDeclarationUncertain\":true,\"withAutocast\":{\"damage\":{\"total\":1,\"rows\":[{\"rowKind\":\"ship\",\"label\":\"Fighter\",\"count\":1,\"amount\":1,\"amountText\":\"1\"}]},\"healing\":{\"total\":1,\"rows\":[{\"rowKind\":\"ship\",\"label\":\"Defender\",\"count\":1,\"amount\":1,\"amountText\":\"1\"}]}},\"otherSolarPowersPossible\":false}}}},\"requester\":{\"playerId\":\"p1\",\"availableActions\":[],\"winStreakReset\":{\"canRestart\":false,\"lifecycle\":null},\"drawingPrelude\":{\"turnNumber\":8,\"status\":\"complete\",\"passIndex\":1,\"passCount\":1},\"buildEconomy\":{\"ordinaryLinesAvailable\":60,\"joiningLinesAvailable\":30,\"baseRollLines\":4,\"ordinaryBonusLines\":0,\"ordinaryBonusLinesOnEven\":0,\"joiningBonusLines\":0,\"chronoswarmBonusLines\":0,\"linesDistributed\":false},\"buildEconomyByPlayerId\":{\"p1\":{\"ordinaryLinesAvailable\":60,\"joiningLinesAvailable\":30,\"baseRollLines\":4,\"ordinaryBonusLines\":0,\"ordinaryBonusLinesOnEven\":0,\"joiningBonusLines\":0,\"chronoswarmBonusLines\":0,\"linesDistributed\":false},\"p2\":{\"ordinaryLinesAvailable\":30,\"joiningLinesAvailable\":15,\"baseRollLines\":4,\"ordinaryBonusLines\":0,\"ordinaryBonusLinesOnEven\":0,\"joiningBonusLines\":0,\"chronoswarmBonusLines\":0,\"linesDistributed\":false}},\"lastTurnDamageDealtBreakdownByPlayerId\":{},\"lastTurnHealingReceivedBreakdownByPlayerId\":{},\"presentationEvents\":{\"shipActivationCueBatches\":[]},\"thisTurn\":{\"capturedBuildLines\":[],\"capturedBuildRows\":[],\"captureSequence\":0,\"ownBuildCaptureIdentity\":\"8:2bef79beae3de3dd\",\"turnStartProjection\":null,\"committedProjection\":null}},\"result\":{\"winnerPlayerId\":null,\"resultReason\":null}}"
  },
  {
    "name": "8-ship-drawing-p2",
    "state": {
      "gameId": "perf-representative-drawing",
      "status": "active",
      "stateRevision": 12,
      "players": [
        {
          "id": "p1",
          "name": "One",
          "role": "player",
          "faction": "xenite",
          "health": 20,
          "lines": 60,
          "joiningLines": 30
        },
        {
          "id": "p2",
          "name": "Two",
          "role": "player",
          "faction": "ancient",
          "health": 18,
          "lines": 30,
          "joiningLines": 15
        },
        {
          "id": "spec",
          "name": "Watcher",
          "role": "spectator",
          "faction": null
        }
      ],
      "gameData": {
        "turnNumber": 8,
        "currentPhase": "build",
        "currentSubPhase": "drawing",
        "phaseReadiness": [],
        "ships": {
          "p1": [
            {
              "instanceId": "p1-def",
              "shipDefId": "DEF",
              "createdTurn": 4
            },
            {
              "instanceId": "p1-fig",
              "shipDefId": "FIG",
              "createdTurn": 4
            },
            {
              "instanceId": "p1-com",
              "shipDefId": "COM",
              "createdTurn": 4
            },
            {
              "instanceId": "p1-fri",
              "shipDefId": "FRI",
              "createdTurn": 4
            },
            {
              "instanceId": "p1-sci",
              "shipDefId": "SCI",
              "createdTurn": 4
            },
            {
              "instanceId": "p1-sol",
              "shipDefId": "SOL",
              "createdTurn": 4,
              "chargesCurrent": 1
            }
          ],
          "p2": [
            {
              "instanceId": "p2-def",
              "shipDefId": "DEF",
              "createdTurn": 4
            },
            {
              "instanceId": "p2-fig",
              "shipDefId": "FIG",
              "createdTurn": 4
            }
          ]
        },
        "voidShipsByPlayerId": {
          "p1": [],
          "p2": []
        },
        "powerMemory": {
          "onceOnlyFired": {},
          "frigateTriggerByInstanceId": {
            "p1-fri": 4
          },
          "quantumMysticRevealByInstanceId": {}
        },
        "ancient": {
          "schemaVersion": 1,
          "energyByPlayerId": {},
          "acceptedDeclarationByPlayerId": {},
          "solarLedgerByPlayerId": {},
          "pendingSimulacrumCopies": [],
          "pendingBlackHoleDestructions": []
        },
        "turnData": {
          "turnNumber": 8,
          "currentMajorPhase": "build",
          "currentSubPhase": "drawing",
          "commitments": {},
          "baseDiceRoll": 4,
          "diceRoll": 4,
          "effectiveDiceRoll": 4,
          "effectiveDiceRollByPlayerId": {
            "p1": 4,
            "p2": 4
          },
          "diceOverrideSourceByPlayerId": {
            "p1": "main",
            "p2": "main"
          },
          "chronoswarmRolls": [],
          "drawingPreludeByPlayerId": {
            "p1": {
              "turnNumber": 8,
              "requiredPassCount": 1,
              "activePassIndex": 1,
              "status": "complete",
              "eligibleSourcePowers": [],
              "resolvedSourcePowerKeysByPass": {}
            },
            "p2": {
              "turnNumber": 8,
              "requiredPassCount": 1,
              "activePassIndex": 1,
              "status": "complete",
              "eligibleSourcePowers": [],
              "resolvedSourcePowerKeysByPass": {}
            }
          },
          "buildDrawingPublicFleetByPlayerId": {
            "p1": [
              {
                "instanceId": "p1-def",
                "shipDefId": "DEF",
                "createdTurn": 4
              },
              {
                "instanceId": "p1-fig",
                "shipDefId": "FIG",
                "createdTurn": 4
              },
              {
                "instanceId": "p1-com",
                "shipDefId": "COM",
                "createdTurn": 4
              },
              {
                "instanceId": "p1-fri",
                "shipDefId": "FRI",
                "createdTurn": 4
              },
              {
                "instanceId": "p1-sci",
                "shipDefId": "SCI",
                "createdTurn": 4
              },
              {
                "instanceId": "p1-sol",
                "shipDefId": "SOL",
                "createdTurn": 4,
                "chargesCurrent": 1
              }
            ],
            "p2": [
              {
                "instanceId": "p2-def",
                "shipDefId": "DEF",
                "createdTurn": 4
              },
              {
                "instanceId": "p2-fig",
                "shipDefId": "FIG",
                "createdTurn": 4
              }
            ]
          },
          "buildDrawingPublicSavedResourcesByPlayerId": {
            "p1": {
              "savedLines": 60,
              "savedJoiningLines": 30
            },
            "p2": {
              "savedLines": 30,
              "savedJoiningLines": 15
            }
          }
        }
      },
      "actions": [],
      "battleLogScratch": {
        "currentTurnCapture": null,
        "lastFinalizedTurnNumber": 7,
        "archiveCheckpoint": null
      }
    },
    "viewer": "p2",
    "nowMs": 1800000000000,
    "json": "{\"gameId\":\"perf-representative-drawing\",\"status\":\"active\",\"stateRevision\":12,\"players\":[{\"id\":\"p1\",\"name\":\"One\",\"role\":\"player\",\"faction\":\"xenite\",\"health\":20,\"lines\":60,\"joiningLines\":30,\"isReady\":false},{\"id\":\"p2\",\"name\":\"Two\",\"role\":\"player\",\"faction\":\"ancient\",\"health\":18,\"lines\":30,\"joiningLines\":15,\"isReady\":false},{\"id\":\"spec\",\"name\":\"Watcher\",\"role\":\"spectator\",\"faction\":null,\"isReady\":false}],\"gameData\":{\"turnNumber\":8,\"currentPhase\":\"build\",\"currentSubPhase\":\"drawing\",\"phaseReadiness\":[],\"ships\":{\"p1\":[{\"instanceId\":\"p1-def\",\"shipDefId\":\"DEF\",\"createdTurn\":4},{\"instanceId\":\"p1-fig\",\"shipDefId\":\"FIG\",\"createdTurn\":4},{\"instanceId\":\"p1-com\",\"shipDefId\":\"COM\",\"createdTurn\":4},{\"instanceId\":\"p1-fri\",\"shipDefId\":\"FRI\",\"createdTurn\":4},{\"instanceId\":\"p1-sci\",\"shipDefId\":\"SCI\",\"createdTurn\":4},{\"instanceId\":\"p1-sol\",\"shipDefId\":\"SOL\",\"createdTurn\":4,\"chargesCurrent\":1}],\"p2\":[{\"instanceId\":\"p2-def\",\"shipDefId\":\"DEF\",\"createdTurn\":4},{\"instanceId\":\"p2-fig\",\"shipDefId\":\"FIG\",\"createdTurn\":4}]},\"voidShipsByPlayerId\":{\"p1\":[],\"p2\":[]},\"powerMemory\":{\"onceOnlyFired\":{},\"frigateTriggerByInstanceId\":{\"p1-fri\":4},\"quantumMysticRevealByInstanceId\":{}},\"turnData\":{\"turnNumber\":8,\"currentMajorPhase\":\"build\",\"currentSubPhase\":\"drawing\",\"commitments\":{},\"baseDiceRoll\":4,\"diceRoll\":4,\"effectiveDiceRoll\":4,\"effectiveDiceRollByPlayerId\":{\"p1\":4,\"p2\":4},\"diceOverrideSourceByPlayerId\":{\"p1\":\"main\",\"p2\":\"main\"},\"chronoswarmRolls\":[],\"buildDrawingPublicSavedResourcesByPlayerId\":{\"p1\":{\"savedLines\":60,\"savedJoiningLines\":30},\"p2\":{\"savedLines\":30,\"savedJoiningLines\":15}},\"chronoswarmCountByPlayerId\":{},\"pendingKnoRerollChoiceByPassByPlayerId\":{},\"pendingCubeDiceChoiceByPlayerId\":{}}},\"actions\":[],\"currentPhase\":\"build\",\"currentSubPhase\":\"drawing\",\"clock\":null,\"meta\":{\"turnNumber\":8,\"phaseKey\":\"build.drawing\",\"subPhaseKey\":\"drawing\"},\"publicState\":{\"players\":[{\"id\":\"p1\",\"name\":\"One\",\"role\":\"player\",\"faction\":\"xenite\",\"health\":20,\"lines\":60,\"joiningLines\":30,\"isReady\":false,\"maxHealth\":35},{\"id\":\"p2\",\"name\":\"Two\",\"role\":\"player\",\"faction\":\"ancient\",\"health\":18,\"lines\":30,\"joiningLines\":15,\"isReady\":false,\"maxHealth\":35},{\"id\":\"spec\",\"name\":\"Watcher\",\"role\":\"spectator\",\"faction\":null,\"isReady\":false,\"maxHealth\":35}],\"phaseReadiness\":[],\"clock\":null,\"ships\":{\"p1\":[{\"instanceId\":\"p1-def\",\"shipDefId\":\"DEF\",\"createdTurn\":4},{\"instanceId\":\"p1-fig\",\"shipDefId\":\"FIG\",\"createdTurn\":4},{\"instanceId\":\"p1-com\",\"shipDefId\":\"COM\",\"createdTurn\":4},{\"instanceId\":\"p1-fri\",\"shipDefId\":\"FRI\",\"createdTurn\":4},{\"instanceId\":\"p1-sci\",\"shipDefId\":\"SCI\",\"createdTurn\":4},{\"instanceId\":\"p1-sol\",\"shipDefId\":\"SOL\",\"createdTurn\":4,\"chargesCurrent\":1}],\"p2\":[{\"instanceId\":\"p2-def\",\"shipDefId\":\"DEF\",\"createdTurn\":4},{\"instanceId\":\"p2-fig\",\"shipDefId\":\"FIG\",\"createdTurn\":4}]},\"voidShipsByPlayerId\":{\"p1\":[],\"p2\":[]},\"visibleDice\":{\"diceRoll\":4,\"baseDiceRoll\":4,\"effectiveDiceRoll\":4,\"effectiveDiceRollByPlayerId\":{\"p1\":4,\"p2\":4},\"chronoswarmRolls\":[],\"cubeDiceValueByPlayerId\":{}},\"lastTurnStats\":{\"netByPlayerId\":{},\"damageByPlayerId\":{},\"healByPlayerId\":{}},\"controllersByPlayerId\":{},\"winStreakBonus\":{\"appliedCount\":0,\"recipientPlayerId\":null},\"savedLinesByPlayerId\":{\"p1\":60,\"p2\":30},\"joiningLinesByPlayerId\":{\"p1\":30,\"p2\":15},\"bonusLinesByPlayerId\":{\"p1\":0,\"p2\":0},\"bonusLinesOnEvenByPlayerId\":{\"p1\":0,\"p2\":0},\"joiningBonusLinesByPlayerId\":{\"p1\":0,\"p2\":0},\"bonusBreakdownByPlayerId\":{\"p1\":[],\"p2\":[]},\"presentationEvents\":{\"shipActivationCueBatches\":[]},\"ancient\":{\"schemaVersion\":1,\"energyByPlayerId\":{\"p1\":{\"battleTurnNumber\":null,\"pool\":{\"green\":0,\"red\":0,\"blue\":0},\"sources\":[]},\"p2\":{\"battleTurnNumber\":null,\"pool\":{\"green\":0,\"red\":0,\"blue\":0},\"sources\":[]}},\"solarLedgerByPlayerId\":{\"p1\":{\"battleTurnNumber\":null,\"entries\":[]},\"p2\":{\"battleTurnNumber\":null,\"entries\":[]}},\"materializedSimulacrumFleetInstanceIdsByPlayerId\":{\"p1\":[],\"p2\":[]},\"materializedSimulacrumLedgerEntryIdsByPlayerId\":{\"p1\":[],\"p2\":[]}},\"thisTurn\":{\"identity\":{\"gameId\":\"perf-representative-drawing\",\"turnNumber\":8,\"phaseKey\":\"build.drawing\",\"sourceContextKey\":\"6948f040910f2930\"},\"battleLog\":{\"turnNumber\":8,\"diceValue\":null,\"buildLinesByPlayerId\":{\"p1\":[],\"p2\":[]},\"battleLinesByPlayerId\":{\"p1\":[],\"p2\":[]},\"concealedBuildPlayerIds\":[\"p1\",\"p2\"]},\"estimatesByPlayerId\":{\"p1\":{\"status\":\"estimated\",\"identity\":{\"sourceContextKey\":\"8d4733ea0726e4b3\",\"draftKey\":\"5b9bc4ba528108e4\"},\"damage\":{\"total\":7,\"rows\":[{\"rowKind\":\"ship\",\"label\":\"Frigate\",\"count\":1,\"amount\":6,\"amountText\":\"6\"},{\"rowKind\":\"ship\",\"label\":\"Fighter\",\"count\":1,\"amount\":1,\"amountText\":\"1\"}]},\"healing\":{\"total\":10,\"rows\":[{\"rowKind\":\"adjustment\",\"label\":\"Science Vessel\",\"amount\":5,\"amountText\":\"5\"},{\"rowKind\":\"ship\",\"label\":\"Frigate\",\"count\":1,\"amount\":2,\"amountText\":\"2\"},{\"rowKind\":\"ship\",\"label\":\"Solar Grid\",\"count\":1,\"amount\":2,\"amountText\":\"2\"},{\"rowKind\":\"ship\",\"label\":\"Defender\",\"count\":1,\"amount\":1,\"amountText\":\"1\"}]},\"chargeDeclarationUncertain\":true},\"p2\":{\"status\":\"estimated\",\"identity\":{\"sourceContextKey\":\"a11f23789aa0dede\",\"draftKey\":\"5b9bc4ba528108e4\"},\"damage\":{\"total\":1,\"rows\":[{\"rowKind\":\"ship\",\"label\":\"Fighter\",\"count\":1,\"amount\":1,\"amountText\":\"1\"}]},\"healing\":{\"total\":1,\"rows\":[{\"rowKind\":\"ship\",\"label\":\"Defender\",\"count\":1,\"amount\":1,\"amountText\":\"1\"}]},\"chargeDeclarationUncertain\":true,\"withAutocast\":{\"damage\":{\"total\":1,\"rows\":[{\"rowKind\":\"ship\",\"label\":\"Fighter\",\"count\":1,\"amount\":1,\"amountText\":\"1\"}]},\"healing\":{\"total\":1,\"rows\":[{\"rowKind\":\"ship\",\"label\":\"Defender\",\"count\":1,\"amount\":1,\"amountText\":\"1\"}]}},\"otherSolarPowersPossible\":false}}}},\"requester\":{\"playerId\":\"p2\",\"availableActions\":[],\"winStreakReset\":{\"canRestart\":false,\"lifecycle\":null},\"drawingPrelude\":{\"turnNumber\":8,\"status\":\"complete\",\"passIndex\":1,\"passCount\":1},\"buildEconomy\":{\"ordinaryLinesAvailable\":30,\"joiningLinesAvailable\":15,\"baseRollLines\":4,\"ordinaryBonusLines\":0,\"ordinaryBonusLinesOnEven\":0,\"joiningBonusLines\":0,\"chronoswarmBonusLines\":0,\"linesDistributed\":false},\"buildEconomyByPlayerId\":{\"p1\":{\"ordinaryLinesAvailable\":60,\"joiningLinesAvailable\":30,\"baseRollLines\":4,\"ordinaryBonusLines\":0,\"ordinaryBonusLinesOnEven\":0,\"joiningBonusLines\":0,\"chronoswarmBonusLines\":0,\"linesDistributed\":false},\"p2\":{\"ordinaryLinesAvailable\":30,\"joiningLinesAvailable\":15,\"baseRollLines\":4,\"ordinaryBonusLines\":0,\"ordinaryBonusLinesOnEven\":0,\"joiningBonusLines\":0,\"chronoswarmBonusLines\":0,\"linesDistributed\":false}},\"lastTurnDamageDealtBreakdownByPlayerId\":{},\"lastTurnHealingReceivedBreakdownByPlayerId\":{},\"presentationEvents\":{\"shipActivationCueBatches\":[]},\"thisTurn\":{\"capturedBuildLines\":[],\"capturedBuildRows\":[],\"captureSequence\":0,\"ownBuildCaptureIdentity\":\"8:2bef79beae3de3dd\",\"turnStartProjection\":null,\"committedProjection\":null}},\"result\":{\"winnerPlayerId\":null,\"resultReason\":null}}"
  },
  {
    "name": "8-ship-drawing-spec",
    "state": {
      "gameId": "perf-representative-drawing",
      "status": "active",
      "stateRevision": 12,
      "players": [
        {
          "id": "p1",
          "name": "One",
          "role": "player",
          "faction": "xenite",
          "health": 20,
          "lines": 60,
          "joiningLines": 30
        },
        {
          "id": "p2",
          "name": "Two",
          "role": "player",
          "faction": "ancient",
          "health": 18,
          "lines": 30,
          "joiningLines": 15
        },
        {
          "id": "spec",
          "name": "Watcher",
          "role": "spectator",
          "faction": null
        }
      ],
      "gameData": {
        "turnNumber": 8,
        "currentPhase": "build",
        "currentSubPhase": "drawing",
        "phaseReadiness": [],
        "ships": {
          "p1": [
            {
              "instanceId": "p1-def",
              "shipDefId": "DEF",
              "createdTurn": 4
            },
            {
              "instanceId": "p1-fig",
              "shipDefId": "FIG",
              "createdTurn": 4
            },
            {
              "instanceId": "p1-com",
              "shipDefId": "COM",
              "createdTurn": 4
            },
            {
              "instanceId": "p1-fri",
              "shipDefId": "FRI",
              "createdTurn": 4
            },
            {
              "instanceId": "p1-sci",
              "shipDefId": "SCI",
              "createdTurn": 4
            },
            {
              "instanceId": "p1-sol",
              "shipDefId": "SOL",
              "createdTurn": 4,
              "chargesCurrent": 1
            }
          ],
          "p2": [
            {
              "instanceId": "p2-def",
              "shipDefId": "DEF",
              "createdTurn": 4
            },
            {
              "instanceId": "p2-fig",
              "shipDefId": "FIG",
              "createdTurn": 4
            }
          ]
        },
        "voidShipsByPlayerId": {
          "p1": [],
          "p2": []
        },
        "powerMemory": {
          "onceOnlyFired": {},
          "frigateTriggerByInstanceId": {
            "p1-fri": 4
          },
          "quantumMysticRevealByInstanceId": {}
        },
        "ancient": {
          "schemaVersion": 1,
          "energyByPlayerId": {},
          "acceptedDeclarationByPlayerId": {},
          "solarLedgerByPlayerId": {},
          "pendingSimulacrumCopies": [],
          "pendingBlackHoleDestructions": []
        },
        "turnData": {
          "turnNumber": 8,
          "currentMajorPhase": "build",
          "currentSubPhase": "drawing",
          "commitments": {},
          "baseDiceRoll": 4,
          "diceRoll": 4,
          "effectiveDiceRoll": 4,
          "effectiveDiceRollByPlayerId": {
            "p1": 4,
            "p2": 4
          },
          "diceOverrideSourceByPlayerId": {
            "p1": "main",
            "p2": "main"
          },
          "chronoswarmRolls": [],
          "drawingPreludeByPlayerId": {
            "p1": {
              "turnNumber": 8,
              "requiredPassCount": 1,
              "activePassIndex": 1,
              "status": "complete",
              "eligibleSourcePowers": [],
              "resolvedSourcePowerKeysByPass": {}
            },
            "p2": {
              "turnNumber": 8,
              "requiredPassCount": 1,
              "activePassIndex": 1,
              "status": "complete",
              "eligibleSourcePowers": [],
              "resolvedSourcePowerKeysByPass": {}
            }
          },
          "buildDrawingPublicFleetByPlayerId": {
            "p1": [
              {
                "instanceId": "p1-def",
                "shipDefId": "DEF",
                "createdTurn": 4
              },
              {
                "instanceId": "p1-fig",
                "shipDefId": "FIG",
                "createdTurn": 4
              },
              {
                "instanceId": "p1-com",
                "shipDefId": "COM",
                "createdTurn": 4
              },
              {
                "instanceId": "p1-fri",
                "shipDefId": "FRI",
                "createdTurn": 4
              },
              {
                "instanceId": "p1-sci",
                "shipDefId": "SCI",
                "createdTurn": 4
              },
              {
                "instanceId": "p1-sol",
                "shipDefId": "SOL",
                "createdTurn": 4,
                "chargesCurrent": 1
              }
            ],
            "p2": [
              {
                "instanceId": "p2-def",
                "shipDefId": "DEF",
                "createdTurn": 4
              },
              {
                "instanceId": "p2-fig",
                "shipDefId": "FIG",
                "createdTurn": 4
              }
            ]
          },
          "buildDrawingPublicSavedResourcesByPlayerId": {
            "p1": {
              "savedLines": 60,
              "savedJoiningLines": 30
            },
            "p2": {
              "savedLines": 30,
              "savedJoiningLines": 15
            }
          }
        }
      },
      "actions": [],
      "battleLogScratch": {
        "currentTurnCapture": null,
        "lastFinalizedTurnNumber": 7,
        "archiveCheckpoint": null
      }
    },
    "viewer": "spec",
    "nowMs": 1800000000000,
    "json": "{\"gameId\":\"perf-representative-drawing\",\"status\":\"active\",\"stateRevision\":12,\"players\":[{\"id\":\"p1\",\"name\":\"One\",\"role\":\"player\",\"faction\":\"xenite\",\"health\":20,\"lines\":60,\"joiningLines\":30,\"isReady\":false},{\"id\":\"p2\",\"name\":\"Two\",\"role\":\"player\",\"faction\":\"ancient\",\"health\":18,\"lines\":30,\"joiningLines\":15,\"isReady\":false},{\"id\":\"spec\",\"name\":\"Watcher\",\"role\":\"spectator\",\"faction\":null,\"isReady\":false}],\"gameData\":{\"turnNumber\":8,\"currentPhase\":\"build\",\"currentSubPhase\":\"drawing\",\"phaseReadiness\":[],\"ships\":{\"p1\":[{\"instanceId\":\"p1-def\",\"shipDefId\":\"DEF\",\"createdTurn\":4},{\"instanceId\":\"p1-fig\",\"shipDefId\":\"FIG\",\"createdTurn\":4},{\"instanceId\":\"p1-com\",\"shipDefId\":\"COM\",\"createdTurn\":4},{\"instanceId\":\"p1-fri\",\"shipDefId\":\"FRI\",\"createdTurn\":4},{\"instanceId\":\"p1-sci\",\"shipDefId\":\"SCI\",\"createdTurn\":4},{\"instanceId\":\"p1-sol\",\"shipDefId\":\"SOL\",\"createdTurn\":4,\"chargesCurrent\":1}],\"p2\":[{\"instanceId\":\"p2-def\",\"shipDefId\":\"DEF\",\"createdTurn\":4},{\"instanceId\":\"p2-fig\",\"shipDefId\":\"FIG\",\"createdTurn\":4}]},\"voidShipsByPlayerId\":{\"p1\":[],\"p2\":[]},\"powerMemory\":{\"onceOnlyFired\":{},\"frigateTriggerByInstanceId\":{\"p1-fri\":4},\"quantumMysticRevealByInstanceId\":{}},\"turnData\":{\"turnNumber\":8,\"currentMajorPhase\":\"build\",\"currentSubPhase\":\"drawing\",\"commitments\":{},\"baseDiceRoll\":4,\"diceRoll\":4,\"effectiveDiceRoll\":4,\"effectiveDiceRollByPlayerId\":{\"p1\":4,\"p2\":4},\"diceOverrideSourceByPlayerId\":{\"p1\":\"main\",\"p2\":\"main\"},\"chronoswarmRolls\":[],\"buildDrawingPublicSavedResourcesByPlayerId\":{\"p1\":{\"savedLines\":60,\"savedJoiningLines\":30},\"p2\":{\"savedLines\":30,\"savedJoiningLines\":15}},\"chronoswarmCountByPlayerId\":{},\"pendingKnoRerollChoiceByPassByPlayerId\":{},\"pendingCubeDiceChoiceByPlayerId\":{}}},\"actions\":[],\"currentPhase\":\"build\",\"currentSubPhase\":\"drawing\",\"clock\":null,\"meta\":{\"turnNumber\":8,\"phaseKey\":\"build.drawing\",\"subPhaseKey\":\"drawing\"},\"publicState\":{\"players\":[{\"id\":\"p1\",\"name\":\"One\",\"role\":\"player\",\"faction\":\"xenite\",\"health\":20,\"lines\":60,\"joiningLines\":30,\"isReady\":false,\"maxHealth\":35},{\"id\":\"p2\",\"name\":\"Two\",\"role\":\"player\",\"faction\":\"ancient\",\"health\":18,\"lines\":30,\"joiningLines\":15,\"isReady\":false,\"maxHealth\":35},{\"id\":\"spec\",\"name\":\"Watcher\",\"role\":\"spectator\",\"faction\":null,\"isReady\":false,\"maxHealth\":35}],\"phaseReadiness\":[],\"clock\":null,\"ships\":{\"p1\":[{\"instanceId\":\"p1-def\",\"shipDefId\":\"DEF\",\"createdTurn\":4},{\"instanceId\":\"p1-fig\",\"shipDefId\":\"FIG\",\"createdTurn\":4},{\"instanceId\":\"p1-com\",\"shipDefId\":\"COM\",\"createdTurn\":4},{\"instanceId\":\"p1-fri\",\"shipDefId\":\"FRI\",\"createdTurn\":4},{\"instanceId\":\"p1-sci\",\"shipDefId\":\"SCI\",\"createdTurn\":4},{\"instanceId\":\"p1-sol\",\"shipDefId\":\"SOL\",\"createdTurn\":4,\"chargesCurrent\":1}],\"p2\":[{\"instanceId\":\"p2-def\",\"shipDefId\":\"DEF\",\"createdTurn\":4},{\"instanceId\":\"p2-fig\",\"shipDefId\":\"FIG\",\"createdTurn\":4}]},\"voidShipsByPlayerId\":{\"p1\":[],\"p2\":[]},\"visibleDice\":{\"diceRoll\":4,\"baseDiceRoll\":4,\"effectiveDiceRoll\":4,\"effectiveDiceRollByPlayerId\":{\"p1\":4,\"p2\":4},\"chronoswarmRolls\":[],\"cubeDiceValueByPlayerId\":{}},\"lastTurnStats\":{\"netByPlayerId\":{},\"damageByPlayerId\":{},\"healByPlayerId\":{}},\"controllersByPlayerId\":{},\"winStreakBonus\":{\"appliedCount\":0,\"recipientPlayerId\":null},\"savedLinesByPlayerId\":{\"p1\":60,\"p2\":30},\"joiningLinesByPlayerId\":{\"p1\":30,\"p2\":15},\"bonusLinesByPlayerId\":{\"p1\":0,\"p2\":0},\"bonusLinesOnEvenByPlayerId\":{\"p1\":0,\"p2\":0},\"joiningBonusLinesByPlayerId\":{\"p1\":0,\"p2\":0},\"bonusBreakdownByPlayerId\":{\"p1\":[],\"p2\":[]},\"presentationEvents\":{\"shipActivationCueBatches\":[]},\"ancient\":{\"schemaVersion\":1,\"energyByPlayerId\":{\"p1\":{\"battleTurnNumber\":null,\"pool\":{\"green\":0,\"red\":0,\"blue\":0},\"sources\":[]},\"p2\":{\"battleTurnNumber\":null,\"pool\":{\"green\":0,\"red\":0,\"blue\":0},\"sources\":[]}},\"solarLedgerByPlayerId\":{\"p1\":{\"battleTurnNumber\":null,\"entries\":[]},\"p2\":{\"battleTurnNumber\":null,\"entries\":[]}},\"materializedSimulacrumFleetInstanceIdsByPlayerId\":{\"p1\":[],\"p2\":[]},\"materializedSimulacrumLedgerEntryIdsByPlayerId\":{\"p1\":[],\"p2\":[]}},\"thisTurn\":{\"identity\":{\"gameId\":\"perf-representative-drawing\",\"turnNumber\":8,\"phaseKey\":\"build.drawing\",\"sourceContextKey\":\"6948f040910f2930\"},\"battleLog\":{\"turnNumber\":8,\"diceValue\":null,\"buildLinesByPlayerId\":{\"p1\":[],\"p2\":[]},\"battleLinesByPlayerId\":{\"p1\":[],\"p2\":[]},\"concealedBuildPlayerIds\":[\"p1\",\"p2\"]},\"estimatesByPlayerId\":{\"p1\":{\"status\":\"estimated\",\"identity\":{\"sourceContextKey\":\"8d4733ea0726e4b3\",\"draftKey\":\"5b9bc4ba528108e4\"},\"damage\":{\"total\":7,\"rows\":[{\"rowKind\":\"ship\",\"label\":\"Frigate\",\"count\":1,\"amount\":6,\"amountText\":\"6\"},{\"rowKind\":\"ship\",\"label\":\"Fighter\",\"count\":1,\"amount\":1,\"amountText\":\"1\"}]},\"healing\":{\"total\":10,\"rows\":[{\"rowKind\":\"adjustment\",\"label\":\"Science Vessel\",\"amount\":5,\"amountText\":\"5\"},{\"rowKind\":\"ship\",\"label\":\"Frigate\",\"count\":1,\"amount\":2,\"amountText\":\"2\"},{\"rowKind\":\"ship\",\"label\":\"Solar Grid\",\"count\":1,\"amount\":2,\"amountText\":\"2\"},{\"rowKind\":\"ship\",\"label\":\"Defender\",\"count\":1,\"amount\":1,\"amountText\":\"1\"}]},\"chargeDeclarationUncertain\":true},\"p2\":{\"status\":\"estimated\",\"identity\":{\"sourceContextKey\":\"a11f23789aa0dede\",\"draftKey\":\"5b9bc4ba528108e4\"},\"damage\":{\"total\":1,\"rows\":[{\"rowKind\":\"ship\",\"label\":\"Fighter\",\"count\":1,\"amount\":1,\"amountText\":\"1\"}]},\"healing\":{\"total\":1,\"rows\":[{\"rowKind\":\"ship\",\"label\":\"Defender\",\"count\":1,\"amount\":1,\"amountText\":\"1\"}]},\"chargeDeclarationUncertain\":true,\"withAutocast\":{\"damage\":{\"total\":1,\"rows\":[{\"rowKind\":\"ship\",\"label\":\"Fighter\",\"count\":1,\"amount\":1,\"amountText\":\"1\"}]},\"healing\":{\"total\":1,\"rows\":[{\"rowKind\":\"ship\",\"label\":\"Defender\",\"count\":1,\"amount\":1,\"amountText\":\"1\"}]}},\"otherSolarPowersPossible\":false}}}},\"requester\":{\"playerId\":\"spec\",\"availableActions\":[],\"winStreakReset\":{\"canRestart\":false,\"lifecycle\":null},\"buildEconomy\":null,\"buildEconomyByPlayerId\":{\"p1\":{\"ordinaryLinesAvailable\":60,\"joiningLinesAvailable\":30,\"baseRollLines\":4,\"ordinaryBonusLines\":0,\"ordinaryBonusLinesOnEven\":0,\"joiningBonusLines\":0,\"chronoswarmBonusLines\":0,\"linesDistributed\":false},\"p2\":{\"ordinaryLinesAvailable\":30,\"joiningLinesAvailable\":15,\"baseRollLines\":4,\"ordinaryBonusLines\":0,\"ordinaryBonusLinesOnEven\":0,\"joiningBonusLines\":0,\"chronoswarmBonusLines\":0,\"linesDistributed\":false}},\"lastTurnDamageDealtBreakdownByPlayerId\":{},\"lastTurnHealingReceivedBreakdownByPlayerId\":{},\"presentationEvents\":{\"shipActivationCueBatches\":[]},\"thisTurn\":null},\"result\":{\"winnerPlayerId\":null,\"resultReason\":null}}"
  },
  {
    "name": "8-ship-reveal-p1",
    "state": {
      "gameId": "perf-representative-reveal",
      "status": "active",
      "stateRevision": 12,
      "players": [
        {
          "id": "p1",
          "name": "One",
          "role": "player",
          "faction": "xenite",
          "health": 20,
          "lines": 60,
          "joiningLines": 30
        },
        {
          "id": "p2",
          "name": "Two",
          "role": "player",
          "faction": "ancient",
          "health": 18,
          "lines": 30,
          "joiningLines": 15
        },
        {
          "id": "spec",
          "name": "Watcher",
          "role": "spectator",
          "faction": null
        }
      ],
      "gameData": {
        "turnNumber": 8,
        "currentPhase": "battle",
        "currentSubPhase": "reveal",
        "phaseReadiness": [],
        "ships": {
          "p1": [
            {
              "instanceId": "p1-def",
              "shipDefId": "DEF",
              "createdTurn": 4
            },
            {
              "instanceId": "p1-fig",
              "shipDefId": "FIG",
              "createdTurn": 4
            },
            {
              "instanceId": "p1-com",
              "shipDefId": "COM",
              "createdTurn": 4
            },
            {
              "instanceId": "p1-fri",
              "shipDefId": "FRI",
              "createdTurn": 4
            },
            {
              "instanceId": "p1-sci",
              "shipDefId": "SCI",
              "createdTurn": 4
            },
            {
              "instanceId": "p1-sol",
              "shipDefId": "SOL",
              "createdTurn": 4,
              "chargesCurrent": 1
            }
          ],
          "p2": [
            {
              "instanceId": "p2-def",
              "shipDefId": "DEF",
              "createdTurn": 4
            },
            {
              "instanceId": "p2-fig",
              "shipDefId": "FIG",
              "createdTurn": 4
            }
          ]
        },
        "voidShipsByPlayerId": {
          "p1": [],
          "p2": []
        },
        "powerMemory": {
          "onceOnlyFired": {},
          "frigateTriggerByInstanceId": {
            "p1-fri": 4
          },
          "quantumMysticRevealByInstanceId": {}
        },
        "ancient": {
          "schemaVersion": 1,
          "energyByPlayerId": {
            "p2": {
              "battleTurnNumber": 8,
              "pool": {
                "green": 3,
                "red": 3,
                "blue": 1
              },
              "sources": []
            }
          },
          "acceptedDeclarationByPlayerId": {},
          "solarLedgerByPlayerId": {},
          "pendingSimulacrumCopies": [],
          "pendingBlackHoleDestructions": []
        },
        "turnData": {
          "turnNumber": 8,
          "currentMajorPhase": "battle",
          "currentSubPhase": "reveal",
          "commitments": {},
          "baseDiceRoll": 4,
          "diceRoll": 4,
          "effectiveDiceRoll": 4,
          "effectiveDiceRollByPlayerId": {
            "p1": 4,
            "p2": 4
          },
          "diceOverrideSourceByPlayerId": {
            "p1": "main",
            "p2": "main"
          },
          "chronoswarmRolls": [],
          "drawingPreludeByPlayerId": {
            "p1": {
              "turnNumber": 8,
              "requiredPassCount": 1,
              "activePassIndex": 1,
              "status": "complete",
              "eligibleSourcePowers": [],
              "resolvedSourcePowerKeysByPass": {}
            },
            "p2": {
              "turnNumber": 8,
              "requiredPassCount": 1,
              "activePassIndex": 1,
              "status": "complete",
              "eligibleSourcePowers": [],
              "resolvedSourcePowerKeysByPass": {}
            }
          },
          "buildDrawingPublicFleetByPlayerId": {
            "p1": [
              {
                "instanceId": "p1-def",
                "shipDefId": "DEF",
                "createdTurn": 4
              },
              {
                "instanceId": "p1-fig",
                "shipDefId": "FIG",
                "createdTurn": 4
              },
              {
                "instanceId": "p1-com",
                "shipDefId": "COM",
                "createdTurn": 4
              },
              {
                "instanceId": "p1-fri",
                "shipDefId": "FRI",
                "createdTurn": 4
              },
              {
                "instanceId": "p1-sci",
                "shipDefId": "SCI",
                "createdTurn": 4
              },
              {
                "instanceId": "p1-sol",
                "shipDefId": "SOL",
                "createdTurn": 4,
                "chargesCurrent": 1
              }
            ],
            "p2": [
              {
                "instanceId": "p2-def",
                "shipDefId": "DEF",
                "createdTurn": 4
              },
              {
                "instanceId": "p2-fig",
                "shipDefId": "FIG",
                "createdTurn": 4
              }
            ]
          },
          "buildDrawingPublicSavedResourcesByPlayerId": {
            "p1": {
              "savedLines": 60,
              "savedJoiningLines": 30
            },
            "p2": {
              "savedLines": 30,
              "savedJoiningLines": 15
            }
          },
          "ancientBattleRevealPreparedTurnNumber": 8
        }
      },
      "actions": [],
      "battleLogScratch": {
        "currentTurnCapture": null,
        "lastFinalizedTurnNumber": 7,
        "archiveCheckpoint": null
      }
    },
    "viewer": "p1",
    "nowMs": 1800000000000,
    "json": "{\"gameId\":\"perf-representative-reveal\",\"status\":\"active\",\"stateRevision\":12,\"players\":[{\"id\":\"p1\",\"name\":\"One\",\"role\":\"player\",\"faction\":\"xenite\",\"health\":20,\"lines\":60,\"joiningLines\":30,\"isReady\":false},{\"id\":\"p2\",\"name\":\"Two\",\"role\":\"player\",\"faction\":\"ancient\",\"health\":18,\"lines\":30,\"joiningLines\":15,\"isReady\":false},{\"id\":\"spec\",\"name\":\"Watcher\",\"role\":\"spectator\",\"faction\":null,\"isReady\":false}],\"gameData\":{\"turnNumber\":8,\"currentPhase\":\"battle\",\"currentSubPhase\":\"reveal\",\"phaseReadiness\":[],\"ships\":{\"p1\":[{\"instanceId\":\"p1-def\",\"shipDefId\":\"DEF\",\"createdTurn\":4},{\"instanceId\":\"p1-fig\",\"shipDefId\":\"FIG\",\"createdTurn\":4},{\"instanceId\":\"p1-com\",\"shipDefId\":\"COM\",\"createdTurn\":4},{\"instanceId\":\"p1-fri\",\"shipDefId\":\"FRI\",\"createdTurn\":4},{\"instanceId\":\"p1-sci\",\"shipDefId\":\"SCI\",\"createdTurn\":4},{\"instanceId\":\"p1-sol\",\"shipDefId\":\"SOL\",\"createdTurn\":4,\"chargesCurrent\":1}],\"p2\":[{\"instanceId\":\"p2-def\",\"shipDefId\":\"DEF\",\"createdTurn\":4},{\"instanceId\":\"p2-fig\",\"shipDefId\":\"FIG\",\"createdTurn\":4}]},\"voidShipsByPlayerId\":{\"p1\":[],\"p2\":[]},\"powerMemory\":{\"onceOnlyFired\":{},\"frigateTriggerByInstanceId\":{\"p1-fri\":4},\"quantumMysticRevealByInstanceId\":{}},\"turnData\":{\"turnNumber\":8,\"currentMajorPhase\":\"battle\",\"currentSubPhase\":\"reveal\",\"commitments\":{},\"baseDiceRoll\":4,\"diceRoll\":4,\"effectiveDiceRoll\":4,\"effectiveDiceRollByPlayerId\":{\"p1\":4,\"p2\":4},\"diceOverrideSourceByPlayerId\":{\"p1\":\"main\",\"p2\":\"main\"},\"chronoswarmRolls\":[],\"buildDrawingPublicSavedResourcesByPlayerId\":{\"p1\":{\"savedLines\":60,\"savedJoiningLines\":30},\"p2\":{\"savedLines\":30,\"savedJoiningLines\":15}},\"chronoswarmCountByPlayerId\":{},\"pendingKnoRerollChoiceByPassByPlayerId\":{},\"pendingCubeDiceChoiceByPlayerId\":{}}},\"actions\":[],\"currentPhase\":\"battle\",\"currentSubPhase\":\"reveal\",\"clock\":null,\"meta\":{\"turnNumber\":8,\"phaseKey\":\"battle.reveal\",\"subPhaseKey\":\"reveal\"},\"publicState\":{\"players\":[{\"id\":\"p1\",\"name\":\"One\",\"role\":\"player\",\"faction\":\"xenite\",\"health\":20,\"lines\":60,\"joiningLines\":30,\"isReady\":false,\"maxHealth\":35},{\"id\":\"p2\",\"name\":\"Two\",\"role\":\"player\",\"faction\":\"ancient\",\"health\":18,\"lines\":30,\"joiningLines\":15,\"isReady\":false,\"maxHealth\":35},{\"id\":\"spec\",\"name\":\"Watcher\",\"role\":\"spectator\",\"faction\":null,\"isReady\":false,\"maxHealth\":35}],\"phaseReadiness\":[],\"clock\":null,\"ships\":{\"p1\":[{\"instanceId\":\"p1-def\",\"shipDefId\":\"DEF\",\"createdTurn\":4},{\"instanceId\":\"p1-fig\",\"shipDefId\":\"FIG\",\"createdTurn\":4},{\"instanceId\":\"p1-com\",\"shipDefId\":\"COM\",\"createdTurn\":4},{\"instanceId\":\"p1-fri\",\"shipDefId\":\"FRI\",\"createdTurn\":4},{\"instanceId\":\"p1-sci\",\"shipDefId\":\"SCI\",\"createdTurn\":4},{\"instanceId\":\"p1-sol\",\"shipDefId\":\"SOL\",\"createdTurn\":4,\"chargesCurrent\":1}],\"p2\":[{\"instanceId\":\"p2-def\",\"shipDefId\":\"DEF\",\"createdTurn\":4},{\"instanceId\":\"p2-fig\",\"shipDefId\":\"FIG\",\"createdTurn\":4}]},\"voidShipsByPlayerId\":{\"p1\":[],\"p2\":[]},\"visibleDice\":{\"diceRoll\":4,\"baseDiceRoll\":4,\"effectiveDiceRoll\":4,\"effectiveDiceRollByPlayerId\":{\"p1\":4,\"p2\":4},\"chronoswarmRolls\":[],\"cubeDiceValueByPlayerId\":{}},\"lastTurnStats\":{\"netByPlayerId\":{},\"damageByPlayerId\":{},\"healByPlayerId\":{}},\"controllersByPlayerId\":{},\"winStreakBonus\":{\"appliedCount\":0,\"recipientPlayerId\":null},\"savedLinesByPlayerId\":{\"p1\":60,\"p2\":30},\"joiningLinesByPlayerId\":{\"p1\":30,\"p2\":15},\"bonusLinesByPlayerId\":{\"p1\":0,\"p2\":0},\"bonusLinesOnEvenByPlayerId\":{\"p1\":0,\"p2\":0},\"joiningBonusLinesByPlayerId\":{\"p1\":0,\"p2\":0},\"bonusBreakdownByPlayerId\":{\"p1\":[],\"p2\":[]},\"presentationEvents\":{\"shipActivationCueBatches\":[]},\"ancient\":{\"schemaVersion\":1,\"energyByPlayerId\":{\"p1\":{\"battleTurnNumber\":null,\"pool\":{\"green\":0,\"red\":0,\"blue\":0},\"sources\":[]},\"p2\":{\"battleTurnNumber\":8,\"pool\":{\"green\":3,\"red\":3,\"blue\":1},\"sources\":[]}},\"solarLedgerByPlayerId\":{\"p1\":{\"battleTurnNumber\":null,\"entries\":[]},\"p2\":{\"battleTurnNumber\":null,\"entries\":[]}},\"materializedSimulacrumFleetInstanceIdsByPlayerId\":{\"p1\":[],\"p2\":[]},\"materializedSimulacrumLedgerEntryIdsByPlayerId\":{\"p1\":[],\"p2\":[]}},\"thisTurn\":{\"identity\":{\"gameId\":\"perf-representative-reveal\",\"turnNumber\":8,\"phaseKey\":\"battle.reveal\",\"sourceContextKey\":\"2821ce7d53b3bd83\"},\"battleLog\":{\"turnNumber\":8,\"diceValue\":null,\"buildLinesByPlayerId\":{\"p1\":[],\"p2\":[]},\"battleLinesByPlayerId\":{\"p1\":[],\"p2\":[]},\"concealedBuildPlayerIds\":[]},\"estimatesByPlayerId\":{\"p1\":{\"status\":\"estimated\",\"identity\":{\"sourceContextKey\":\"b0b9139edf1a7399\",\"draftKey\":\"5b9bc4ba528108e4\"},\"damage\":{\"total\":7,\"rows\":[{\"rowKind\":\"ship\",\"label\":\"Frigate\",\"count\":1,\"amount\":6,\"amountText\":\"6\"},{\"rowKind\":\"ship\",\"label\":\"Fighter\",\"count\":1,\"amount\":1,\"amountText\":\"1\"}]},\"healing\":{\"total\":6,\"rows\":[{\"rowKind\":\"adjustment\",\"label\":\"Science Vessel\",\"amount\":3,\"amountText\":\"3\"},{\"rowKind\":\"ship\",\"label\":\"Frigate\",\"count\":1,\"amount\":2,\"amountText\":\"2\"},{\"rowKind\":\"ship\",\"label\":\"Defender\",\"count\":1,\"amount\":1,\"amountText\":\"1\"}]},\"chargeDeclarationUncertain\":true},\"p2\":{\"status\":\"estimated\",\"identity\":{\"sourceContextKey\":\"9fdb847529043679\",\"draftKey\":\"5b9bc4ba528108e4\"},\"damage\":{\"total\":1,\"rows\":[{\"rowKind\":\"ship\",\"label\":\"Fighter\",\"count\":1,\"amount\":1,\"amountText\":\"1\"}]},\"healing\":{\"total\":1,\"rows\":[{\"rowKind\":\"ship\",\"label\":\"Defender\",\"count\":1,\"amount\":1,\"amountText\":\"1\"}]},\"chargeDeclarationUncertain\":true,\"withAutocast\":{\"damage\":{\"total\":8,\"rows\":[{\"rowKind\":\"solar_power\",\"solarPowerId\":\"SSUP\",\"label\":\"Supernova\",\"count\":1,\"amount\":7,\"amountText\":\"7\"},{\"rowKind\":\"ship\",\"label\":\"Fighter\",\"count\":1,\"amount\":1,\"amountText\":\"1\"}]},\"healing\":{\"total\":9,\"rows\":[{\"rowKind\":\"solar_power\",\"solarPowerId\":\"SSTA\",\"label\":\"Star Birth\",\"count\":1,\"amount\":8,\"amountText\":\"8\"},{\"rowKind\":\"ship\",\"label\":\"Defender\",\"count\":1,\"amount\":1,\"amountText\":\"1\"}]}},\"otherSolarPowersPossible\":false}}}},\"requester\":{\"playerId\":\"p1\",\"availableActions\":[],\"winStreakReset\":{\"canRestart\":false,\"lifecycle\":null},\"buildEconomy\":{\"ordinaryLinesAvailable\":60,\"joiningLinesAvailable\":30,\"baseRollLines\":4,\"ordinaryBonusLines\":0,\"ordinaryBonusLinesOnEven\":0,\"joiningBonusLines\":0,\"chronoswarmBonusLines\":0,\"linesDistributed\":false},\"buildEconomyByPlayerId\":{\"p1\":{\"ordinaryLinesAvailable\":60,\"joiningLinesAvailable\":30,\"baseRollLines\":4,\"ordinaryBonusLines\":0,\"ordinaryBonusLinesOnEven\":0,\"joiningBonusLines\":0,\"chronoswarmBonusLines\":0,\"linesDistributed\":false},\"p2\":{\"ordinaryLinesAvailable\":30,\"joiningLinesAvailable\":15,\"baseRollLines\":4,\"ordinaryBonusLines\":0,\"ordinaryBonusLinesOnEven\":0,\"joiningBonusLines\":0,\"chronoswarmBonusLines\":0,\"linesDistributed\":false}},\"lastTurnDamageDealtBreakdownByPlayerId\":{},\"lastTurnHealingReceivedBreakdownByPlayerId\":{},\"presentationEvents\":{\"shipActivationCueBatches\":[]},\"thisTurn\":null},\"result\":{\"winnerPlayerId\":null,\"resultReason\":null}}"
  },
  {
    "name": "8-ship-reveal-p2",
    "state": {
      "gameId": "perf-representative-reveal",
      "status": "active",
      "stateRevision": 12,
      "players": [
        {
          "id": "p1",
          "name": "One",
          "role": "player",
          "faction": "xenite",
          "health": 20,
          "lines": 60,
          "joiningLines": 30
        },
        {
          "id": "p2",
          "name": "Two",
          "role": "player",
          "faction": "ancient",
          "health": 18,
          "lines": 30,
          "joiningLines": 15
        },
        {
          "id": "spec",
          "name": "Watcher",
          "role": "spectator",
          "faction": null
        }
      ],
      "gameData": {
        "turnNumber": 8,
        "currentPhase": "battle",
        "currentSubPhase": "reveal",
        "phaseReadiness": [],
        "ships": {
          "p1": [
            {
              "instanceId": "p1-def",
              "shipDefId": "DEF",
              "createdTurn": 4
            },
            {
              "instanceId": "p1-fig",
              "shipDefId": "FIG",
              "createdTurn": 4
            },
            {
              "instanceId": "p1-com",
              "shipDefId": "COM",
              "createdTurn": 4
            },
            {
              "instanceId": "p1-fri",
              "shipDefId": "FRI",
              "createdTurn": 4
            },
            {
              "instanceId": "p1-sci",
              "shipDefId": "SCI",
              "createdTurn": 4
            },
            {
              "instanceId": "p1-sol",
              "shipDefId": "SOL",
              "createdTurn": 4,
              "chargesCurrent": 1
            }
          ],
          "p2": [
            {
              "instanceId": "p2-def",
              "shipDefId": "DEF",
              "createdTurn": 4
            },
            {
              "instanceId": "p2-fig",
              "shipDefId": "FIG",
              "createdTurn": 4
            }
          ]
        },
        "voidShipsByPlayerId": {
          "p1": [],
          "p2": []
        },
        "powerMemory": {
          "onceOnlyFired": {},
          "frigateTriggerByInstanceId": {
            "p1-fri": 4
          },
          "quantumMysticRevealByInstanceId": {}
        },
        "ancient": {
          "schemaVersion": 1,
          "energyByPlayerId": {
            "p2": {
              "battleTurnNumber": 8,
              "pool": {
                "green": 3,
                "red": 3,
                "blue": 1
              },
              "sources": []
            }
          },
          "acceptedDeclarationByPlayerId": {},
          "solarLedgerByPlayerId": {},
          "pendingSimulacrumCopies": [],
          "pendingBlackHoleDestructions": []
        },
        "turnData": {
          "turnNumber": 8,
          "currentMajorPhase": "battle",
          "currentSubPhase": "reveal",
          "commitments": {},
          "baseDiceRoll": 4,
          "diceRoll": 4,
          "effectiveDiceRoll": 4,
          "effectiveDiceRollByPlayerId": {
            "p1": 4,
            "p2": 4
          },
          "diceOverrideSourceByPlayerId": {
            "p1": "main",
            "p2": "main"
          },
          "chronoswarmRolls": [],
          "drawingPreludeByPlayerId": {
            "p1": {
              "turnNumber": 8,
              "requiredPassCount": 1,
              "activePassIndex": 1,
              "status": "complete",
              "eligibleSourcePowers": [],
              "resolvedSourcePowerKeysByPass": {}
            },
            "p2": {
              "turnNumber": 8,
              "requiredPassCount": 1,
              "activePassIndex": 1,
              "status": "complete",
              "eligibleSourcePowers": [],
              "resolvedSourcePowerKeysByPass": {}
            }
          },
          "buildDrawingPublicFleetByPlayerId": {
            "p1": [
              {
                "instanceId": "p1-def",
                "shipDefId": "DEF",
                "createdTurn": 4
              },
              {
                "instanceId": "p1-fig",
                "shipDefId": "FIG",
                "createdTurn": 4
              },
              {
                "instanceId": "p1-com",
                "shipDefId": "COM",
                "createdTurn": 4
              },
              {
                "instanceId": "p1-fri",
                "shipDefId": "FRI",
                "createdTurn": 4
              },
              {
                "instanceId": "p1-sci",
                "shipDefId": "SCI",
                "createdTurn": 4
              },
              {
                "instanceId": "p1-sol",
                "shipDefId": "SOL",
                "createdTurn": 4,
                "chargesCurrent": 1
              }
            ],
            "p2": [
              {
                "instanceId": "p2-def",
                "shipDefId": "DEF",
                "createdTurn": 4
              },
              {
                "instanceId": "p2-fig",
                "shipDefId": "FIG",
                "createdTurn": 4
              }
            ]
          },
          "buildDrawingPublicSavedResourcesByPlayerId": {
            "p1": {
              "savedLines": 60,
              "savedJoiningLines": 30
            },
            "p2": {
              "savedLines": 30,
              "savedJoiningLines": 15
            }
          },
          "ancientBattleRevealPreparedTurnNumber": 8
        }
      },
      "actions": [],
      "battleLogScratch": {
        "currentTurnCapture": null,
        "lastFinalizedTurnNumber": 7,
        "archiveCheckpoint": null
      }
    },
    "viewer": "p2",
    "nowMs": 1800000000000,
    "json": "{\"gameId\":\"perf-representative-reveal\",\"status\":\"active\",\"stateRevision\":12,\"players\":[{\"id\":\"p1\",\"name\":\"One\",\"role\":\"player\",\"faction\":\"xenite\",\"health\":20,\"lines\":60,\"joiningLines\":30,\"isReady\":false},{\"id\":\"p2\",\"name\":\"Two\",\"role\":\"player\",\"faction\":\"ancient\",\"health\":18,\"lines\":30,\"joiningLines\":15,\"isReady\":false},{\"id\":\"spec\",\"name\":\"Watcher\",\"role\":\"spectator\",\"faction\":null,\"isReady\":false}],\"gameData\":{\"turnNumber\":8,\"currentPhase\":\"battle\",\"currentSubPhase\":\"reveal\",\"phaseReadiness\":[],\"ships\":{\"p1\":[{\"instanceId\":\"p1-def\",\"shipDefId\":\"DEF\",\"createdTurn\":4},{\"instanceId\":\"p1-fig\",\"shipDefId\":\"FIG\",\"createdTurn\":4},{\"instanceId\":\"p1-com\",\"shipDefId\":\"COM\",\"createdTurn\":4},{\"instanceId\":\"p1-fri\",\"shipDefId\":\"FRI\",\"createdTurn\":4},{\"instanceId\":\"p1-sci\",\"shipDefId\":\"SCI\",\"createdTurn\":4},{\"instanceId\":\"p1-sol\",\"shipDefId\":\"SOL\",\"createdTurn\":4,\"chargesCurrent\":1}],\"p2\":[{\"instanceId\":\"p2-def\",\"shipDefId\":\"DEF\",\"createdTurn\":4},{\"instanceId\":\"p2-fig\",\"shipDefId\":\"FIG\",\"createdTurn\":4}]},\"voidShipsByPlayerId\":{\"p1\":[],\"p2\":[]},\"powerMemory\":{\"onceOnlyFired\":{},\"frigateTriggerByInstanceId\":{\"p1-fri\":4},\"quantumMysticRevealByInstanceId\":{}},\"turnData\":{\"turnNumber\":8,\"currentMajorPhase\":\"battle\",\"currentSubPhase\":\"reveal\",\"commitments\":{},\"baseDiceRoll\":4,\"diceRoll\":4,\"effectiveDiceRoll\":4,\"effectiveDiceRollByPlayerId\":{\"p1\":4,\"p2\":4},\"diceOverrideSourceByPlayerId\":{\"p1\":\"main\",\"p2\":\"main\"},\"chronoswarmRolls\":[],\"buildDrawingPublicSavedResourcesByPlayerId\":{\"p1\":{\"savedLines\":60,\"savedJoiningLines\":30},\"p2\":{\"savedLines\":30,\"savedJoiningLines\":15}},\"chronoswarmCountByPlayerId\":{},\"pendingKnoRerollChoiceByPassByPlayerId\":{},\"pendingCubeDiceChoiceByPlayerId\":{}}},\"actions\":[],\"currentPhase\":\"battle\",\"currentSubPhase\":\"reveal\",\"clock\":null,\"meta\":{\"turnNumber\":8,\"phaseKey\":\"battle.reveal\",\"subPhaseKey\":\"reveal\"},\"publicState\":{\"players\":[{\"id\":\"p1\",\"name\":\"One\",\"role\":\"player\",\"faction\":\"xenite\",\"health\":20,\"lines\":60,\"joiningLines\":30,\"isReady\":false,\"maxHealth\":35},{\"id\":\"p2\",\"name\":\"Two\",\"role\":\"player\",\"faction\":\"ancient\",\"health\":18,\"lines\":30,\"joiningLines\":15,\"isReady\":false,\"maxHealth\":35},{\"id\":\"spec\",\"name\":\"Watcher\",\"role\":\"spectator\",\"faction\":null,\"isReady\":false,\"maxHealth\":35}],\"phaseReadiness\":[],\"clock\":null,\"ships\":{\"p1\":[{\"instanceId\":\"p1-def\",\"shipDefId\":\"DEF\",\"createdTurn\":4},{\"instanceId\":\"p1-fig\",\"shipDefId\":\"FIG\",\"createdTurn\":4},{\"instanceId\":\"p1-com\",\"shipDefId\":\"COM\",\"createdTurn\":4},{\"instanceId\":\"p1-fri\",\"shipDefId\":\"FRI\",\"createdTurn\":4},{\"instanceId\":\"p1-sci\",\"shipDefId\":\"SCI\",\"createdTurn\":4},{\"instanceId\":\"p1-sol\",\"shipDefId\":\"SOL\",\"createdTurn\":4,\"chargesCurrent\":1}],\"p2\":[{\"instanceId\":\"p2-def\",\"shipDefId\":\"DEF\",\"createdTurn\":4},{\"instanceId\":\"p2-fig\",\"shipDefId\":\"FIG\",\"createdTurn\":4}]},\"voidShipsByPlayerId\":{\"p1\":[],\"p2\":[]},\"visibleDice\":{\"diceRoll\":4,\"baseDiceRoll\":4,\"effectiveDiceRoll\":4,\"effectiveDiceRollByPlayerId\":{\"p1\":4,\"p2\":4},\"chronoswarmRolls\":[],\"cubeDiceValueByPlayerId\":{}},\"lastTurnStats\":{\"netByPlayerId\":{},\"damageByPlayerId\":{},\"healByPlayerId\":{}},\"controllersByPlayerId\":{},\"winStreakBonus\":{\"appliedCount\":0,\"recipientPlayerId\":null},\"savedLinesByPlayerId\":{\"p1\":60,\"p2\":30},\"joiningLinesByPlayerId\":{\"p1\":30,\"p2\":15},\"bonusLinesByPlayerId\":{\"p1\":0,\"p2\":0},\"bonusLinesOnEvenByPlayerId\":{\"p1\":0,\"p2\":0},\"joiningBonusLinesByPlayerId\":{\"p1\":0,\"p2\":0},\"bonusBreakdownByPlayerId\":{\"p1\":[],\"p2\":[]},\"presentationEvents\":{\"shipActivationCueBatches\":[]},\"ancient\":{\"schemaVersion\":1,\"energyByPlayerId\":{\"p1\":{\"battleTurnNumber\":null,\"pool\":{\"green\":0,\"red\":0,\"blue\":0},\"sources\":[]},\"p2\":{\"battleTurnNumber\":8,\"pool\":{\"green\":3,\"red\":3,\"blue\":1},\"sources\":[]}},\"solarLedgerByPlayerId\":{\"p1\":{\"battleTurnNumber\":null,\"entries\":[]},\"p2\":{\"battleTurnNumber\":null,\"entries\":[]}},\"materializedSimulacrumFleetInstanceIdsByPlayerId\":{\"p1\":[],\"p2\":[]},\"materializedSimulacrumLedgerEntryIdsByPlayerId\":{\"p1\":[],\"p2\":[]}},\"thisTurn\":{\"identity\":{\"gameId\":\"perf-representative-reveal\",\"turnNumber\":8,\"phaseKey\":\"battle.reveal\",\"sourceContextKey\":\"2821ce7d53b3bd83\"},\"battleLog\":{\"turnNumber\":8,\"diceValue\":null,\"buildLinesByPlayerId\":{\"p1\":[],\"p2\":[]},\"battleLinesByPlayerId\":{\"p1\":[],\"p2\":[]},\"concealedBuildPlayerIds\":[]},\"estimatesByPlayerId\":{\"p1\":{\"status\":\"estimated\",\"identity\":{\"sourceContextKey\":\"b0b9139edf1a7399\",\"draftKey\":\"5b9bc4ba528108e4\"},\"damage\":{\"total\":7,\"rows\":[{\"rowKind\":\"ship\",\"label\":\"Frigate\",\"count\":1,\"amount\":6,\"amountText\":\"6\"},{\"rowKind\":\"ship\",\"label\":\"Fighter\",\"count\":1,\"amount\":1,\"amountText\":\"1\"}]},\"healing\":{\"total\":6,\"rows\":[{\"rowKind\":\"adjustment\",\"label\":\"Science Vessel\",\"amount\":3,\"amountText\":\"3\"},{\"rowKind\":\"ship\",\"label\":\"Frigate\",\"count\":1,\"amount\":2,\"amountText\":\"2\"},{\"rowKind\":\"ship\",\"label\":\"Defender\",\"count\":1,\"amount\":1,\"amountText\":\"1\"}]},\"chargeDeclarationUncertain\":true},\"p2\":{\"status\":\"estimated\",\"identity\":{\"sourceContextKey\":\"9fdb847529043679\",\"draftKey\":\"5b9bc4ba528108e4\"},\"damage\":{\"total\":1,\"rows\":[{\"rowKind\":\"ship\",\"label\":\"Fighter\",\"count\":1,\"amount\":1,\"amountText\":\"1\"}]},\"healing\":{\"total\":1,\"rows\":[{\"rowKind\":\"ship\",\"label\":\"Defender\",\"count\":1,\"amount\":1,\"amountText\":\"1\"}]},\"chargeDeclarationUncertain\":true,\"withAutocast\":{\"damage\":{\"total\":8,\"rows\":[{\"rowKind\":\"solar_power\",\"solarPowerId\":\"SSUP\",\"label\":\"Supernova\",\"count\":1,\"amount\":7,\"amountText\":\"7\"},{\"rowKind\":\"ship\",\"label\":\"Fighter\",\"count\":1,\"amount\":1,\"amountText\":\"1\"}]},\"healing\":{\"total\":9,\"rows\":[{\"rowKind\":\"solar_power\",\"solarPowerId\":\"SSTA\",\"label\":\"Star Birth\",\"count\":1,\"amount\":8,\"amountText\":\"8\"},{\"rowKind\":\"ship\",\"label\":\"Defender\",\"count\":1,\"amount\":1,\"amountText\":\"1\"}]}},\"otherSolarPowersPossible\":false}}}},\"requester\":{\"playerId\":\"p2\",\"availableActions\":[],\"winStreakReset\":{\"canRestart\":false,\"lifecycle\":null},\"buildEconomy\":{\"ordinaryLinesAvailable\":30,\"joiningLinesAvailable\":15,\"baseRollLines\":4,\"ordinaryBonusLines\":0,\"ordinaryBonusLinesOnEven\":0,\"joiningBonusLines\":0,\"chronoswarmBonusLines\":0,\"linesDistributed\":false},\"buildEconomyByPlayerId\":{\"p1\":{\"ordinaryLinesAvailable\":60,\"joiningLinesAvailable\":30,\"baseRollLines\":4,\"ordinaryBonusLines\":0,\"ordinaryBonusLinesOnEven\":0,\"joiningBonusLines\":0,\"chronoswarmBonusLines\":0,\"linesDistributed\":false},\"p2\":{\"ordinaryLinesAvailable\":30,\"joiningLinesAvailable\":15,\"baseRollLines\":4,\"ordinaryBonusLines\":0,\"ordinaryBonusLinesOnEven\":0,\"joiningBonusLines\":0,\"chronoswarmBonusLines\":0,\"linesDistributed\":false}},\"lastTurnDamageDealtBreakdownByPlayerId\":{},\"lastTurnHealingReceivedBreakdownByPlayerId\":{},\"presentationEvents\":{\"shipActivationCueBatches\":[]},\"thisTurn\":{\"currentProjection\":{\"status\":\"estimated\",\"identity\":{\"gameId\":\"perf-representative-reveal\",\"turnNumber\":8,\"phaseKey\":\"battle.reveal\",\"sourceContextKey\":\"e60e0bbc5d4ff624\",\"draftKey\":\"5b9bc4ba528108e4\"},\"damage\":{\"total\":1,\"rows\":[{\"rowKind\":\"ship\",\"label\":\"Fighter\",\"count\":1,\"amount\":1,\"amountText\":\"1\"}]},\"healing\":{\"total\":1,\"rows\":[{\"rowKind\":\"ship\",\"label\":\"Defender\",\"count\":1,\"amount\":1,\"amountText\":\"1\"}]},\"withAutocast\":{\"damage\":{\"total\":8,\"rows\":[{\"rowKind\":\"solar_power\",\"solarPowerId\":\"SSUP\",\"label\":\"Supernova\",\"count\":1,\"amount\":7,\"amountText\":\"7\"},{\"rowKind\":\"ship\",\"label\":\"Fighter\",\"count\":1,\"amount\":1,\"amountText\":\"1\"}]},\"healing\":{\"total\":9,\"rows\":[{\"rowKind\":\"solar_power\",\"solarPowerId\":\"SSTA\",\"label\":\"Star Birth\",\"count\":1,\"amount\":8,\"amountText\":\"8\"},{\"rowKind\":\"ship\",\"label\":\"Defender\",\"count\":1,\"amount\":1,\"amountText\":\"1\"}]}}}}},\"result\":{\"winnerPlayerId\":null,\"resultReason\":null}}"
  },
  {
    "name": "8-ship-reveal-spec",
    "state": {
      "gameId": "perf-representative-reveal",
      "status": "active",
      "stateRevision": 12,
      "players": [
        {
          "id": "p1",
          "name": "One",
          "role": "player",
          "faction": "xenite",
          "health": 20,
          "lines": 60,
          "joiningLines": 30
        },
        {
          "id": "p2",
          "name": "Two",
          "role": "player",
          "faction": "ancient",
          "health": 18,
          "lines": 30,
          "joiningLines": 15
        },
        {
          "id": "spec",
          "name": "Watcher",
          "role": "spectator",
          "faction": null
        }
      ],
      "gameData": {
        "turnNumber": 8,
        "currentPhase": "battle",
        "currentSubPhase": "reveal",
        "phaseReadiness": [],
        "ships": {
          "p1": [
            {
              "instanceId": "p1-def",
              "shipDefId": "DEF",
              "createdTurn": 4
            },
            {
              "instanceId": "p1-fig",
              "shipDefId": "FIG",
              "createdTurn": 4
            },
            {
              "instanceId": "p1-com",
              "shipDefId": "COM",
              "createdTurn": 4
            },
            {
              "instanceId": "p1-fri",
              "shipDefId": "FRI",
              "createdTurn": 4
            },
            {
              "instanceId": "p1-sci",
              "shipDefId": "SCI",
              "createdTurn": 4
            },
            {
              "instanceId": "p1-sol",
              "shipDefId": "SOL",
              "createdTurn": 4,
              "chargesCurrent": 1
            }
          ],
          "p2": [
            {
              "instanceId": "p2-def",
              "shipDefId": "DEF",
              "createdTurn": 4
            },
            {
              "instanceId": "p2-fig",
              "shipDefId": "FIG",
              "createdTurn": 4
            }
          ]
        },
        "voidShipsByPlayerId": {
          "p1": [],
          "p2": []
        },
        "powerMemory": {
          "onceOnlyFired": {},
          "frigateTriggerByInstanceId": {
            "p1-fri": 4
          },
          "quantumMysticRevealByInstanceId": {}
        },
        "ancient": {
          "schemaVersion": 1,
          "energyByPlayerId": {
            "p2": {
              "battleTurnNumber": 8,
              "pool": {
                "green": 3,
                "red": 3,
                "blue": 1
              },
              "sources": []
            }
          },
          "acceptedDeclarationByPlayerId": {},
          "solarLedgerByPlayerId": {},
          "pendingSimulacrumCopies": [],
          "pendingBlackHoleDestructions": []
        },
        "turnData": {
          "turnNumber": 8,
          "currentMajorPhase": "battle",
          "currentSubPhase": "reveal",
          "commitments": {},
          "baseDiceRoll": 4,
          "diceRoll": 4,
          "effectiveDiceRoll": 4,
          "effectiveDiceRollByPlayerId": {
            "p1": 4,
            "p2": 4
          },
          "diceOverrideSourceByPlayerId": {
            "p1": "main",
            "p2": "main"
          },
          "chronoswarmRolls": [],
          "drawingPreludeByPlayerId": {
            "p1": {
              "turnNumber": 8,
              "requiredPassCount": 1,
              "activePassIndex": 1,
              "status": "complete",
              "eligibleSourcePowers": [],
              "resolvedSourcePowerKeysByPass": {}
            },
            "p2": {
              "turnNumber": 8,
              "requiredPassCount": 1,
              "activePassIndex": 1,
              "status": "complete",
              "eligibleSourcePowers": [],
              "resolvedSourcePowerKeysByPass": {}
            }
          },
          "buildDrawingPublicFleetByPlayerId": {
            "p1": [
              {
                "instanceId": "p1-def",
                "shipDefId": "DEF",
                "createdTurn": 4
              },
              {
                "instanceId": "p1-fig",
                "shipDefId": "FIG",
                "createdTurn": 4
              },
              {
                "instanceId": "p1-com",
                "shipDefId": "COM",
                "createdTurn": 4
              },
              {
                "instanceId": "p1-fri",
                "shipDefId": "FRI",
                "createdTurn": 4
              },
              {
                "instanceId": "p1-sci",
                "shipDefId": "SCI",
                "createdTurn": 4
              },
              {
                "instanceId": "p1-sol",
                "shipDefId": "SOL",
                "createdTurn": 4,
                "chargesCurrent": 1
              }
            ],
            "p2": [
              {
                "instanceId": "p2-def",
                "shipDefId": "DEF",
                "createdTurn": 4
              },
              {
                "instanceId": "p2-fig",
                "shipDefId": "FIG",
                "createdTurn": 4
              }
            ]
          },
          "buildDrawingPublicSavedResourcesByPlayerId": {
            "p1": {
              "savedLines": 60,
              "savedJoiningLines": 30
            },
            "p2": {
              "savedLines": 30,
              "savedJoiningLines": 15
            }
          },
          "ancientBattleRevealPreparedTurnNumber": 8
        }
      },
      "actions": [],
      "battleLogScratch": {
        "currentTurnCapture": null,
        "lastFinalizedTurnNumber": 7,
        "archiveCheckpoint": null
      }
    },
    "viewer": "spec",
    "nowMs": 1800000000000,
    "json": "{\"gameId\":\"perf-representative-reveal\",\"status\":\"active\",\"stateRevision\":12,\"players\":[{\"id\":\"p1\",\"name\":\"One\",\"role\":\"player\",\"faction\":\"xenite\",\"health\":20,\"lines\":60,\"joiningLines\":30,\"isReady\":false},{\"id\":\"p2\",\"name\":\"Two\",\"role\":\"player\",\"faction\":\"ancient\",\"health\":18,\"lines\":30,\"joiningLines\":15,\"isReady\":false},{\"id\":\"spec\",\"name\":\"Watcher\",\"role\":\"spectator\",\"faction\":null,\"isReady\":false}],\"gameData\":{\"turnNumber\":8,\"currentPhase\":\"battle\",\"currentSubPhase\":\"reveal\",\"phaseReadiness\":[],\"ships\":{\"p1\":[{\"instanceId\":\"p1-def\",\"shipDefId\":\"DEF\",\"createdTurn\":4},{\"instanceId\":\"p1-fig\",\"shipDefId\":\"FIG\",\"createdTurn\":4},{\"instanceId\":\"p1-com\",\"shipDefId\":\"COM\",\"createdTurn\":4},{\"instanceId\":\"p1-fri\",\"shipDefId\":\"FRI\",\"createdTurn\":4},{\"instanceId\":\"p1-sci\",\"shipDefId\":\"SCI\",\"createdTurn\":4},{\"instanceId\":\"p1-sol\",\"shipDefId\":\"SOL\",\"createdTurn\":4,\"chargesCurrent\":1}],\"p2\":[{\"instanceId\":\"p2-def\",\"shipDefId\":\"DEF\",\"createdTurn\":4},{\"instanceId\":\"p2-fig\",\"shipDefId\":\"FIG\",\"createdTurn\":4}]},\"voidShipsByPlayerId\":{\"p1\":[],\"p2\":[]},\"powerMemory\":{\"onceOnlyFired\":{},\"frigateTriggerByInstanceId\":{\"p1-fri\":4},\"quantumMysticRevealByInstanceId\":{}},\"turnData\":{\"turnNumber\":8,\"currentMajorPhase\":\"battle\",\"currentSubPhase\":\"reveal\",\"commitments\":{},\"baseDiceRoll\":4,\"diceRoll\":4,\"effectiveDiceRoll\":4,\"effectiveDiceRollByPlayerId\":{\"p1\":4,\"p2\":4},\"diceOverrideSourceByPlayerId\":{\"p1\":\"main\",\"p2\":\"main\"},\"chronoswarmRolls\":[],\"buildDrawingPublicSavedResourcesByPlayerId\":{\"p1\":{\"savedLines\":60,\"savedJoiningLines\":30},\"p2\":{\"savedLines\":30,\"savedJoiningLines\":15}},\"chronoswarmCountByPlayerId\":{},\"pendingKnoRerollChoiceByPassByPlayerId\":{},\"pendingCubeDiceChoiceByPlayerId\":{}}},\"actions\":[],\"currentPhase\":\"battle\",\"currentSubPhase\":\"reveal\",\"clock\":null,\"meta\":{\"turnNumber\":8,\"phaseKey\":\"battle.reveal\",\"subPhaseKey\":\"reveal\"},\"publicState\":{\"players\":[{\"id\":\"p1\",\"name\":\"One\",\"role\":\"player\",\"faction\":\"xenite\",\"health\":20,\"lines\":60,\"joiningLines\":30,\"isReady\":false,\"maxHealth\":35},{\"id\":\"p2\",\"name\":\"Two\",\"role\":\"player\",\"faction\":\"ancient\",\"health\":18,\"lines\":30,\"joiningLines\":15,\"isReady\":false,\"maxHealth\":35},{\"id\":\"spec\",\"name\":\"Watcher\",\"role\":\"spectator\",\"faction\":null,\"isReady\":false,\"maxHealth\":35}],\"phaseReadiness\":[],\"clock\":null,\"ships\":{\"p1\":[{\"instanceId\":\"p1-def\",\"shipDefId\":\"DEF\",\"createdTurn\":4},{\"instanceId\":\"p1-fig\",\"shipDefId\":\"FIG\",\"createdTurn\":4},{\"instanceId\":\"p1-com\",\"shipDefId\":\"COM\",\"createdTurn\":4},{\"instanceId\":\"p1-fri\",\"shipDefId\":\"FRI\",\"createdTurn\":4},{\"instanceId\":\"p1-sci\",\"shipDefId\":\"SCI\",\"createdTurn\":4},{\"instanceId\":\"p1-sol\",\"shipDefId\":\"SOL\",\"createdTurn\":4,\"chargesCurrent\":1}],\"p2\":[{\"instanceId\":\"p2-def\",\"shipDefId\":\"DEF\",\"createdTurn\":4},{\"instanceId\":\"p2-fig\",\"shipDefId\":\"FIG\",\"createdTurn\":4}]},\"voidShipsByPlayerId\":{\"p1\":[],\"p2\":[]},\"visibleDice\":{\"diceRoll\":4,\"baseDiceRoll\":4,\"effectiveDiceRoll\":4,\"effectiveDiceRollByPlayerId\":{\"p1\":4,\"p2\":4},\"chronoswarmRolls\":[],\"cubeDiceValueByPlayerId\":{}},\"lastTurnStats\":{\"netByPlayerId\":{},\"damageByPlayerId\":{},\"healByPlayerId\":{}},\"controllersByPlayerId\":{},\"winStreakBonus\":{\"appliedCount\":0,\"recipientPlayerId\":null},\"savedLinesByPlayerId\":{\"p1\":60,\"p2\":30},\"joiningLinesByPlayerId\":{\"p1\":30,\"p2\":15},\"bonusLinesByPlayerId\":{\"p1\":0,\"p2\":0},\"bonusLinesOnEvenByPlayerId\":{\"p1\":0,\"p2\":0},\"joiningBonusLinesByPlayerId\":{\"p1\":0,\"p2\":0},\"bonusBreakdownByPlayerId\":{\"p1\":[],\"p2\":[]},\"presentationEvents\":{\"shipActivationCueBatches\":[]},\"ancient\":{\"schemaVersion\":1,\"energyByPlayerId\":{\"p1\":{\"battleTurnNumber\":null,\"pool\":{\"green\":0,\"red\":0,\"blue\":0},\"sources\":[]},\"p2\":{\"battleTurnNumber\":8,\"pool\":{\"green\":3,\"red\":3,\"blue\":1},\"sources\":[]}},\"solarLedgerByPlayerId\":{\"p1\":{\"battleTurnNumber\":null,\"entries\":[]},\"p2\":{\"battleTurnNumber\":null,\"entries\":[]}},\"materializedSimulacrumFleetInstanceIdsByPlayerId\":{\"p1\":[],\"p2\":[]},\"materializedSimulacrumLedgerEntryIdsByPlayerId\":{\"p1\":[],\"p2\":[]}},\"thisTurn\":{\"identity\":{\"gameId\":\"perf-representative-reveal\",\"turnNumber\":8,\"phaseKey\":\"battle.reveal\",\"sourceContextKey\":\"2821ce7d53b3bd83\"},\"battleLog\":{\"turnNumber\":8,\"diceValue\":null,\"buildLinesByPlayerId\":{\"p1\":[],\"p2\":[]},\"battleLinesByPlayerId\":{\"p1\":[],\"p2\":[]},\"concealedBuildPlayerIds\":[]},\"estimatesByPlayerId\":{\"p1\":{\"status\":\"estimated\",\"identity\":{\"sourceContextKey\":\"b0b9139edf1a7399\",\"draftKey\":\"5b9bc4ba528108e4\"},\"damage\":{\"total\":7,\"rows\":[{\"rowKind\":\"ship\",\"label\":\"Frigate\",\"count\":1,\"amount\":6,\"amountText\":\"6\"},{\"rowKind\":\"ship\",\"label\":\"Fighter\",\"count\":1,\"amount\":1,\"amountText\":\"1\"}]},\"healing\":{\"total\":6,\"rows\":[{\"rowKind\":\"adjustment\",\"label\":\"Science Vessel\",\"amount\":3,\"amountText\":\"3\"},{\"rowKind\":\"ship\",\"label\":\"Frigate\",\"count\":1,\"amount\":2,\"amountText\":\"2\"},{\"rowKind\":\"ship\",\"label\":\"Defender\",\"count\":1,\"amount\":1,\"amountText\":\"1\"}]},\"chargeDeclarationUncertain\":true},\"p2\":{\"status\":\"estimated\",\"identity\":{\"sourceContextKey\":\"9fdb847529043679\",\"draftKey\":\"5b9bc4ba528108e4\"},\"damage\":{\"total\":1,\"rows\":[{\"rowKind\":\"ship\",\"label\":\"Fighter\",\"count\":1,\"amount\":1,\"amountText\":\"1\"}]},\"healing\":{\"total\":1,\"rows\":[{\"rowKind\":\"ship\",\"label\":\"Defender\",\"count\":1,\"amount\":1,\"amountText\":\"1\"}]},\"chargeDeclarationUncertain\":true,\"withAutocast\":{\"damage\":{\"total\":8,\"rows\":[{\"rowKind\":\"solar_power\",\"solarPowerId\":\"SSUP\",\"label\":\"Supernova\",\"count\":1,\"amount\":7,\"amountText\":\"7\"},{\"rowKind\":\"ship\",\"label\":\"Fighter\",\"count\":1,\"amount\":1,\"amountText\":\"1\"}]},\"healing\":{\"total\":9,\"rows\":[{\"rowKind\":\"solar_power\",\"solarPowerId\":\"SSTA\",\"label\":\"Star Birth\",\"count\":1,\"amount\":8,\"amountText\":\"8\"},{\"rowKind\":\"ship\",\"label\":\"Defender\",\"count\":1,\"amount\":1,\"amountText\":\"1\"}]}},\"otherSolarPowersPossible\":false}}}},\"requester\":{\"playerId\":\"spec\",\"availableActions\":[],\"winStreakReset\":{\"canRestart\":false,\"lifecycle\":null},\"buildEconomy\":null,\"buildEconomyByPlayerId\":{\"p1\":{\"ordinaryLinesAvailable\":60,\"joiningLinesAvailable\":30,\"baseRollLines\":4,\"ordinaryBonusLines\":0,\"ordinaryBonusLinesOnEven\":0,\"joiningBonusLines\":0,\"chronoswarmBonusLines\":0,\"linesDistributed\":false},\"p2\":{\"ordinaryLinesAvailable\":30,\"joiningLinesAvailable\":15,\"baseRollLines\":4,\"ordinaryBonusLines\":0,\"ordinaryBonusLinesOnEven\":0,\"joiningBonusLines\":0,\"chronoswarmBonusLines\":0,\"linesDistributed\":false}},\"lastTurnDamageDealtBreakdownByPlayerId\":{},\"lastTurnHealingReceivedBreakdownByPlayerId\":{},\"presentationEvents\":{\"shipActivationCueBatches\":[]},\"thisTurn\":null},\"result\":{\"winnerPlayerId\":null,\"resultReason\":null}}"
  },
  {
    "name": "27-ship-drawing-p1",
    "state": {
      "gameId": "perf-complex-drawing",
      "status": "active",
      "stateRevision": 12,
      "players": [
        {
          "id": "p1",
          "name": "One",
          "role": "player",
          "faction": "xenite",
          "health": 20,
          "lines": 60,
          "joiningLines": 30
        },
        {
          "id": "p2",
          "name": "Two",
          "role": "player",
          "faction": "ancient",
          "health": 18,
          "lines": 30,
          "joiningLines": 15
        },
        {
          "id": "spec",
          "name": "Watcher",
          "role": "spectator",
          "faction": null
        }
      ],
      "gameData": {
        "turnNumber": 8,
        "currentPhase": "build",
        "currentSubPhase": "drawing",
        "phaseReadiness": [],
        "ships": {
          "p1": [
            {
              "instanceId": "p1-def",
              "shipDefId": "DEF",
              "createdTurn": 4
            },
            {
              "instanceId": "p1-fig",
              "shipDefId": "FIG",
              "createdTurn": 4
            },
            {
              "instanceId": "p1-com",
              "shipDefId": "COM",
              "createdTurn": 4
            },
            {
              "instanceId": "p1-fri",
              "shipDefId": "FRI",
              "createdTurn": 4
            },
            {
              "instanceId": "p1-sci",
              "shipDefId": "SCI",
              "createdTurn": 4
            },
            {
              "instanceId": "p1-sol",
              "shipDefId": "SOL",
              "createdTurn": 4,
              "chargesCurrent": 1
            },
            {
              "instanceId": "xen-0",
              "shipDefId": "XEN",
              "createdTurn": 4
            },
            {
              "instanceId": "xen-1",
              "shipDefId": "XEN",
              "createdTurn": 4
            },
            {
              "instanceId": "xen-2",
              "shipDefId": "XEN",
              "createdTurn": 4
            },
            {
              "instanceId": "xen-3",
              "shipDefId": "XEN",
              "createdTurn": 4
            },
            {
              "instanceId": "xen-4",
              "shipDefId": "XEN",
              "createdTurn": 4
            },
            {
              "instanceId": "evo-1",
              "shipDefId": "EVO",
              "createdTurn": 4
            },
            {
              "instanceId": "evo-2",
              "shipDefId": "EVO",
              "createdTurn": 4
            },
            {
              "instanceId": "queen",
              "shipDefId": "QUE",
              "createdTurn": 4
            },
            {
              "instanceId": "dre-1",
              "shipDefId": "DRE",
              "createdTurn": 4
            },
            {
              "instanceId": "dre-2",
              "shipDefId": "DRE",
              "createdTurn": 4
            },
            {
              "instanceId": "sci-2",
              "shipDefId": "SCI",
              "createdTurn": 4
            },
            {
              "instanceId": "sol-0",
              "shipDefId": "SOL",
              "createdTurn": 4,
              "chargesCurrent": 0
            }
          ],
          "p2": [
            {
              "instanceId": "p2-def",
              "shipDefId": "DEF",
              "createdTurn": 4
            },
            {
              "instanceId": "p2-fig",
              "shipDefId": "FIG",
              "createdTurn": 4
            },
            {
              "instanceId": "enemy-0",
              "shipDefId": "FIG",
              "createdTurn": 4
            },
            {
              "instanceId": "enemy-1",
              "shipDefId": "FIG",
              "createdTurn": 4
            },
            {
              "instanceId": "enemy-2",
              "shipDefId": "FIG",
              "createdTurn": 4
            },
            {
              "instanceId": "enemy-3",
              "shipDefId": "FIG",
              "createdTurn": 4
            },
            {
              "instanceId": "enemy-hve",
              "shipDefId": "HVE",
              "createdTurn": 4
            },
            {
              "instanceId": "enemy-dsw",
              "shipDefId": "DSW",
              "createdTurn": 4
            },
            {
              "instanceId": "enemy-sol",
              "shipDefId": "SOL",
              "createdTurn": 4,
              "chargesCurrent": 3
            },
            {
              "instanceId": "enemy-qua",
              "shipDefId": "QUA",
              "createdTurn": 4,
              "permanentConfiguration": {
                "selectedNumber": 4
              }
            }
          ]
        },
        "voidShipsByPlayerId": {
          "p1": [],
          "p2": []
        },
        "powerMemory": {
          "onceOnlyFired": {},
          "frigateTriggerByInstanceId": {
            "p1-fri": 4
          },
          "quantumMysticRevealByInstanceId": {}
        },
        "ancient": {
          "schemaVersion": 1,
          "energyByPlayerId": {},
          "acceptedDeclarationByPlayerId": {},
          "solarLedgerByPlayerId": {},
          "pendingSimulacrumCopies": [],
          "pendingBlackHoleDestructions": []
        },
        "turnData": {
          "turnNumber": 8,
          "currentMajorPhase": "build",
          "currentSubPhase": "drawing",
          "commitments": {},
          "baseDiceRoll": 4,
          "diceRoll": 4,
          "effectiveDiceRoll": 4,
          "effectiveDiceRollByPlayerId": {
            "p1": 4,
            "p2": 4
          },
          "diceOverrideSourceByPlayerId": {
            "p1": "main",
            "p2": "main"
          },
          "chronoswarmRolls": [],
          "drawingPreludeByPlayerId": {
            "p1": {
              "turnNumber": 8,
              "requiredPassCount": 1,
              "activePassIndex": 1,
              "status": "complete",
              "eligibleSourcePowers": [],
              "resolvedSourcePowerKeysByPass": {}
            },
            "p2": {
              "turnNumber": 8,
              "requiredPassCount": 1,
              "activePassIndex": 1,
              "status": "complete",
              "eligibleSourcePowers": [],
              "resolvedSourcePowerKeysByPass": {}
            }
          },
          "buildDrawingPublicFleetByPlayerId": {
            "p1": [
              {
                "instanceId": "p1-def",
                "shipDefId": "DEF",
                "createdTurn": 4
              },
              {
                "instanceId": "p1-fig",
                "shipDefId": "FIG",
                "createdTurn": 4
              },
              {
                "instanceId": "p1-com",
                "shipDefId": "COM",
                "createdTurn": 4
              },
              {
                "instanceId": "p1-fri",
                "shipDefId": "FRI",
                "createdTurn": 4
              },
              {
                "instanceId": "p1-sci",
                "shipDefId": "SCI",
                "createdTurn": 4
              },
              {
                "instanceId": "p1-sol",
                "shipDefId": "SOL",
                "createdTurn": 4,
                "chargesCurrent": 1
              },
              {
                "instanceId": "xen-0",
                "shipDefId": "XEN",
                "createdTurn": 4
              },
              {
                "instanceId": "xen-1",
                "shipDefId": "XEN",
                "createdTurn": 4
              },
              {
                "instanceId": "xen-2",
                "shipDefId": "XEN",
                "createdTurn": 4
              },
              {
                "instanceId": "xen-3",
                "shipDefId": "XEN",
                "createdTurn": 4
              },
              {
                "instanceId": "xen-4",
                "shipDefId": "XEN",
                "createdTurn": 4
              },
              {
                "instanceId": "evo-1",
                "shipDefId": "EVO",
                "createdTurn": 4
              },
              {
                "instanceId": "evo-2",
                "shipDefId": "EVO",
                "createdTurn": 4
              },
              {
                "instanceId": "queen",
                "shipDefId": "QUE",
                "createdTurn": 4
              },
              {
                "instanceId": "dre-1",
                "shipDefId": "DRE",
                "createdTurn": 4
              },
              {
                "instanceId": "dre-2",
                "shipDefId": "DRE",
                "createdTurn": 4
              },
              {
                "instanceId": "sci-2",
                "shipDefId": "SCI",
                "createdTurn": 4
              },
              {
                "instanceId": "sol-0",
                "shipDefId": "SOL",
                "createdTurn": 4,
                "chargesCurrent": 0
              }
            ],
            "p2": [
              {
                "instanceId": "p2-def",
                "shipDefId": "DEF",
                "createdTurn": 4
              },
              {
                "instanceId": "p2-fig",
                "shipDefId": "FIG",
                "createdTurn": 4
              },
              {
                "instanceId": "enemy-0",
                "shipDefId": "FIG",
                "createdTurn": 4
              },
              {
                "instanceId": "enemy-1",
                "shipDefId": "FIG",
                "createdTurn": 4
              },
              {
                "instanceId": "enemy-2",
                "shipDefId": "FIG",
                "createdTurn": 4
              },
              {
                "instanceId": "enemy-3",
                "shipDefId": "FIG",
                "createdTurn": 4
              },
              {
                "instanceId": "enemy-hve",
                "shipDefId": "HVE",
                "createdTurn": 4
              },
              {
                "instanceId": "enemy-dsw",
                "shipDefId": "DSW",
                "createdTurn": 4
              },
              {
                "instanceId": "enemy-sol",
                "shipDefId": "SOL",
                "createdTurn": 4,
                "chargesCurrent": 3
              },
              {
                "instanceId": "enemy-qua",
                "shipDefId": "QUA",
                "createdTurn": 4,
                "permanentConfiguration": {
                  "selectedNumber": 4
                }
              }
            ]
          },
          "buildDrawingPublicSavedResourcesByPlayerId": {
            "p1": {
              "savedLines": 60,
              "savedJoiningLines": 30
            },
            "p2": {
              "savedLines": 30,
              "savedJoiningLines": 15
            }
          }
        }
      },
      "actions": [],
      "battleLogScratch": {
        "currentTurnCapture": null,
        "lastFinalizedTurnNumber": 7,
        "archiveCheckpoint": null
      }
    },
    "viewer": "p1",
    "nowMs": 1800000000000,
    "json": "{\"gameId\":\"perf-complex-drawing\",\"status\":\"active\",\"stateRevision\":12,\"players\":[{\"id\":\"p1\",\"name\":\"One\",\"role\":\"player\",\"faction\":\"xenite\",\"health\":20,\"lines\":60,\"joiningLines\":30,\"isReady\":false},{\"id\":\"p2\",\"name\":\"Two\",\"role\":\"player\",\"faction\":\"ancient\",\"health\":18,\"lines\":30,\"joiningLines\":15,\"isReady\":false},{\"id\":\"spec\",\"name\":\"Watcher\",\"role\":\"spectator\",\"faction\":null,\"isReady\":false}],\"gameData\":{\"turnNumber\":8,\"currentPhase\":\"build\",\"currentSubPhase\":\"drawing\",\"phaseReadiness\":[],\"ships\":{\"p1\":[{\"instanceId\":\"p1-def\",\"shipDefId\":\"DEF\",\"createdTurn\":4},{\"instanceId\":\"p1-fig\",\"shipDefId\":\"FIG\",\"createdTurn\":4},{\"instanceId\":\"p1-com\",\"shipDefId\":\"COM\",\"createdTurn\":4},{\"instanceId\":\"p1-fri\",\"shipDefId\":\"FRI\",\"createdTurn\":4},{\"instanceId\":\"p1-sci\",\"shipDefId\":\"SCI\",\"createdTurn\":4},{\"instanceId\":\"p1-sol\",\"shipDefId\":\"SOL\",\"createdTurn\":4,\"chargesCurrent\":1},{\"instanceId\":\"xen-0\",\"shipDefId\":\"XEN\",\"createdTurn\":4},{\"instanceId\":\"xen-1\",\"shipDefId\":\"XEN\",\"createdTurn\":4},{\"instanceId\":\"xen-2\",\"shipDefId\":\"XEN\",\"createdTurn\":4},{\"instanceId\":\"xen-3\",\"shipDefId\":\"XEN\",\"createdTurn\":4},{\"instanceId\":\"xen-4\",\"shipDefId\":\"XEN\",\"createdTurn\":4},{\"instanceId\":\"evo-1\",\"shipDefId\":\"EVO\",\"createdTurn\":4},{\"instanceId\":\"evo-2\",\"shipDefId\":\"EVO\",\"createdTurn\":4},{\"instanceId\":\"queen\",\"shipDefId\":\"QUE\",\"createdTurn\":4},{\"instanceId\":\"dre-1\",\"shipDefId\":\"DRE\",\"createdTurn\":4},{\"instanceId\":\"dre-2\",\"shipDefId\":\"DRE\",\"createdTurn\":4},{\"instanceId\":\"sci-2\",\"shipDefId\":\"SCI\",\"createdTurn\":4},{\"instanceId\":\"sol-0\",\"shipDefId\":\"SOL\",\"createdTurn\":4,\"chargesCurrent\":0}],\"p2\":[{\"instanceId\":\"p2-def\",\"shipDefId\":\"DEF\",\"createdTurn\":4},{\"instanceId\":\"p2-fig\",\"shipDefId\":\"FIG\",\"createdTurn\":4},{\"instanceId\":\"enemy-0\",\"shipDefId\":\"FIG\",\"createdTurn\":4},{\"instanceId\":\"enemy-1\",\"shipDefId\":\"FIG\",\"createdTurn\":4},{\"instanceId\":\"enemy-2\",\"shipDefId\":\"FIG\",\"createdTurn\":4},{\"instanceId\":\"enemy-3\",\"shipDefId\":\"FIG\",\"createdTurn\":4},{\"instanceId\":\"enemy-hve\",\"shipDefId\":\"HVE\",\"createdTurn\":4},{\"instanceId\":\"enemy-dsw\",\"shipDefId\":\"DSW\",\"createdTurn\":4},{\"instanceId\":\"enemy-sol\",\"shipDefId\":\"SOL\",\"createdTurn\":4,\"chargesCurrent\":3},{\"instanceId\":\"enemy-qua\",\"shipDefId\":\"QUA\",\"createdTurn\":4,\"permanentConfiguration\":{\"selectedNumber\":4}}]},\"voidShipsByPlayerId\":{\"p1\":[],\"p2\":[]},\"powerMemory\":{\"onceOnlyFired\":{},\"frigateTriggerByInstanceId\":{\"p1-fri\":4},\"quantumMysticRevealByInstanceId\":{}},\"turnData\":{\"turnNumber\":8,\"currentMajorPhase\":\"build\",\"currentSubPhase\":\"drawing\",\"commitments\":{},\"baseDiceRoll\":4,\"diceRoll\":4,\"effectiveDiceRoll\":4,\"effectiveDiceRollByPlayerId\":{\"p1\":4,\"p2\":4},\"diceOverrideSourceByPlayerId\":{\"p1\":\"main\",\"p2\":\"main\"},\"chronoswarmRolls\":[],\"buildDrawingPublicSavedResourcesByPlayerId\":{\"p1\":{\"savedLines\":60,\"savedJoiningLines\":30},\"p2\":{\"savedLines\":30,\"savedJoiningLines\":15}},\"chronoswarmCountByPlayerId\":{},\"pendingKnoRerollChoiceByPassByPlayerId\":{},\"pendingCubeDiceChoiceByPlayerId\":{}}},\"actions\":[],\"currentPhase\":\"build\",\"currentSubPhase\":\"drawing\",\"clock\":null,\"meta\":{\"turnNumber\":8,\"phaseKey\":\"build.drawing\",\"subPhaseKey\":\"drawing\"},\"publicState\":{\"players\":[{\"id\":\"p1\",\"name\":\"One\",\"role\":\"player\",\"faction\":\"xenite\",\"health\":20,\"lines\":60,\"joiningLines\":30,\"isReady\":false,\"maxHealth\":35},{\"id\":\"p2\",\"name\":\"Two\",\"role\":\"player\",\"faction\":\"ancient\",\"health\":18,\"lines\":30,\"joiningLines\":15,\"isReady\":false,\"maxHealth\":35},{\"id\":\"spec\",\"name\":\"Watcher\",\"role\":\"spectator\",\"faction\":null,\"isReady\":false,\"maxHealth\":35}],\"phaseReadiness\":[],\"clock\":null,\"ships\":{\"p1\":[{\"instanceId\":\"p1-def\",\"shipDefId\":\"DEF\",\"createdTurn\":4},{\"instanceId\":\"p1-fig\",\"shipDefId\":\"FIG\",\"createdTurn\":4},{\"instanceId\":\"p1-com\",\"shipDefId\":\"COM\",\"createdTurn\":4},{\"instanceId\":\"p1-fri\",\"shipDefId\":\"FRI\",\"createdTurn\":4},{\"instanceId\":\"p1-sci\",\"shipDefId\":\"SCI\",\"createdTurn\":4},{\"instanceId\":\"p1-sol\",\"shipDefId\":\"SOL\",\"createdTurn\":4,\"chargesCurrent\":1},{\"instanceId\":\"xen-0\",\"shipDefId\":\"XEN\",\"createdTurn\":4},{\"instanceId\":\"xen-1\",\"shipDefId\":\"XEN\",\"createdTurn\":4},{\"instanceId\":\"xen-2\",\"shipDefId\":\"XEN\",\"createdTurn\":4},{\"instanceId\":\"xen-3\",\"shipDefId\":\"XEN\",\"createdTurn\":4},{\"instanceId\":\"xen-4\",\"shipDefId\":\"XEN\",\"createdTurn\":4},{\"instanceId\":\"evo-1\",\"shipDefId\":\"EVO\",\"createdTurn\":4},{\"instanceId\":\"evo-2\",\"shipDefId\":\"EVO\",\"createdTurn\":4},{\"instanceId\":\"queen\",\"shipDefId\":\"QUE\",\"createdTurn\":4},{\"instanceId\":\"dre-1\",\"shipDefId\":\"DRE\",\"createdTurn\":4},{\"instanceId\":\"dre-2\",\"shipDefId\":\"DRE\",\"createdTurn\":4},{\"instanceId\":\"sci-2\",\"shipDefId\":\"SCI\",\"createdTurn\":4},{\"instanceId\":\"sol-0\",\"shipDefId\":\"SOL\",\"createdTurn\":4,\"chargesCurrent\":0}],\"p2\":[{\"instanceId\":\"p2-def\",\"shipDefId\":\"DEF\",\"createdTurn\":4},{\"instanceId\":\"p2-fig\",\"shipDefId\":\"FIG\",\"createdTurn\":4},{\"instanceId\":\"enemy-0\",\"shipDefId\":\"FIG\",\"createdTurn\":4},{\"instanceId\":\"enemy-1\",\"shipDefId\":\"FIG\",\"createdTurn\":4},{\"instanceId\":\"enemy-2\",\"shipDefId\":\"FIG\",\"createdTurn\":4},{\"instanceId\":\"enemy-3\",\"shipDefId\":\"FIG\",\"createdTurn\":4},{\"instanceId\":\"enemy-hve\",\"shipDefId\":\"HVE\",\"createdTurn\":4},{\"instanceId\":\"enemy-dsw\",\"shipDefId\":\"DSW\",\"createdTurn\":4},{\"instanceId\":\"enemy-sol\",\"shipDefId\":\"SOL\",\"createdTurn\":4,\"chargesCurrent\":3},{\"instanceId\":\"enemy-qua\",\"shipDefId\":\"QUA\",\"createdTurn\":4,\"permanentConfiguration\":{\"selectedNumber\":4}}]},\"voidShipsByPlayerId\":{\"p1\":[],\"p2\":[]},\"visibleDice\":{\"diceRoll\":4,\"baseDiceRoll\":4,\"effectiveDiceRoll\":4,\"effectiveDiceRollByPlayerId\":{\"p1\":4,\"p2\":4},\"chronoswarmRolls\":[],\"cubeDiceValueByPlayerId\":{}},\"lastTurnStats\":{\"netByPlayerId\":{},\"damageByPlayerId\":{},\"healByPlayerId\":{}},\"controllersByPlayerId\":{},\"winStreakBonus\":{\"appliedCount\":0,\"recipientPlayerId\":null},\"savedLinesByPlayerId\":{\"p1\":60,\"p2\":30},\"joiningLinesByPlayerId\":{\"p1\":30,\"p2\":15},\"bonusLinesByPlayerId\":{\"p1\":4,\"p2\":0},\"bonusLinesOnEvenByPlayerId\":{\"p1\":0,\"p2\":0},\"joiningBonusLinesByPlayerId\":{\"p1\":0,\"p2\":0},\"bonusBreakdownByPlayerId\":{\"p1\":[{\"rowKind\":\"adjustment\",\"label\":\"Science Vessel\",\"amount\":4,\"amountText\":\"4\"}],\"p2\":[]},\"presentationEvents\":{\"shipActivationCueBatches\":[]},\"ancient\":{\"schemaVersion\":1,\"energyByPlayerId\":{\"p1\":{\"battleTurnNumber\":null,\"pool\":{\"green\":0,\"red\":0,\"blue\":0},\"sources\":[]},\"p2\":{\"battleTurnNumber\":null,\"pool\":{\"green\":0,\"red\":0,\"blue\":0},\"sources\":[]}},\"solarLedgerByPlayerId\":{\"p1\":{\"battleTurnNumber\":null,\"entries\":[]},\"p2\":{\"battleTurnNumber\":null,\"entries\":[]}},\"materializedSimulacrumFleetInstanceIdsByPlayerId\":{\"p1\":[],\"p2\":[]},\"materializedSimulacrumLedgerEntryIdsByPlayerId\":{\"p1\":[],\"p2\":[]}},\"thisTurn\":{\"identity\":{\"gameId\":\"perf-complex-drawing\",\"turnNumber\":8,\"phaseKey\":\"build.drawing\",\"sourceContextKey\":\"eaa2387e311e70cc\"},\"battleLog\":{\"turnNumber\":8,\"diceValue\":null,\"buildLinesByPlayerId\":{\"p1\":[],\"p2\":[]},\"battleLinesByPlayerId\":{\"p1\":[],\"p2\":[]},\"concealedBuildPlayerIds\":[\"p1\",\"p2\"]},\"estimatesByPlayerId\":{\"p1\":{\"status\":\"estimated\",\"identity\":{\"sourceContextKey\":\"4a054208b345deff\",\"draftKey\":\"5b9bc4ba528108e4\"},\"damage\":{\"total\":27,\"rows\":[{\"rowKind\":\"ship\",\"label\":\"Dreadnoughts\",\"count\":2,\"amount\":20,\"amountText\":\"20\"},{\"rowKind\":\"ship\",\"label\":\"Frigate\",\"count\":1,\"amount\":6,\"amountText\":\"6\"},{\"rowKind\":\"ship\",\"label\":\"Fighter\",\"count\":1,\"amount\":1,\"amountText\":\"1\"}]},\"healing\":{\"total\":22,\"rows\":[{\"rowKind\":\"adjustment\",\"label\":\"Science Vessel\",\"amount\":11,\"amountText\":\"11\"},{\"rowKind\":\"ship\",\"label\":\"Dreadnoughts\",\"count\":2,\"amount\":4,\"amountText\":\"4\"},{\"rowKind\":\"ship\",\"label\":\"Solar Grids\",\"count\":2,\"amount\":4,\"amountText\":\"4\"},{\"rowKind\":\"ship\",\"label\":\"Frigate\",\"count\":1,\"amount\":2,\"amountText\":\"2\"},{\"rowKind\":\"ship\",\"label\":\"Defender\",\"count\":1,\"amount\":1,\"amountText\":\"1\"}]},\"chargeDeclarationUncertain\":true},\"p2\":{\"status\":\"estimated\",\"identity\":{\"sourceContextKey\":\"1eac3c90a5806204\",\"draftKey\":\"5b9bc4ba528108e4\"},\"damage\":{\"total\":15,\"rows\":[{\"rowKind\":\"ship\",\"label\":\"Hive\",\"count\":1,\"amount\":10,\"amountText\":\"10\"},{\"rowKind\":\"ship\",\"label\":\"Fighters\",\"count\":5,\"amount\":5,\"amountText\":\"5\"}]},\"healing\":{\"total\":22,\"rows\":[{\"rowKind\":\"ship\",\"label\":\"Hive\",\"count\":1,\"amount\":10,\"amountText\":\"10\"},{\"rowKind\":\"ship\",\"label\":\"Defense Swarm\",\"count\":1,\"amount\":6,\"amountText\":\"6\"},{\"rowKind\":\"ship\",\"label\":\"Quantum Mystic\",\"count\":1,\"amount\":5,\"amountText\":\"5\"},{\"rowKind\":\"ship\",\"label\":\"Defender\",\"count\":1,\"amount\":1,\"amountText\":\"1\"}]},\"chargeDeclarationUncertain\":true,\"withAutocast\":{\"damage\":{\"total\":16,\"rows\":[{\"rowKind\":\"ship\",\"label\":\"Hive\",\"count\":1,\"amount\":10,\"amountText\":\"10\"},{\"rowKind\":\"ship\",\"label\":\"Fighters\",\"count\":5,\"amount\":5,\"amountText\":\"5\"},{\"rowKind\":\"solar_power\",\"solarPowerId\":\"SAST\",\"label\":\"Asteroid\",\"count\":1,\"amount\":1,\"amountText\":\"1\"}]},\"healing\":{\"total\":23,\"rows\":[{\"rowKind\":\"ship\",\"label\":\"Hive\",\"count\":1,\"amount\":10,\"amountText\":\"10\"},{\"rowKind\":\"ship\",\"label\":\"Defense Swarm\",\"count\":1,\"amount\":6,\"amountText\":\"6\"},{\"rowKind\":\"ship\",\"label\":\"Quantum Mystic\",\"count\":1,\"amount\":5,\"amountText\":\"5\"},{\"rowKind\":\"ship\",\"label\":\"Defender\",\"count\":1,\"amount\":1,\"amountText\":\"1\"},{\"rowKind\":\"solar_power\",\"solarPowerId\":\"SLIF\",\"label\":\"Life\",\"count\":1,\"amount\":1,\"amountText\":\"1\"}]}},\"otherSolarPowersPossible\":false}}}},\"requester\":{\"playerId\":\"p1\",\"availableActions\":[],\"winStreakReset\":{\"canRestart\":false,\"lifecycle\":null},\"drawingPrelude\":{\"turnNumber\":8,\"status\":\"complete\",\"passIndex\":1,\"passCount\":1},\"buildEconomy\":{\"ordinaryLinesAvailable\":60,\"joiningLinesAvailable\":30,\"baseRollLines\":4,\"ordinaryBonusLines\":4,\"ordinaryBonusLinesOnEven\":0,\"joiningBonusLines\":0,\"chronoswarmBonusLines\":0,\"linesDistributed\":false},\"buildEconomyByPlayerId\":{\"p1\":{\"ordinaryLinesAvailable\":60,\"joiningLinesAvailable\":30,\"baseRollLines\":4,\"ordinaryBonusLines\":4,\"ordinaryBonusLinesOnEven\":0,\"joiningBonusLines\":0,\"chronoswarmBonusLines\":0,\"linesDistributed\":false},\"p2\":{\"ordinaryLinesAvailable\":30,\"joiningLinesAvailable\":15,\"baseRollLines\":4,\"ordinaryBonusLines\":0,\"ordinaryBonusLinesOnEven\":0,\"joiningBonusLines\":0,\"chronoswarmBonusLines\":0,\"linesDistributed\":false}},\"lastTurnDamageDealtBreakdownByPlayerId\":{},\"lastTurnHealingReceivedBreakdownByPlayerId\":{},\"presentationEvents\":{\"shipActivationCueBatches\":[]},\"thisTurn\":{\"capturedBuildLines\":[],\"capturedBuildRows\":[],\"captureSequence\":0,\"ownBuildCaptureIdentity\":\"8:2bef79beae3de3dd\",\"turnStartProjection\":null,\"committedProjection\":null}},\"result\":{\"winnerPlayerId\":null,\"resultReason\":null}}"
  },
  {
    "name": "27-ship-drawing-p2",
    "state": {
      "gameId": "perf-complex-drawing",
      "status": "active",
      "stateRevision": 12,
      "players": [
        {
          "id": "p1",
          "name": "One",
          "role": "player",
          "faction": "xenite",
          "health": 20,
          "lines": 60,
          "joiningLines": 30
        },
        {
          "id": "p2",
          "name": "Two",
          "role": "player",
          "faction": "ancient",
          "health": 18,
          "lines": 30,
          "joiningLines": 15
        },
        {
          "id": "spec",
          "name": "Watcher",
          "role": "spectator",
          "faction": null
        }
      ],
      "gameData": {
        "turnNumber": 8,
        "currentPhase": "build",
        "currentSubPhase": "drawing",
        "phaseReadiness": [],
        "ships": {
          "p1": [
            {
              "instanceId": "p1-def",
              "shipDefId": "DEF",
              "createdTurn": 4
            },
            {
              "instanceId": "p1-fig",
              "shipDefId": "FIG",
              "createdTurn": 4
            },
            {
              "instanceId": "p1-com",
              "shipDefId": "COM",
              "createdTurn": 4
            },
            {
              "instanceId": "p1-fri",
              "shipDefId": "FRI",
              "createdTurn": 4
            },
            {
              "instanceId": "p1-sci",
              "shipDefId": "SCI",
              "createdTurn": 4
            },
            {
              "instanceId": "p1-sol",
              "shipDefId": "SOL",
              "createdTurn": 4,
              "chargesCurrent": 1
            },
            {
              "instanceId": "xen-0",
              "shipDefId": "XEN",
              "createdTurn": 4
            },
            {
              "instanceId": "xen-1",
              "shipDefId": "XEN",
              "createdTurn": 4
            },
            {
              "instanceId": "xen-2",
              "shipDefId": "XEN",
              "createdTurn": 4
            },
            {
              "instanceId": "xen-3",
              "shipDefId": "XEN",
              "createdTurn": 4
            },
            {
              "instanceId": "xen-4",
              "shipDefId": "XEN",
              "createdTurn": 4
            },
            {
              "instanceId": "evo-1",
              "shipDefId": "EVO",
              "createdTurn": 4
            },
            {
              "instanceId": "evo-2",
              "shipDefId": "EVO",
              "createdTurn": 4
            },
            {
              "instanceId": "queen",
              "shipDefId": "QUE",
              "createdTurn": 4
            },
            {
              "instanceId": "dre-1",
              "shipDefId": "DRE",
              "createdTurn": 4
            },
            {
              "instanceId": "dre-2",
              "shipDefId": "DRE",
              "createdTurn": 4
            },
            {
              "instanceId": "sci-2",
              "shipDefId": "SCI",
              "createdTurn": 4
            },
            {
              "instanceId": "sol-0",
              "shipDefId": "SOL",
              "createdTurn": 4,
              "chargesCurrent": 0
            }
          ],
          "p2": [
            {
              "instanceId": "p2-def",
              "shipDefId": "DEF",
              "createdTurn": 4
            },
            {
              "instanceId": "p2-fig",
              "shipDefId": "FIG",
              "createdTurn": 4
            },
            {
              "instanceId": "enemy-0",
              "shipDefId": "FIG",
              "createdTurn": 4
            },
            {
              "instanceId": "enemy-1",
              "shipDefId": "FIG",
              "createdTurn": 4
            },
            {
              "instanceId": "enemy-2",
              "shipDefId": "FIG",
              "createdTurn": 4
            },
            {
              "instanceId": "enemy-3",
              "shipDefId": "FIG",
              "createdTurn": 4
            },
            {
              "instanceId": "enemy-hve",
              "shipDefId": "HVE",
              "createdTurn": 4
            },
            {
              "instanceId": "enemy-dsw",
              "shipDefId": "DSW",
              "createdTurn": 4
            },
            {
              "instanceId": "enemy-sol",
              "shipDefId": "SOL",
              "createdTurn": 4,
              "chargesCurrent": 3
            },
            {
              "instanceId": "enemy-qua",
              "shipDefId": "QUA",
              "createdTurn": 4,
              "permanentConfiguration": {
                "selectedNumber": 4
              }
            }
          ]
        },
        "voidShipsByPlayerId": {
          "p1": [],
          "p2": []
        },
        "powerMemory": {
          "onceOnlyFired": {},
          "frigateTriggerByInstanceId": {
            "p1-fri": 4
          },
          "quantumMysticRevealByInstanceId": {}
        },
        "ancient": {
          "schemaVersion": 1,
          "energyByPlayerId": {},
          "acceptedDeclarationByPlayerId": {},
          "solarLedgerByPlayerId": {},
          "pendingSimulacrumCopies": [],
          "pendingBlackHoleDestructions": []
        },
        "turnData": {
          "turnNumber": 8,
          "currentMajorPhase": "build",
          "currentSubPhase": "drawing",
          "commitments": {},
          "baseDiceRoll": 4,
          "diceRoll": 4,
          "effectiveDiceRoll": 4,
          "effectiveDiceRollByPlayerId": {
            "p1": 4,
            "p2": 4
          },
          "diceOverrideSourceByPlayerId": {
            "p1": "main",
            "p2": "main"
          },
          "chronoswarmRolls": [],
          "drawingPreludeByPlayerId": {
            "p1": {
              "turnNumber": 8,
              "requiredPassCount": 1,
              "activePassIndex": 1,
              "status": "complete",
              "eligibleSourcePowers": [],
              "resolvedSourcePowerKeysByPass": {}
            },
            "p2": {
              "turnNumber": 8,
              "requiredPassCount": 1,
              "activePassIndex": 1,
              "status": "complete",
              "eligibleSourcePowers": [],
              "resolvedSourcePowerKeysByPass": {}
            }
          },
          "buildDrawingPublicFleetByPlayerId": {
            "p1": [
              {
                "instanceId": "p1-def",
                "shipDefId": "DEF",
                "createdTurn": 4
              },
              {
                "instanceId": "p1-fig",
                "shipDefId": "FIG",
                "createdTurn": 4
              },
              {
                "instanceId": "p1-com",
                "shipDefId": "COM",
                "createdTurn": 4
              },
              {
                "instanceId": "p1-fri",
                "shipDefId": "FRI",
                "createdTurn": 4
              },
              {
                "instanceId": "p1-sci",
                "shipDefId": "SCI",
                "createdTurn": 4
              },
              {
                "instanceId": "p1-sol",
                "shipDefId": "SOL",
                "createdTurn": 4,
                "chargesCurrent": 1
              },
              {
                "instanceId": "xen-0",
                "shipDefId": "XEN",
                "createdTurn": 4
              },
              {
                "instanceId": "xen-1",
                "shipDefId": "XEN",
                "createdTurn": 4
              },
              {
                "instanceId": "xen-2",
                "shipDefId": "XEN",
                "createdTurn": 4
              },
              {
                "instanceId": "xen-3",
                "shipDefId": "XEN",
                "createdTurn": 4
              },
              {
                "instanceId": "xen-4",
                "shipDefId": "XEN",
                "createdTurn": 4
              },
              {
                "instanceId": "evo-1",
                "shipDefId": "EVO",
                "createdTurn": 4
              },
              {
                "instanceId": "evo-2",
                "shipDefId": "EVO",
                "createdTurn": 4
              },
              {
                "instanceId": "queen",
                "shipDefId": "QUE",
                "createdTurn": 4
              },
              {
                "instanceId": "dre-1",
                "shipDefId": "DRE",
                "createdTurn": 4
              },
              {
                "instanceId": "dre-2",
                "shipDefId": "DRE",
                "createdTurn": 4
              },
              {
                "instanceId": "sci-2",
                "shipDefId": "SCI",
                "createdTurn": 4
              },
              {
                "instanceId": "sol-0",
                "shipDefId": "SOL",
                "createdTurn": 4,
                "chargesCurrent": 0
              }
            ],
            "p2": [
              {
                "instanceId": "p2-def",
                "shipDefId": "DEF",
                "createdTurn": 4
              },
              {
                "instanceId": "p2-fig",
                "shipDefId": "FIG",
                "createdTurn": 4
              },
              {
                "instanceId": "enemy-0",
                "shipDefId": "FIG",
                "createdTurn": 4
              },
              {
                "instanceId": "enemy-1",
                "shipDefId": "FIG",
                "createdTurn": 4
              },
              {
                "instanceId": "enemy-2",
                "shipDefId": "FIG",
                "createdTurn": 4
              },
              {
                "instanceId": "enemy-3",
                "shipDefId": "FIG",
                "createdTurn": 4
              },
              {
                "instanceId": "enemy-hve",
                "shipDefId": "HVE",
                "createdTurn": 4
              },
              {
                "instanceId": "enemy-dsw",
                "shipDefId": "DSW",
                "createdTurn": 4
              },
              {
                "instanceId": "enemy-sol",
                "shipDefId": "SOL",
                "createdTurn": 4,
                "chargesCurrent": 3
              },
              {
                "instanceId": "enemy-qua",
                "shipDefId": "QUA",
                "createdTurn": 4,
                "permanentConfiguration": {
                  "selectedNumber": 4
                }
              }
            ]
          },
          "buildDrawingPublicSavedResourcesByPlayerId": {
            "p1": {
              "savedLines": 60,
              "savedJoiningLines": 30
            },
            "p2": {
              "savedLines": 30,
              "savedJoiningLines": 15
            }
          }
        }
      },
      "actions": [],
      "battleLogScratch": {
        "currentTurnCapture": null,
        "lastFinalizedTurnNumber": 7,
        "archiveCheckpoint": null
      }
    },
    "viewer": "p2",
    "nowMs": 1800000000000,
    "json": "{\"gameId\":\"perf-complex-drawing\",\"status\":\"active\",\"stateRevision\":12,\"players\":[{\"id\":\"p1\",\"name\":\"One\",\"role\":\"player\",\"faction\":\"xenite\",\"health\":20,\"lines\":60,\"joiningLines\":30,\"isReady\":false},{\"id\":\"p2\",\"name\":\"Two\",\"role\":\"player\",\"faction\":\"ancient\",\"health\":18,\"lines\":30,\"joiningLines\":15,\"isReady\":false},{\"id\":\"spec\",\"name\":\"Watcher\",\"role\":\"spectator\",\"faction\":null,\"isReady\":false}],\"gameData\":{\"turnNumber\":8,\"currentPhase\":\"build\",\"currentSubPhase\":\"drawing\",\"phaseReadiness\":[],\"ships\":{\"p1\":[{\"instanceId\":\"p1-def\",\"shipDefId\":\"DEF\",\"createdTurn\":4},{\"instanceId\":\"p1-fig\",\"shipDefId\":\"FIG\",\"createdTurn\":4},{\"instanceId\":\"p1-com\",\"shipDefId\":\"COM\",\"createdTurn\":4},{\"instanceId\":\"p1-fri\",\"shipDefId\":\"FRI\",\"createdTurn\":4},{\"instanceId\":\"p1-sci\",\"shipDefId\":\"SCI\",\"createdTurn\":4},{\"instanceId\":\"p1-sol\",\"shipDefId\":\"SOL\",\"createdTurn\":4,\"chargesCurrent\":1},{\"instanceId\":\"xen-0\",\"shipDefId\":\"XEN\",\"createdTurn\":4},{\"instanceId\":\"xen-1\",\"shipDefId\":\"XEN\",\"createdTurn\":4},{\"instanceId\":\"xen-2\",\"shipDefId\":\"XEN\",\"createdTurn\":4},{\"instanceId\":\"xen-3\",\"shipDefId\":\"XEN\",\"createdTurn\":4},{\"instanceId\":\"xen-4\",\"shipDefId\":\"XEN\",\"createdTurn\":4},{\"instanceId\":\"evo-1\",\"shipDefId\":\"EVO\",\"createdTurn\":4},{\"instanceId\":\"evo-2\",\"shipDefId\":\"EVO\",\"createdTurn\":4},{\"instanceId\":\"queen\",\"shipDefId\":\"QUE\",\"createdTurn\":4},{\"instanceId\":\"dre-1\",\"shipDefId\":\"DRE\",\"createdTurn\":4},{\"instanceId\":\"dre-2\",\"shipDefId\":\"DRE\",\"createdTurn\":4},{\"instanceId\":\"sci-2\",\"shipDefId\":\"SCI\",\"createdTurn\":4},{\"instanceId\":\"sol-0\",\"shipDefId\":\"SOL\",\"createdTurn\":4,\"chargesCurrent\":0}],\"p2\":[{\"instanceId\":\"p2-def\",\"shipDefId\":\"DEF\",\"createdTurn\":4},{\"instanceId\":\"p2-fig\",\"shipDefId\":\"FIG\",\"createdTurn\":4},{\"instanceId\":\"enemy-0\",\"shipDefId\":\"FIG\",\"createdTurn\":4},{\"instanceId\":\"enemy-1\",\"shipDefId\":\"FIG\",\"createdTurn\":4},{\"instanceId\":\"enemy-2\",\"shipDefId\":\"FIG\",\"createdTurn\":4},{\"instanceId\":\"enemy-3\",\"shipDefId\":\"FIG\",\"createdTurn\":4},{\"instanceId\":\"enemy-hve\",\"shipDefId\":\"HVE\",\"createdTurn\":4},{\"instanceId\":\"enemy-dsw\",\"shipDefId\":\"DSW\",\"createdTurn\":4},{\"instanceId\":\"enemy-sol\",\"shipDefId\":\"SOL\",\"createdTurn\":4,\"chargesCurrent\":3},{\"instanceId\":\"enemy-qua\",\"shipDefId\":\"QUA\",\"createdTurn\":4,\"permanentConfiguration\":{\"selectedNumber\":4}}]},\"voidShipsByPlayerId\":{\"p1\":[],\"p2\":[]},\"powerMemory\":{\"onceOnlyFired\":{},\"frigateTriggerByInstanceId\":{\"p1-fri\":4},\"quantumMysticRevealByInstanceId\":{}},\"turnData\":{\"turnNumber\":8,\"currentMajorPhase\":\"build\",\"currentSubPhase\":\"drawing\",\"commitments\":{},\"baseDiceRoll\":4,\"diceRoll\":4,\"effectiveDiceRoll\":4,\"effectiveDiceRollByPlayerId\":{\"p1\":4,\"p2\":4},\"diceOverrideSourceByPlayerId\":{\"p1\":\"main\",\"p2\":\"main\"},\"chronoswarmRolls\":[],\"buildDrawingPublicSavedResourcesByPlayerId\":{\"p1\":{\"savedLines\":60,\"savedJoiningLines\":30},\"p2\":{\"savedLines\":30,\"savedJoiningLines\":15}},\"chronoswarmCountByPlayerId\":{},\"pendingKnoRerollChoiceByPassByPlayerId\":{},\"pendingCubeDiceChoiceByPlayerId\":{}}},\"actions\":[],\"currentPhase\":\"build\",\"currentSubPhase\":\"drawing\",\"clock\":null,\"meta\":{\"turnNumber\":8,\"phaseKey\":\"build.drawing\",\"subPhaseKey\":\"drawing\"},\"publicState\":{\"players\":[{\"id\":\"p1\",\"name\":\"One\",\"role\":\"player\",\"faction\":\"xenite\",\"health\":20,\"lines\":60,\"joiningLines\":30,\"isReady\":false,\"maxHealth\":35},{\"id\":\"p2\",\"name\":\"Two\",\"role\":\"player\",\"faction\":\"ancient\",\"health\":18,\"lines\":30,\"joiningLines\":15,\"isReady\":false,\"maxHealth\":35},{\"id\":\"spec\",\"name\":\"Watcher\",\"role\":\"spectator\",\"faction\":null,\"isReady\":false,\"maxHealth\":35}],\"phaseReadiness\":[],\"clock\":null,\"ships\":{\"p1\":[{\"instanceId\":\"p1-def\",\"shipDefId\":\"DEF\",\"createdTurn\":4},{\"instanceId\":\"p1-fig\",\"shipDefId\":\"FIG\",\"createdTurn\":4},{\"instanceId\":\"p1-com\",\"shipDefId\":\"COM\",\"createdTurn\":4},{\"instanceId\":\"p1-fri\",\"shipDefId\":\"FRI\",\"createdTurn\":4},{\"instanceId\":\"p1-sci\",\"shipDefId\":\"SCI\",\"createdTurn\":4},{\"instanceId\":\"p1-sol\",\"shipDefId\":\"SOL\",\"createdTurn\":4,\"chargesCurrent\":1},{\"instanceId\":\"xen-0\",\"shipDefId\":\"XEN\",\"createdTurn\":4},{\"instanceId\":\"xen-1\",\"shipDefId\":\"XEN\",\"createdTurn\":4},{\"instanceId\":\"xen-2\",\"shipDefId\":\"XEN\",\"createdTurn\":4},{\"instanceId\":\"xen-3\",\"shipDefId\":\"XEN\",\"createdTurn\":4},{\"instanceId\":\"xen-4\",\"shipDefId\":\"XEN\",\"createdTurn\":4},{\"instanceId\":\"evo-1\",\"shipDefId\":\"EVO\",\"createdTurn\":4},{\"instanceId\":\"evo-2\",\"shipDefId\":\"EVO\",\"createdTurn\":4},{\"instanceId\":\"queen\",\"shipDefId\":\"QUE\",\"createdTurn\":4},{\"instanceId\":\"dre-1\",\"shipDefId\":\"DRE\",\"createdTurn\":4},{\"instanceId\":\"dre-2\",\"shipDefId\":\"DRE\",\"createdTurn\":4},{\"instanceId\":\"sci-2\",\"shipDefId\":\"SCI\",\"createdTurn\":4},{\"instanceId\":\"sol-0\",\"shipDefId\":\"SOL\",\"createdTurn\":4,\"chargesCurrent\":0}],\"p2\":[{\"instanceId\":\"p2-def\",\"shipDefId\":\"DEF\",\"createdTurn\":4},{\"instanceId\":\"p2-fig\",\"shipDefId\":\"FIG\",\"createdTurn\":4},{\"instanceId\":\"enemy-0\",\"shipDefId\":\"FIG\",\"createdTurn\":4},{\"instanceId\":\"enemy-1\",\"shipDefId\":\"FIG\",\"createdTurn\":4},{\"instanceId\":\"enemy-2\",\"shipDefId\":\"FIG\",\"createdTurn\":4},{\"instanceId\":\"enemy-3\",\"shipDefId\":\"FIG\",\"createdTurn\":4},{\"instanceId\":\"enemy-hve\",\"shipDefId\":\"HVE\",\"createdTurn\":4},{\"instanceId\":\"enemy-dsw\",\"shipDefId\":\"DSW\",\"createdTurn\":4},{\"instanceId\":\"enemy-sol\",\"shipDefId\":\"SOL\",\"createdTurn\":4,\"chargesCurrent\":3},{\"instanceId\":\"enemy-qua\",\"shipDefId\":\"QUA\",\"createdTurn\":4,\"permanentConfiguration\":{\"selectedNumber\":4}}]},\"voidShipsByPlayerId\":{\"p1\":[],\"p2\":[]},\"visibleDice\":{\"diceRoll\":4,\"baseDiceRoll\":4,\"effectiveDiceRoll\":4,\"effectiveDiceRollByPlayerId\":{\"p1\":4,\"p2\":4},\"chronoswarmRolls\":[],\"cubeDiceValueByPlayerId\":{}},\"lastTurnStats\":{\"netByPlayerId\":{},\"damageByPlayerId\":{},\"healByPlayerId\":{}},\"controllersByPlayerId\":{},\"winStreakBonus\":{\"appliedCount\":0,\"recipientPlayerId\":null},\"savedLinesByPlayerId\":{\"p1\":60,\"p2\":30},\"joiningLinesByPlayerId\":{\"p1\":30,\"p2\":15},\"bonusLinesByPlayerId\":{\"p1\":4,\"p2\":0},\"bonusLinesOnEvenByPlayerId\":{\"p1\":0,\"p2\":0},\"joiningBonusLinesByPlayerId\":{\"p1\":0,\"p2\":0},\"bonusBreakdownByPlayerId\":{\"p1\":[{\"rowKind\":\"adjustment\",\"label\":\"Science Vessel\",\"amount\":4,\"amountText\":\"4\"}],\"p2\":[]},\"presentationEvents\":{\"shipActivationCueBatches\":[]},\"ancient\":{\"schemaVersion\":1,\"energyByPlayerId\":{\"p1\":{\"battleTurnNumber\":null,\"pool\":{\"green\":0,\"red\":0,\"blue\":0},\"sources\":[]},\"p2\":{\"battleTurnNumber\":null,\"pool\":{\"green\":0,\"red\":0,\"blue\":0},\"sources\":[]}},\"solarLedgerByPlayerId\":{\"p1\":{\"battleTurnNumber\":null,\"entries\":[]},\"p2\":{\"battleTurnNumber\":null,\"entries\":[]}},\"materializedSimulacrumFleetInstanceIdsByPlayerId\":{\"p1\":[],\"p2\":[]},\"materializedSimulacrumLedgerEntryIdsByPlayerId\":{\"p1\":[],\"p2\":[]}},\"thisTurn\":{\"identity\":{\"gameId\":\"perf-complex-drawing\",\"turnNumber\":8,\"phaseKey\":\"build.drawing\",\"sourceContextKey\":\"eaa2387e311e70cc\"},\"battleLog\":{\"turnNumber\":8,\"diceValue\":null,\"buildLinesByPlayerId\":{\"p1\":[],\"p2\":[]},\"battleLinesByPlayerId\":{\"p1\":[],\"p2\":[]},\"concealedBuildPlayerIds\":[\"p1\",\"p2\"]},\"estimatesByPlayerId\":{\"p1\":{\"status\":\"estimated\",\"identity\":{\"sourceContextKey\":\"4a054208b345deff\",\"draftKey\":\"5b9bc4ba528108e4\"},\"damage\":{\"total\":27,\"rows\":[{\"rowKind\":\"ship\",\"label\":\"Dreadnoughts\",\"count\":2,\"amount\":20,\"amountText\":\"20\"},{\"rowKind\":\"ship\",\"label\":\"Frigate\",\"count\":1,\"amount\":6,\"amountText\":\"6\"},{\"rowKind\":\"ship\",\"label\":\"Fighter\",\"count\":1,\"amount\":1,\"amountText\":\"1\"}]},\"healing\":{\"total\":22,\"rows\":[{\"rowKind\":\"adjustment\",\"label\":\"Science Vessel\",\"amount\":11,\"amountText\":\"11\"},{\"rowKind\":\"ship\",\"label\":\"Dreadnoughts\",\"count\":2,\"amount\":4,\"amountText\":\"4\"},{\"rowKind\":\"ship\",\"label\":\"Solar Grids\",\"count\":2,\"amount\":4,\"amountText\":\"4\"},{\"rowKind\":\"ship\",\"label\":\"Frigate\",\"count\":1,\"amount\":2,\"amountText\":\"2\"},{\"rowKind\":\"ship\",\"label\":\"Defender\",\"count\":1,\"amount\":1,\"amountText\":\"1\"}]},\"chargeDeclarationUncertain\":true},\"p2\":{\"status\":\"estimated\",\"identity\":{\"sourceContextKey\":\"1eac3c90a5806204\",\"draftKey\":\"5b9bc4ba528108e4\"},\"damage\":{\"total\":15,\"rows\":[{\"rowKind\":\"ship\",\"label\":\"Hive\",\"count\":1,\"amount\":10,\"amountText\":\"10\"},{\"rowKind\":\"ship\",\"label\":\"Fighters\",\"count\":5,\"amount\":5,\"amountText\":\"5\"}]},\"healing\":{\"total\":22,\"rows\":[{\"rowKind\":\"ship\",\"label\":\"Hive\",\"count\":1,\"amount\":10,\"amountText\":\"10\"},{\"rowKind\":\"ship\",\"label\":\"Defense Swarm\",\"count\":1,\"amount\":6,\"amountText\":\"6\"},{\"rowKind\":\"ship\",\"label\":\"Quantum Mystic\",\"count\":1,\"amount\":5,\"amountText\":\"5\"},{\"rowKind\":\"ship\",\"label\":\"Defender\",\"count\":1,\"amount\":1,\"amountText\":\"1\"}]},\"chargeDeclarationUncertain\":true,\"withAutocast\":{\"damage\":{\"total\":16,\"rows\":[{\"rowKind\":\"ship\",\"label\":\"Hive\",\"count\":1,\"amount\":10,\"amountText\":\"10\"},{\"rowKind\":\"ship\",\"label\":\"Fighters\",\"count\":5,\"amount\":5,\"amountText\":\"5\"},{\"rowKind\":\"solar_power\",\"solarPowerId\":\"SAST\",\"label\":\"Asteroid\",\"count\":1,\"amount\":1,\"amountText\":\"1\"}]},\"healing\":{\"total\":23,\"rows\":[{\"rowKind\":\"ship\",\"label\":\"Hive\",\"count\":1,\"amount\":10,\"amountText\":\"10\"},{\"rowKind\":\"ship\",\"label\":\"Defense Swarm\",\"count\":1,\"amount\":6,\"amountText\":\"6\"},{\"rowKind\":\"ship\",\"label\":\"Quantum Mystic\",\"count\":1,\"amount\":5,\"amountText\":\"5\"},{\"rowKind\":\"ship\",\"label\":\"Defender\",\"count\":1,\"amount\":1,\"amountText\":\"1\"},{\"rowKind\":\"solar_power\",\"solarPowerId\":\"SLIF\",\"label\":\"Life\",\"count\":1,\"amount\":1,\"amountText\":\"1\"}]}},\"otherSolarPowersPossible\":false}}}},\"requester\":{\"playerId\":\"p2\",\"availableActions\":[],\"winStreakReset\":{\"canRestart\":false,\"lifecycle\":null},\"drawingPrelude\":{\"turnNumber\":8,\"status\":\"complete\",\"passIndex\":1,\"passCount\":1},\"buildEconomy\":{\"ordinaryLinesAvailable\":30,\"joiningLinesAvailable\":15,\"baseRollLines\":4,\"ordinaryBonusLines\":0,\"ordinaryBonusLinesOnEven\":0,\"joiningBonusLines\":0,\"chronoswarmBonusLines\":0,\"linesDistributed\":false},\"buildEconomyByPlayerId\":{\"p1\":{\"ordinaryLinesAvailable\":60,\"joiningLinesAvailable\":30,\"baseRollLines\":4,\"ordinaryBonusLines\":4,\"ordinaryBonusLinesOnEven\":0,\"joiningBonusLines\":0,\"chronoswarmBonusLines\":0,\"linesDistributed\":false},\"p2\":{\"ordinaryLinesAvailable\":30,\"joiningLinesAvailable\":15,\"baseRollLines\":4,\"ordinaryBonusLines\":0,\"ordinaryBonusLinesOnEven\":0,\"joiningBonusLines\":0,\"chronoswarmBonusLines\":0,\"linesDistributed\":false}},\"lastTurnDamageDealtBreakdownByPlayerId\":{},\"lastTurnHealingReceivedBreakdownByPlayerId\":{},\"presentationEvents\":{\"shipActivationCueBatches\":[]},\"thisTurn\":{\"capturedBuildLines\":[],\"capturedBuildRows\":[],\"captureSequence\":0,\"ownBuildCaptureIdentity\":\"8:2bef79beae3de3dd\",\"turnStartProjection\":null,\"committedProjection\":null}},\"result\":{\"winnerPlayerId\":null,\"resultReason\":null}}"
  },
  {
    "name": "27-ship-drawing-spec",
    "state": {
      "gameId": "perf-complex-drawing",
      "status": "active",
      "stateRevision": 12,
      "players": [
        {
          "id": "p1",
          "name": "One",
          "role": "player",
          "faction": "xenite",
          "health": 20,
          "lines": 60,
          "joiningLines": 30
        },
        {
          "id": "p2",
          "name": "Two",
          "role": "player",
          "faction": "ancient",
          "health": 18,
          "lines": 30,
          "joiningLines": 15
        },
        {
          "id": "spec",
          "name": "Watcher",
          "role": "spectator",
          "faction": null
        }
      ],
      "gameData": {
        "turnNumber": 8,
        "currentPhase": "build",
        "currentSubPhase": "drawing",
        "phaseReadiness": [],
        "ships": {
          "p1": [
            {
              "instanceId": "p1-def",
              "shipDefId": "DEF",
              "createdTurn": 4
            },
            {
              "instanceId": "p1-fig",
              "shipDefId": "FIG",
              "createdTurn": 4
            },
            {
              "instanceId": "p1-com",
              "shipDefId": "COM",
              "createdTurn": 4
            },
            {
              "instanceId": "p1-fri",
              "shipDefId": "FRI",
              "createdTurn": 4
            },
            {
              "instanceId": "p1-sci",
              "shipDefId": "SCI",
              "createdTurn": 4
            },
            {
              "instanceId": "p1-sol",
              "shipDefId": "SOL",
              "createdTurn": 4,
              "chargesCurrent": 1
            },
            {
              "instanceId": "xen-0",
              "shipDefId": "XEN",
              "createdTurn": 4
            },
            {
              "instanceId": "xen-1",
              "shipDefId": "XEN",
              "createdTurn": 4
            },
            {
              "instanceId": "xen-2",
              "shipDefId": "XEN",
              "createdTurn": 4
            },
            {
              "instanceId": "xen-3",
              "shipDefId": "XEN",
              "createdTurn": 4
            },
            {
              "instanceId": "xen-4",
              "shipDefId": "XEN",
              "createdTurn": 4
            },
            {
              "instanceId": "evo-1",
              "shipDefId": "EVO",
              "createdTurn": 4
            },
            {
              "instanceId": "evo-2",
              "shipDefId": "EVO",
              "createdTurn": 4
            },
            {
              "instanceId": "queen",
              "shipDefId": "QUE",
              "createdTurn": 4
            },
            {
              "instanceId": "dre-1",
              "shipDefId": "DRE",
              "createdTurn": 4
            },
            {
              "instanceId": "dre-2",
              "shipDefId": "DRE",
              "createdTurn": 4
            },
            {
              "instanceId": "sci-2",
              "shipDefId": "SCI",
              "createdTurn": 4
            },
            {
              "instanceId": "sol-0",
              "shipDefId": "SOL",
              "createdTurn": 4,
              "chargesCurrent": 0
            }
          ],
          "p2": [
            {
              "instanceId": "p2-def",
              "shipDefId": "DEF",
              "createdTurn": 4
            },
            {
              "instanceId": "p2-fig",
              "shipDefId": "FIG",
              "createdTurn": 4
            },
            {
              "instanceId": "enemy-0",
              "shipDefId": "FIG",
              "createdTurn": 4
            },
            {
              "instanceId": "enemy-1",
              "shipDefId": "FIG",
              "createdTurn": 4
            },
            {
              "instanceId": "enemy-2",
              "shipDefId": "FIG",
              "createdTurn": 4
            },
            {
              "instanceId": "enemy-3",
              "shipDefId": "FIG",
              "createdTurn": 4
            },
            {
              "instanceId": "enemy-hve",
              "shipDefId": "HVE",
              "createdTurn": 4
            },
            {
              "instanceId": "enemy-dsw",
              "shipDefId": "DSW",
              "createdTurn": 4
            },
            {
              "instanceId": "enemy-sol",
              "shipDefId": "SOL",
              "createdTurn": 4,
              "chargesCurrent": 3
            },
            {
              "instanceId": "enemy-qua",
              "shipDefId": "QUA",
              "createdTurn": 4,
              "permanentConfiguration": {
                "selectedNumber": 4
              }
            }
          ]
        },
        "voidShipsByPlayerId": {
          "p1": [],
          "p2": []
        },
        "powerMemory": {
          "onceOnlyFired": {},
          "frigateTriggerByInstanceId": {
            "p1-fri": 4
          },
          "quantumMysticRevealByInstanceId": {}
        },
        "ancient": {
          "schemaVersion": 1,
          "energyByPlayerId": {},
          "acceptedDeclarationByPlayerId": {},
          "solarLedgerByPlayerId": {},
          "pendingSimulacrumCopies": [],
          "pendingBlackHoleDestructions": []
        },
        "turnData": {
          "turnNumber": 8,
          "currentMajorPhase": "build",
          "currentSubPhase": "drawing",
          "commitments": {},
          "baseDiceRoll": 4,
          "diceRoll": 4,
          "effectiveDiceRoll": 4,
          "effectiveDiceRollByPlayerId": {
            "p1": 4,
            "p2": 4
          },
          "diceOverrideSourceByPlayerId": {
            "p1": "main",
            "p2": "main"
          },
          "chronoswarmRolls": [],
          "drawingPreludeByPlayerId": {
            "p1": {
              "turnNumber": 8,
              "requiredPassCount": 1,
              "activePassIndex": 1,
              "status": "complete",
              "eligibleSourcePowers": [],
              "resolvedSourcePowerKeysByPass": {}
            },
            "p2": {
              "turnNumber": 8,
              "requiredPassCount": 1,
              "activePassIndex": 1,
              "status": "complete",
              "eligibleSourcePowers": [],
              "resolvedSourcePowerKeysByPass": {}
            }
          },
          "buildDrawingPublicFleetByPlayerId": {
            "p1": [
              {
                "instanceId": "p1-def",
                "shipDefId": "DEF",
                "createdTurn": 4
              },
              {
                "instanceId": "p1-fig",
                "shipDefId": "FIG",
                "createdTurn": 4
              },
              {
                "instanceId": "p1-com",
                "shipDefId": "COM",
                "createdTurn": 4
              },
              {
                "instanceId": "p1-fri",
                "shipDefId": "FRI",
                "createdTurn": 4
              },
              {
                "instanceId": "p1-sci",
                "shipDefId": "SCI",
                "createdTurn": 4
              },
              {
                "instanceId": "p1-sol",
                "shipDefId": "SOL",
                "createdTurn": 4,
                "chargesCurrent": 1
              },
              {
                "instanceId": "xen-0",
                "shipDefId": "XEN",
                "createdTurn": 4
              },
              {
                "instanceId": "xen-1",
                "shipDefId": "XEN",
                "createdTurn": 4
              },
              {
                "instanceId": "xen-2",
                "shipDefId": "XEN",
                "createdTurn": 4
              },
              {
                "instanceId": "xen-3",
                "shipDefId": "XEN",
                "createdTurn": 4
              },
              {
                "instanceId": "xen-4",
                "shipDefId": "XEN",
                "createdTurn": 4
              },
              {
                "instanceId": "evo-1",
                "shipDefId": "EVO",
                "createdTurn": 4
              },
              {
                "instanceId": "evo-2",
                "shipDefId": "EVO",
                "createdTurn": 4
              },
              {
                "instanceId": "queen",
                "shipDefId": "QUE",
                "createdTurn": 4
              },
              {
                "instanceId": "dre-1",
                "shipDefId": "DRE",
                "createdTurn": 4
              },
              {
                "instanceId": "dre-2",
                "shipDefId": "DRE",
                "createdTurn": 4
              },
              {
                "instanceId": "sci-2",
                "shipDefId": "SCI",
                "createdTurn": 4
              },
              {
                "instanceId": "sol-0",
                "shipDefId": "SOL",
                "createdTurn": 4,
                "chargesCurrent": 0
              }
            ],
            "p2": [
              {
                "instanceId": "p2-def",
                "shipDefId": "DEF",
                "createdTurn": 4
              },
              {
                "instanceId": "p2-fig",
                "shipDefId": "FIG",
                "createdTurn": 4
              },
              {
                "instanceId": "enemy-0",
                "shipDefId": "FIG",
                "createdTurn": 4
              },
              {
                "instanceId": "enemy-1",
                "shipDefId": "FIG",
                "createdTurn": 4
              },
              {
                "instanceId": "enemy-2",
                "shipDefId": "FIG",
                "createdTurn": 4
              },
              {
                "instanceId": "enemy-3",
                "shipDefId": "FIG",
                "createdTurn": 4
              },
              {
                "instanceId": "enemy-hve",
                "shipDefId": "HVE",
                "createdTurn": 4
              },
              {
                "instanceId": "enemy-dsw",
                "shipDefId": "DSW",
                "createdTurn": 4
              },
              {
                "instanceId": "enemy-sol",
                "shipDefId": "SOL",
                "createdTurn": 4,
                "chargesCurrent": 3
              },
              {
                "instanceId": "enemy-qua",
                "shipDefId": "QUA",
                "createdTurn": 4,
                "permanentConfiguration": {
                  "selectedNumber": 4
                }
              }
            ]
          },
          "buildDrawingPublicSavedResourcesByPlayerId": {
            "p1": {
              "savedLines": 60,
              "savedJoiningLines": 30
            },
            "p2": {
              "savedLines": 30,
              "savedJoiningLines": 15
            }
          }
        }
      },
      "actions": [],
      "battleLogScratch": {
        "currentTurnCapture": null,
        "lastFinalizedTurnNumber": 7,
        "archiveCheckpoint": null
      }
    },
    "viewer": "spec",
    "nowMs": 1800000000000,
    "json": "{\"gameId\":\"perf-complex-drawing\",\"status\":\"active\",\"stateRevision\":12,\"players\":[{\"id\":\"p1\",\"name\":\"One\",\"role\":\"player\",\"faction\":\"xenite\",\"health\":20,\"lines\":60,\"joiningLines\":30,\"isReady\":false},{\"id\":\"p2\",\"name\":\"Two\",\"role\":\"player\",\"faction\":\"ancient\",\"health\":18,\"lines\":30,\"joiningLines\":15,\"isReady\":false},{\"id\":\"spec\",\"name\":\"Watcher\",\"role\":\"spectator\",\"faction\":null,\"isReady\":false}],\"gameData\":{\"turnNumber\":8,\"currentPhase\":\"build\",\"currentSubPhase\":\"drawing\",\"phaseReadiness\":[],\"ships\":{\"p1\":[{\"instanceId\":\"p1-def\",\"shipDefId\":\"DEF\",\"createdTurn\":4},{\"instanceId\":\"p1-fig\",\"shipDefId\":\"FIG\",\"createdTurn\":4},{\"instanceId\":\"p1-com\",\"shipDefId\":\"COM\",\"createdTurn\":4},{\"instanceId\":\"p1-fri\",\"shipDefId\":\"FRI\",\"createdTurn\":4},{\"instanceId\":\"p1-sci\",\"shipDefId\":\"SCI\",\"createdTurn\":4},{\"instanceId\":\"p1-sol\",\"shipDefId\":\"SOL\",\"createdTurn\":4,\"chargesCurrent\":1},{\"instanceId\":\"xen-0\",\"shipDefId\":\"XEN\",\"createdTurn\":4},{\"instanceId\":\"xen-1\",\"shipDefId\":\"XEN\",\"createdTurn\":4},{\"instanceId\":\"xen-2\",\"shipDefId\":\"XEN\",\"createdTurn\":4},{\"instanceId\":\"xen-3\",\"shipDefId\":\"XEN\",\"createdTurn\":4},{\"instanceId\":\"xen-4\",\"shipDefId\":\"XEN\",\"createdTurn\":4},{\"instanceId\":\"evo-1\",\"shipDefId\":\"EVO\",\"createdTurn\":4},{\"instanceId\":\"evo-2\",\"shipDefId\":\"EVO\",\"createdTurn\":4},{\"instanceId\":\"queen\",\"shipDefId\":\"QUE\",\"createdTurn\":4},{\"instanceId\":\"dre-1\",\"shipDefId\":\"DRE\",\"createdTurn\":4},{\"instanceId\":\"dre-2\",\"shipDefId\":\"DRE\",\"createdTurn\":4},{\"instanceId\":\"sci-2\",\"shipDefId\":\"SCI\",\"createdTurn\":4},{\"instanceId\":\"sol-0\",\"shipDefId\":\"SOL\",\"createdTurn\":4,\"chargesCurrent\":0}],\"p2\":[{\"instanceId\":\"p2-def\",\"shipDefId\":\"DEF\",\"createdTurn\":4},{\"instanceId\":\"p2-fig\",\"shipDefId\":\"FIG\",\"createdTurn\":4},{\"instanceId\":\"enemy-0\",\"shipDefId\":\"FIG\",\"createdTurn\":4},{\"instanceId\":\"enemy-1\",\"shipDefId\":\"FIG\",\"createdTurn\":4},{\"instanceId\":\"enemy-2\",\"shipDefId\":\"FIG\",\"createdTurn\":4},{\"instanceId\":\"enemy-3\",\"shipDefId\":\"FIG\",\"createdTurn\":4},{\"instanceId\":\"enemy-hve\",\"shipDefId\":\"HVE\",\"createdTurn\":4},{\"instanceId\":\"enemy-dsw\",\"shipDefId\":\"DSW\",\"createdTurn\":4},{\"instanceId\":\"enemy-sol\",\"shipDefId\":\"SOL\",\"createdTurn\":4,\"chargesCurrent\":3},{\"instanceId\":\"enemy-qua\",\"shipDefId\":\"QUA\",\"createdTurn\":4,\"permanentConfiguration\":{\"selectedNumber\":4}}]},\"voidShipsByPlayerId\":{\"p1\":[],\"p2\":[]},\"powerMemory\":{\"onceOnlyFired\":{},\"frigateTriggerByInstanceId\":{\"p1-fri\":4},\"quantumMysticRevealByInstanceId\":{}},\"turnData\":{\"turnNumber\":8,\"currentMajorPhase\":\"build\",\"currentSubPhase\":\"drawing\",\"commitments\":{},\"baseDiceRoll\":4,\"diceRoll\":4,\"effectiveDiceRoll\":4,\"effectiveDiceRollByPlayerId\":{\"p1\":4,\"p2\":4},\"diceOverrideSourceByPlayerId\":{\"p1\":\"main\",\"p2\":\"main\"},\"chronoswarmRolls\":[],\"buildDrawingPublicSavedResourcesByPlayerId\":{\"p1\":{\"savedLines\":60,\"savedJoiningLines\":30},\"p2\":{\"savedLines\":30,\"savedJoiningLines\":15}},\"chronoswarmCountByPlayerId\":{},\"pendingKnoRerollChoiceByPassByPlayerId\":{},\"pendingCubeDiceChoiceByPlayerId\":{}}},\"actions\":[],\"currentPhase\":\"build\",\"currentSubPhase\":\"drawing\",\"clock\":null,\"meta\":{\"turnNumber\":8,\"phaseKey\":\"build.drawing\",\"subPhaseKey\":\"drawing\"},\"publicState\":{\"players\":[{\"id\":\"p1\",\"name\":\"One\",\"role\":\"player\",\"faction\":\"xenite\",\"health\":20,\"lines\":60,\"joiningLines\":30,\"isReady\":false,\"maxHealth\":35},{\"id\":\"p2\",\"name\":\"Two\",\"role\":\"player\",\"faction\":\"ancient\",\"health\":18,\"lines\":30,\"joiningLines\":15,\"isReady\":false,\"maxHealth\":35},{\"id\":\"spec\",\"name\":\"Watcher\",\"role\":\"spectator\",\"faction\":null,\"isReady\":false,\"maxHealth\":35}],\"phaseReadiness\":[],\"clock\":null,\"ships\":{\"p1\":[{\"instanceId\":\"p1-def\",\"shipDefId\":\"DEF\",\"createdTurn\":4},{\"instanceId\":\"p1-fig\",\"shipDefId\":\"FIG\",\"createdTurn\":4},{\"instanceId\":\"p1-com\",\"shipDefId\":\"COM\",\"createdTurn\":4},{\"instanceId\":\"p1-fri\",\"shipDefId\":\"FRI\",\"createdTurn\":4},{\"instanceId\":\"p1-sci\",\"shipDefId\":\"SCI\",\"createdTurn\":4},{\"instanceId\":\"p1-sol\",\"shipDefId\":\"SOL\",\"createdTurn\":4,\"chargesCurrent\":1},{\"instanceId\":\"xen-0\",\"shipDefId\":\"XEN\",\"createdTurn\":4},{\"instanceId\":\"xen-1\",\"shipDefId\":\"XEN\",\"createdTurn\":4},{\"instanceId\":\"xen-2\",\"shipDefId\":\"XEN\",\"createdTurn\":4},{\"instanceId\":\"xen-3\",\"shipDefId\":\"XEN\",\"createdTurn\":4},{\"instanceId\":\"xen-4\",\"shipDefId\":\"XEN\",\"createdTurn\":4},{\"instanceId\":\"evo-1\",\"shipDefId\":\"EVO\",\"createdTurn\":4},{\"instanceId\":\"evo-2\",\"shipDefId\":\"EVO\",\"createdTurn\":4},{\"instanceId\":\"queen\",\"shipDefId\":\"QUE\",\"createdTurn\":4},{\"instanceId\":\"dre-1\",\"shipDefId\":\"DRE\",\"createdTurn\":4},{\"instanceId\":\"dre-2\",\"shipDefId\":\"DRE\",\"createdTurn\":4},{\"instanceId\":\"sci-2\",\"shipDefId\":\"SCI\",\"createdTurn\":4},{\"instanceId\":\"sol-0\",\"shipDefId\":\"SOL\",\"createdTurn\":4,\"chargesCurrent\":0}],\"p2\":[{\"instanceId\":\"p2-def\",\"shipDefId\":\"DEF\",\"createdTurn\":4},{\"instanceId\":\"p2-fig\",\"shipDefId\":\"FIG\",\"createdTurn\":4},{\"instanceId\":\"enemy-0\",\"shipDefId\":\"FIG\",\"createdTurn\":4},{\"instanceId\":\"enemy-1\",\"shipDefId\":\"FIG\",\"createdTurn\":4},{\"instanceId\":\"enemy-2\",\"shipDefId\":\"FIG\",\"createdTurn\":4},{\"instanceId\":\"enemy-3\",\"shipDefId\":\"FIG\",\"createdTurn\":4},{\"instanceId\":\"enemy-hve\",\"shipDefId\":\"HVE\",\"createdTurn\":4},{\"instanceId\":\"enemy-dsw\",\"shipDefId\":\"DSW\",\"createdTurn\":4},{\"instanceId\":\"enemy-sol\",\"shipDefId\":\"SOL\",\"createdTurn\":4,\"chargesCurrent\":3},{\"instanceId\":\"enemy-qua\",\"shipDefId\":\"QUA\",\"createdTurn\":4,\"permanentConfiguration\":{\"selectedNumber\":4}}]},\"voidShipsByPlayerId\":{\"p1\":[],\"p2\":[]},\"visibleDice\":{\"diceRoll\":4,\"baseDiceRoll\":4,\"effectiveDiceRoll\":4,\"effectiveDiceRollByPlayerId\":{\"p1\":4,\"p2\":4},\"chronoswarmRolls\":[],\"cubeDiceValueByPlayerId\":{}},\"lastTurnStats\":{\"netByPlayerId\":{},\"damageByPlayerId\":{},\"healByPlayerId\":{}},\"controllersByPlayerId\":{},\"winStreakBonus\":{\"appliedCount\":0,\"recipientPlayerId\":null},\"savedLinesByPlayerId\":{\"p1\":60,\"p2\":30},\"joiningLinesByPlayerId\":{\"p1\":30,\"p2\":15},\"bonusLinesByPlayerId\":{\"p1\":4,\"p2\":0},\"bonusLinesOnEvenByPlayerId\":{\"p1\":0,\"p2\":0},\"joiningBonusLinesByPlayerId\":{\"p1\":0,\"p2\":0},\"bonusBreakdownByPlayerId\":{\"p1\":[{\"rowKind\":\"adjustment\",\"label\":\"Science Vessel\",\"amount\":4,\"amountText\":\"4\"}],\"p2\":[]},\"presentationEvents\":{\"shipActivationCueBatches\":[]},\"ancient\":{\"schemaVersion\":1,\"energyByPlayerId\":{\"p1\":{\"battleTurnNumber\":null,\"pool\":{\"green\":0,\"red\":0,\"blue\":0},\"sources\":[]},\"p2\":{\"battleTurnNumber\":null,\"pool\":{\"green\":0,\"red\":0,\"blue\":0},\"sources\":[]}},\"solarLedgerByPlayerId\":{\"p1\":{\"battleTurnNumber\":null,\"entries\":[]},\"p2\":{\"battleTurnNumber\":null,\"entries\":[]}},\"materializedSimulacrumFleetInstanceIdsByPlayerId\":{\"p1\":[],\"p2\":[]},\"materializedSimulacrumLedgerEntryIdsByPlayerId\":{\"p1\":[],\"p2\":[]}},\"thisTurn\":{\"identity\":{\"gameId\":\"perf-complex-drawing\",\"turnNumber\":8,\"phaseKey\":\"build.drawing\",\"sourceContextKey\":\"eaa2387e311e70cc\"},\"battleLog\":{\"turnNumber\":8,\"diceValue\":null,\"buildLinesByPlayerId\":{\"p1\":[],\"p2\":[]},\"battleLinesByPlayerId\":{\"p1\":[],\"p2\":[]},\"concealedBuildPlayerIds\":[\"p1\",\"p2\"]},\"estimatesByPlayerId\":{\"p1\":{\"status\":\"estimated\",\"identity\":{\"sourceContextKey\":\"4a054208b345deff\",\"draftKey\":\"5b9bc4ba528108e4\"},\"damage\":{\"total\":27,\"rows\":[{\"rowKind\":\"ship\",\"label\":\"Dreadnoughts\",\"count\":2,\"amount\":20,\"amountText\":\"20\"},{\"rowKind\":\"ship\",\"label\":\"Frigate\",\"count\":1,\"amount\":6,\"amountText\":\"6\"},{\"rowKind\":\"ship\",\"label\":\"Fighter\",\"count\":1,\"amount\":1,\"amountText\":\"1\"}]},\"healing\":{\"total\":22,\"rows\":[{\"rowKind\":\"adjustment\",\"label\":\"Science Vessel\",\"amount\":11,\"amountText\":\"11\"},{\"rowKind\":\"ship\",\"label\":\"Dreadnoughts\",\"count\":2,\"amount\":4,\"amountText\":\"4\"},{\"rowKind\":\"ship\",\"label\":\"Solar Grids\",\"count\":2,\"amount\":4,\"amountText\":\"4\"},{\"rowKind\":\"ship\",\"label\":\"Frigate\",\"count\":1,\"amount\":2,\"amountText\":\"2\"},{\"rowKind\":\"ship\",\"label\":\"Defender\",\"count\":1,\"amount\":1,\"amountText\":\"1\"}]},\"chargeDeclarationUncertain\":true},\"p2\":{\"status\":\"estimated\",\"identity\":{\"sourceContextKey\":\"1eac3c90a5806204\",\"draftKey\":\"5b9bc4ba528108e4\"},\"damage\":{\"total\":15,\"rows\":[{\"rowKind\":\"ship\",\"label\":\"Hive\",\"count\":1,\"amount\":10,\"amountText\":\"10\"},{\"rowKind\":\"ship\",\"label\":\"Fighters\",\"count\":5,\"amount\":5,\"amountText\":\"5\"}]},\"healing\":{\"total\":22,\"rows\":[{\"rowKind\":\"ship\",\"label\":\"Hive\",\"count\":1,\"amount\":10,\"amountText\":\"10\"},{\"rowKind\":\"ship\",\"label\":\"Defense Swarm\",\"count\":1,\"amount\":6,\"amountText\":\"6\"},{\"rowKind\":\"ship\",\"label\":\"Quantum Mystic\",\"count\":1,\"amount\":5,\"amountText\":\"5\"},{\"rowKind\":\"ship\",\"label\":\"Defender\",\"count\":1,\"amount\":1,\"amountText\":\"1\"}]},\"chargeDeclarationUncertain\":true,\"withAutocast\":{\"damage\":{\"total\":16,\"rows\":[{\"rowKind\":\"ship\",\"label\":\"Hive\",\"count\":1,\"amount\":10,\"amountText\":\"10\"},{\"rowKind\":\"ship\",\"label\":\"Fighters\",\"count\":5,\"amount\":5,\"amountText\":\"5\"},{\"rowKind\":\"solar_power\",\"solarPowerId\":\"SAST\",\"label\":\"Asteroid\",\"count\":1,\"amount\":1,\"amountText\":\"1\"}]},\"healing\":{\"total\":23,\"rows\":[{\"rowKind\":\"ship\",\"label\":\"Hive\",\"count\":1,\"amount\":10,\"amountText\":\"10\"},{\"rowKind\":\"ship\",\"label\":\"Defense Swarm\",\"count\":1,\"amount\":6,\"amountText\":\"6\"},{\"rowKind\":\"ship\",\"label\":\"Quantum Mystic\",\"count\":1,\"amount\":5,\"amountText\":\"5\"},{\"rowKind\":\"ship\",\"label\":\"Defender\",\"count\":1,\"amount\":1,\"amountText\":\"1\"},{\"rowKind\":\"solar_power\",\"solarPowerId\":\"SLIF\",\"label\":\"Life\",\"count\":1,\"amount\":1,\"amountText\":\"1\"}]}},\"otherSolarPowersPossible\":false}}}},\"requester\":{\"playerId\":\"spec\",\"availableActions\":[],\"winStreakReset\":{\"canRestart\":false,\"lifecycle\":null},\"buildEconomy\":null,\"buildEconomyByPlayerId\":{\"p1\":{\"ordinaryLinesAvailable\":60,\"joiningLinesAvailable\":30,\"baseRollLines\":4,\"ordinaryBonusLines\":4,\"ordinaryBonusLinesOnEven\":0,\"joiningBonusLines\":0,\"chronoswarmBonusLines\":0,\"linesDistributed\":false},\"p2\":{\"ordinaryLinesAvailable\":30,\"joiningLinesAvailable\":15,\"baseRollLines\":4,\"ordinaryBonusLines\":0,\"ordinaryBonusLinesOnEven\":0,\"joiningBonusLines\":0,\"chronoswarmBonusLines\":0,\"linesDistributed\":false}},\"lastTurnDamageDealtBreakdownByPlayerId\":{},\"lastTurnHealingReceivedBreakdownByPlayerId\":{},\"presentationEvents\":{\"shipActivationCueBatches\":[]},\"thisTurn\":null},\"result\":{\"winnerPlayerId\":null,\"resultReason\":null}}"
  },
  {
    "name": "27-ship-reveal-p1",
    "state": {
      "gameId": "perf-complex-reveal",
      "status": "active",
      "stateRevision": 12,
      "players": [
        {
          "id": "p1",
          "name": "One",
          "role": "player",
          "faction": "xenite",
          "health": 20,
          "lines": 60,
          "joiningLines": 30
        },
        {
          "id": "p2",
          "name": "Two",
          "role": "player",
          "faction": "ancient",
          "health": 18,
          "lines": 30,
          "joiningLines": 15
        },
        {
          "id": "spec",
          "name": "Watcher",
          "role": "spectator",
          "faction": null
        }
      ],
      "gameData": {
        "turnNumber": 8,
        "currentPhase": "battle",
        "currentSubPhase": "reveal",
        "phaseReadiness": [],
        "ships": {
          "p1": [
            {
              "instanceId": "p1-def",
              "shipDefId": "DEF",
              "createdTurn": 4
            },
            {
              "instanceId": "p1-fig",
              "shipDefId": "FIG",
              "createdTurn": 4
            },
            {
              "instanceId": "p1-com",
              "shipDefId": "COM",
              "createdTurn": 4
            },
            {
              "instanceId": "p1-fri",
              "shipDefId": "FRI",
              "createdTurn": 4
            },
            {
              "instanceId": "p1-sci",
              "shipDefId": "SCI",
              "createdTurn": 4
            },
            {
              "instanceId": "p1-sol",
              "shipDefId": "SOL",
              "createdTurn": 4,
              "chargesCurrent": 1
            },
            {
              "instanceId": "xen-0",
              "shipDefId": "XEN",
              "createdTurn": 4
            },
            {
              "instanceId": "xen-1",
              "shipDefId": "XEN",
              "createdTurn": 4
            },
            {
              "instanceId": "xen-2",
              "shipDefId": "XEN",
              "createdTurn": 4
            },
            {
              "instanceId": "xen-3",
              "shipDefId": "XEN",
              "createdTurn": 4
            },
            {
              "instanceId": "xen-4",
              "shipDefId": "XEN",
              "createdTurn": 4
            },
            {
              "instanceId": "evo-1",
              "shipDefId": "EVO",
              "createdTurn": 4
            },
            {
              "instanceId": "evo-2",
              "shipDefId": "EVO",
              "createdTurn": 4
            },
            {
              "instanceId": "queen",
              "shipDefId": "QUE",
              "createdTurn": 4
            },
            {
              "instanceId": "dre-1",
              "shipDefId": "DRE",
              "createdTurn": 4
            },
            {
              "instanceId": "dre-2",
              "shipDefId": "DRE",
              "createdTurn": 4
            },
            {
              "instanceId": "sci-2",
              "shipDefId": "SCI",
              "createdTurn": 4
            },
            {
              "instanceId": "sol-0",
              "shipDefId": "SOL",
              "createdTurn": 4,
              "chargesCurrent": 0
            }
          ],
          "p2": [
            {
              "instanceId": "p2-def",
              "shipDefId": "DEF",
              "createdTurn": 4
            },
            {
              "instanceId": "p2-fig",
              "shipDefId": "FIG",
              "createdTurn": 4
            },
            {
              "instanceId": "enemy-0",
              "shipDefId": "FIG",
              "createdTurn": 4
            },
            {
              "instanceId": "enemy-1",
              "shipDefId": "FIG",
              "createdTurn": 4
            },
            {
              "instanceId": "enemy-2",
              "shipDefId": "FIG",
              "createdTurn": 4
            },
            {
              "instanceId": "enemy-3",
              "shipDefId": "FIG",
              "createdTurn": 4
            },
            {
              "instanceId": "enemy-hve",
              "shipDefId": "HVE",
              "createdTurn": 4
            },
            {
              "instanceId": "enemy-dsw",
              "shipDefId": "DSW",
              "createdTurn": 4
            },
            {
              "instanceId": "enemy-sol",
              "shipDefId": "SOL",
              "createdTurn": 4,
              "chargesCurrent": 3
            },
            {
              "instanceId": "enemy-qua",
              "shipDefId": "QUA",
              "createdTurn": 4,
              "permanentConfiguration": {
                "selectedNumber": 4
              }
            }
          ]
        },
        "voidShipsByPlayerId": {
          "p1": [],
          "p2": []
        },
        "powerMemory": {
          "onceOnlyFired": {},
          "frigateTriggerByInstanceId": {
            "p1-fri": 4
          },
          "quantumMysticRevealByInstanceId": {
            "enemy-qua": {
              "battleTurnNumber": 8,
              "controllerPlayerId": "p2"
            }
          }
        },
        "ancient": {
          "schemaVersion": 1,
          "energyByPlayerId": {
            "p2": {
              "battleTurnNumber": 8,
              "pool": {
                "green": 3,
                "red": 3,
                "blue": 1
              },
              "sources": []
            }
          },
          "acceptedDeclarationByPlayerId": {},
          "solarLedgerByPlayerId": {},
          "pendingSimulacrumCopies": [],
          "pendingBlackHoleDestructions": []
        },
        "turnData": {
          "turnNumber": 8,
          "currentMajorPhase": "battle",
          "currentSubPhase": "reveal",
          "commitments": {},
          "baseDiceRoll": 4,
          "diceRoll": 4,
          "effectiveDiceRoll": 4,
          "effectiveDiceRollByPlayerId": {
            "p1": 4,
            "p2": 4
          },
          "diceOverrideSourceByPlayerId": {
            "p1": "main",
            "p2": "main"
          },
          "chronoswarmRolls": [],
          "drawingPreludeByPlayerId": {
            "p1": {
              "turnNumber": 8,
              "requiredPassCount": 1,
              "activePassIndex": 1,
              "status": "complete",
              "eligibleSourcePowers": [],
              "resolvedSourcePowerKeysByPass": {}
            },
            "p2": {
              "turnNumber": 8,
              "requiredPassCount": 1,
              "activePassIndex": 1,
              "status": "complete",
              "eligibleSourcePowers": [],
              "resolvedSourcePowerKeysByPass": {}
            }
          },
          "buildDrawingPublicFleetByPlayerId": {
            "p1": [
              {
                "instanceId": "p1-def",
                "shipDefId": "DEF",
                "createdTurn": 4
              },
              {
                "instanceId": "p1-fig",
                "shipDefId": "FIG",
                "createdTurn": 4
              },
              {
                "instanceId": "p1-com",
                "shipDefId": "COM",
                "createdTurn": 4
              },
              {
                "instanceId": "p1-fri",
                "shipDefId": "FRI",
                "createdTurn": 4
              },
              {
                "instanceId": "p1-sci",
                "shipDefId": "SCI",
                "createdTurn": 4
              },
              {
                "instanceId": "p1-sol",
                "shipDefId": "SOL",
                "createdTurn": 4,
                "chargesCurrent": 1
              },
              {
                "instanceId": "xen-0",
                "shipDefId": "XEN",
                "createdTurn": 4
              },
              {
                "instanceId": "xen-1",
                "shipDefId": "XEN",
                "createdTurn": 4
              },
              {
                "instanceId": "xen-2",
                "shipDefId": "XEN",
                "createdTurn": 4
              },
              {
                "instanceId": "xen-3",
                "shipDefId": "XEN",
                "createdTurn": 4
              },
              {
                "instanceId": "xen-4",
                "shipDefId": "XEN",
                "createdTurn": 4
              },
              {
                "instanceId": "evo-1",
                "shipDefId": "EVO",
                "createdTurn": 4
              },
              {
                "instanceId": "evo-2",
                "shipDefId": "EVO",
                "createdTurn": 4
              },
              {
                "instanceId": "queen",
                "shipDefId": "QUE",
                "createdTurn": 4
              },
              {
                "instanceId": "dre-1",
                "shipDefId": "DRE",
                "createdTurn": 4
              },
              {
                "instanceId": "dre-2",
                "shipDefId": "DRE",
                "createdTurn": 4
              },
              {
                "instanceId": "sci-2",
                "shipDefId": "SCI",
                "createdTurn": 4
              },
              {
                "instanceId": "sol-0",
                "shipDefId": "SOL",
                "createdTurn": 4,
                "chargesCurrent": 0
              }
            ],
            "p2": [
              {
                "instanceId": "p2-def",
                "shipDefId": "DEF",
                "createdTurn": 4
              },
              {
                "instanceId": "p2-fig",
                "shipDefId": "FIG",
                "createdTurn": 4
              },
              {
                "instanceId": "enemy-0",
                "shipDefId": "FIG",
                "createdTurn": 4
              },
              {
                "instanceId": "enemy-1",
                "shipDefId": "FIG",
                "createdTurn": 4
              },
              {
                "instanceId": "enemy-2",
                "shipDefId": "FIG",
                "createdTurn": 4
              },
              {
                "instanceId": "enemy-3",
                "shipDefId": "FIG",
                "createdTurn": 4
              },
              {
                "instanceId": "enemy-hve",
                "shipDefId": "HVE",
                "createdTurn": 4
              },
              {
                "instanceId": "enemy-dsw",
                "shipDefId": "DSW",
                "createdTurn": 4
              },
              {
                "instanceId": "enemy-sol",
                "shipDefId": "SOL",
                "createdTurn": 4,
                "chargesCurrent": 3
              },
              {
                "instanceId": "enemy-qua",
                "shipDefId": "QUA",
                "createdTurn": 4,
                "permanentConfiguration": {
                  "selectedNumber": 4
                }
              }
            ]
          },
          "buildDrawingPublicSavedResourcesByPlayerId": {
            "p1": {
              "savedLines": 60,
              "savedJoiningLines": 30
            },
            "p2": {
              "savedLines": 30,
              "savedJoiningLines": 15
            }
          },
          "ancientBattleRevealPreparedTurnNumber": 8
        }
      },
      "actions": [],
      "battleLogScratch": {
        "currentTurnCapture": null,
        "lastFinalizedTurnNumber": 7,
        "archiveCheckpoint": null
      }
    },
    "viewer": "p1",
    "nowMs": 1800000000000,
    "json": "{\"gameId\":\"perf-complex-reveal\",\"status\":\"active\",\"stateRevision\":12,\"players\":[{\"id\":\"p1\",\"name\":\"One\",\"role\":\"player\",\"faction\":\"xenite\",\"health\":20,\"lines\":60,\"joiningLines\":30,\"isReady\":false},{\"id\":\"p2\",\"name\":\"Two\",\"role\":\"player\",\"faction\":\"ancient\",\"health\":18,\"lines\":30,\"joiningLines\":15,\"isReady\":false},{\"id\":\"spec\",\"name\":\"Watcher\",\"role\":\"spectator\",\"faction\":null,\"isReady\":false}],\"gameData\":{\"turnNumber\":8,\"currentPhase\":\"battle\",\"currentSubPhase\":\"reveal\",\"phaseReadiness\":[],\"ships\":{\"p1\":[{\"instanceId\":\"p1-def\",\"shipDefId\":\"DEF\",\"createdTurn\":4},{\"instanceId\":\"p1-fig\",\"shipDefId\":\"FIG\",\"createdTurn\":4},{\"instanceId\":\"p1-com\",\"shipDefId\":\"COM\",\"createdTurn\":4},{\"instanceId\":\"p1-fri\",\"shipDefId\":\"FRI\",\"createdTurn\":4},{\"instanceId\":\"p1-sci\",\"shipDefId\":\"SCI\",\"createdTurn\":4},{\"instanceId\":\"p1-sol\",\"shipDefId\":\"SOL\",\"createdTurn\":4,\"chargesCurrent\":1},{\"instanceId\":\"xen-0\",\"shipDefId\":\"XEN\",\"createdTurn\":4},{\"instanceId\":\"xen-1\",\"shipDefId\":\"XEN\",\"createdTurn\":4},{\"instanceId\":\"xen-2\",\"shipDefId\":\"XEN\",\"createdTurn\":4},{\"instanceId\":\"xen-3\",\"shipDefId\":\"XEN\",\"createdTurn\":4},{\"instanceId\":\"xen-4\",\"shipDefId\":\"XEN\",\"createdTurn\":4},{\"instanceId\":\"evo-1\",\"shipDefId\":\"EVO\",\"createdTurn\":4},{\"instanceId\":\"evo-2\",\"shipDefId\":\"EVO\",\"createdTurn\":4},{\"instanceId\":\"queen\",\"shipDefId\":\"QUE\",\"createdTurn\":4},{\"instanceId\":\"dre-1\",\"shipDefId\":\"DRE\",\"createdTurn\":4},{\"instanceId\":\"dre-2\",\"shipDefId\":\"DRE\",\"createdTurn\":4},{\"instanceId\":\"sci-2\",\"shipDefId\":\"SCI\",\"createdTurn\":4},{\"instanceId\":\"sol-0\",\"shipDefId\":\"SOL\",\"createdTurn\":4,\"chargesCurrent\":0}],\"p2\":[{\"instanceId\":\"p2-def\",\"shipDefId\":\"DEF\",\"createdTurn\":4},{\"instanceId\":\"p2-fig\",\"shipDefId\":\"FIG\",\"createdTurn\":4},{\"instanceId\":\"enemy-0\",\"shipDefId\":\"FIG\",\"createdTurn\":4},{\"instanceId\":\"enemy-1\",\"shipDefId\":\"FIG\",\"createdTurn\":4},{\"instanceId\":\"enemy-2\",\"shipDefId\":\"FIG\",\"createdTurn\":4},{\"instanceId\":\"enemy-3\",\"shipDefId\":\"FIG\",\"createdTurn\":4},{\"instanceId\":\"enemy-hve\",\"shipDefId\":\"HVE\",\"createdTurn\":4},{\"instanceId\":\"enemy-dsw\",\"shipDefId\":\"DSW\",\"createdTurn\":4},{\"instanceId\":\"enemy-sol\",\"shipDefId\":\"SOL\",\"createdTurn\":4,\"chargesCurrent\":3},{\"instanceId\":\"enemy-qua\",\"shipDefId\":\"QUA\",\"createdTurn\":4,\"permanentConfiguration\":{\"selectedNumber\":4}}]},\"voidShipsByPlayerId\":{\"p1\":[],\"p2\":[]},\"powerMemory\":{\"onceOnlyFired\":{},\"frigateTriggerByInstanceId\":{\"p1-fri\":4},\"quantumMysticRevealByInstanceId\":{\"enemy-qua\":{\"battleTurnNumber\":8,\"controllerPlayerId\":\"p2\"}}},\"turnData\":{\"turnNumber\":8,\"currentMajorPhase\":\"battle\",\"currentSubPhase\":\"reveal\",\"commitments\":{},\"baseDiceRoll\":4,\"diceRoll\":4,\"effectiveDiceRoll\":4,\"effectiveDiceRollByPlayerId\":{\"p1\":4,\"p2\":4},\"diceOverrideSourceByPlayerId\":{\"p1\":\"main\",\"p2\":\"main\"},\"chronoswarmRolls\":[],\"buildDrawingPublicSavedResourcesByPlayerId\":{\"p1\":{\"savedLines\":60,\"savedJoiningLines\":30},\"p2\":{\"savedLines\":30,\"savedJoiningLines\":15}},\"chronoswarmCountByPlayerId\":{},\"pendingKnoRerollChoiceByPassByPlayerId\":{},\"pendingCubeDiceChoiceByPlayerId\":{}}},\"actions\":[],\"currentPhase\":\"battle\",\"currentSubPhase\":\"reveal\",\"clock\":null,\"meta\":{\"turnNumber\":8,\"phaseKey\":\"battle.reveal\",\"subPhaseKey\":\"reveal\"},\"publicState\":{\"players\":[{\"id\":\"p1\",\"name\":\"One\",\"role\":\"player\",\"faction\":\"xenite\",\"health\":20,\"lines\":60,\"joiningLines\":30,\"isReady\":false,\"maxHealth\":35},{\"id\":\"p2\",\"name\":\"Two\",\"role\":\"player\",\"faction\":\"ancient\",\"health\":18,\"lines\":30,\"joiningLines\":15,\"isReady\":false,\"maxHealth\":35},{\"id\":\"spec\",\"name\":\"Watcher\",\"role\":\"spectator\",\"faction\":null,\"isReady\":false,\"maxHealth\":35}],\"phaseReadiness\":[],\"clock\":null,\"ships\":{\"p1\":[{\"instanceId\":\"p1-def\",\"shipDefId\":\"DEF\",\"createdTurn\":4},{\"instanceId\":\"p1-fig\",\"shipDefId\":\"FIG\",\"createdTurn\":4},{\"instanceId\":\"p1-com\",\"shipDefId\":\"COM\",\"createdTurn\":4},{\"instanceId\":\"p1-fri\",\"shipDefId\":\"FRI\",\"createdTurn\":4},{\"instanceId\":\"p1-sci\",\"shipDefId\":\"SCI\",\"createdTurn\":4},{\"instanceId\":\"p1-sol\",\"shipDefId\":\"SOL\",\"createdTurn\":4,\"chargesCurrent\":1},{\"instanceId\":\"xen-0\",\"shipDefId\":\"XEN\",\"createdTurn\":4},{\"instanceId\":\"xen-1\",\"shipDefId\":\"XEN\",\"createdTurn\":4},{\"instanceId\":\"xen-2\",\"shipDefId\":\"XEN\",\"createdTurn\":4},{\"instanceId\":\"xen-3\",\"shipDefId\":\"XEN\",\"createdTurn\":4},{\"instanceId\":\"xen-4\",\"shipDefId\":\"XEN\",\"createdTurn\":4},{\"instanceId\":\"evo-1\",\"shipDefId\":\"EVO\",\"createdTurn\":4},{\"instanceId\":\"evo-2\",\"shipDefId\":\"EVO\",\"createdTurn\":4},{\"instanceId\":\"queen\",\"shipDefId\":\"QUE\",\"createdTurn\":4},{\"instanceId\":\"dre-1\",\"shipDefId\":\"DRE\",\"createdTurn\":4},{\"instanceId\":\"dre-2\",\"shipDefId\":\"DRE\",\"createdTurn\":4},{\"instanceId\":\"sci-2\",\"shipDefId\":\"SCI\",\"createdTurn\":4},{\"instanceId\":\"sol-0\",\"shipDefId\":\"SOL\",\"createdTurn\":4,\"chargesCurrent\":0}],\"p2\":[{\"instanceId\":\"p2-def\",\"shipDefId\":\"DEF\",\"createdTurn\":4},{\"instanceId\":\"p2-fig\",\"shipDefId\":\"FIG\",\"createdTurn\":4},{\"instanceId\":\"enemy-0\",\"shipDefId\":\"FIG\",\"createdTurn\":4},{\"instanceId\":\"enemy-1\",\"shipDefId\":\"FIG\",\"createdTurn\":4},{\"instanceId\":\"enemy-2\",\"shipDefId\":\"FIG\",\"createdTurn\":4},{\"instanceId\":\"enemy-3\",\"shipDefId\":\"FIG\",\"createdTurn\":4},{\"instanceId\":\"enemy-hve\",\"shipDefId\":\"HVE\",\"createdTurn\":4},{\"instanceId\":\"enemy-dsw\",\"shipDefId\":\"DSW\",\"createdTurn\":4},{\"instanceId\":\"enemy-sol\",\"shipDefId\":\"SOL\",\"createdTurn\":4,\"chargesCurrent\":3},{\"instanceId\":\"enemy-qua\",\"shipDefId\":\"QUA\",\"createdTurn\":4,\"permanentConfiguration\":{\"selectedNumber\":4}}]},\"voidShipsByPlayerId\":{\"p1\":[],\"p2\":[]},\"visibleDice\":{\"diceRoll\":4,\"baseDiceRoll\":4,\"effectiveDiceRoll\":4,\"effectiveDiceRollByPlayerId\":{\"p1\":4,\"p2\":4},\"chronoswarmRolls\":[],\"cubeDiceValueByPlayerId\":{}},\"lastTurnStats\":{\"netByPlayerId\":{},\"damageByPlayerId\":{},\"healByPlayerId\":{}},\"controllersByPlayerId\":{},\"winStreakBonus\":{\"appliedCount\":0,\"recipientPlayerId\":null},\"savedLinesByPlayerId\":{\"p1\":60,\"p2\":30},\"joiningLinesByPlayerId\":{\"p1\":30,\"p2\":15},\"bonusLinesByPlayerId\":{\"p1\":4,\"p2\":0},\"bonusLinesOnEvenByPlayerId\":{\"p1\":0,\"p2\":0},\"joiningBonusLinesByPlayerId\":{\"p1\":0,\"p2\":0},\"bonusBreakdownByPlayerId\":{\"p1\":[{\"rowKind\":\"adjustment\",\"label\":\"Science Vessel\",\"amount\":4,\"amountText\":\"4\"}],\"p2\":[]},\"presentationEvents\":{\"shipActivationCueBatches\":[]},\"ancient\":{\"schemaVersion\":1,\"energyByPlayerId\":{\"p1\":{\"battleTurnNumber\":null,\"pool\":{\"green\":0,\"red\":0,\"blue\":0},\"sources\":[]},\"p2\":{\"battleTurnNumber\":8,\"pool\":{\"green\":3,\"red\":3,\"blue\":1},\"sources\":[]}},\"solarLedgerByPlayerId\":{\"p1\":{\"battleTurnNumber\":null,\"entries\":[]},\"p2\":{\"battleTurnNumber\":null,\"entries\":[]}},\"materializedSimulacrumFleetInstanceIdsByPlayerId\":{\"p1\":[],\"p2\":[]},\"materializedSimulacrumLedgerEntryIdsByPlayerId\":{\"p1\":[],\"p2\":[]}},\"thisTurn\":{\"identity\":{\"gameId\":\"perf-complex-reveal\",\"turnNumber\":8,\"phaseKey\":\"battle.reveal\",\"sourceContextKey\":\"b9e04a256ef1708d\"},\"battleLog\":{\"turnNumber\":8,\"diceValue\":null,\"buildLinesByPlayerId\":{\"p1\":[],\"p2\":[]},\"battleLinesByPlayerId\":{\"p1\":[],\"p2\":[]},\"concealedBuildPlayerIds\":[]},\"estimatesByPlayerId\":{\"p1\":{\"status\":\"estimated\",\"identity\":{\"sourceContextKey\":\"80d1a532fd5186b1\",\"draftKey\":\"5b9bc4ba528108e4\"},\"damage\":{\"total\":27,\"rows\":[{\"rowKind\":\"ship\",\"label\":\"Dreadnoughts\",\"count\":2,\"amount\":20,\"amountText\":\"20\"},{\"rowKind\":\"ship\",\"label\":\"Frigate\",\"count\":1,\"amount\":6,\"amountText\":\"6\"},{\"rowKind\":\"ship\",\"label\":\"Fighter\",\"count\":1,\"amount\":1,\"amountText\":\"1\"}]},\"healing\":{\"total\":18,\"rows\":[{\"rowKind\":\"adjustment\",\"label\":\"Science Vessel\",\"amount\":9,\"amountText\":\"9\"},{\"rowKind\":\"ship\",\"label\":\"Dreadnoughts\",\"count\":2,\"amount\":4,\"amountText\":\"4\"},{\"rowKind\":\"ship\",\"label\":\"Frigate\",\"count\":1,\"amount\":2,\"amountText\":\"2\"},{\"rowKind\":\"ship\",\"label\":\"Solar Grid\",\"count\":1,\"amount\":2,\"amountText\":\"2\"},{\"rowKind\":\"ship\",\"label\":\"Defender\",\"count\":1,\"amount\":1,\"amountText\":\"1\"}]},\"chargeDeclarationUncertain\":true},\"p2\":{\"status\":\"estimated\",\"identity\":{\"sourceContextKey\":\"bc67d9ca675ab9a1\",\"draftKey\":\"5b9bc4ba528108e4\"},\"damage\":{\"total\":15,\"rows\":[{\"rowKind\":\"ship\",\"label\":\"Hive\",\"count\":1,\"amount\":10,\"amountText\":\"10\"},{\"rowKind\":\"ship\",\"label\":\"Fighters\",\"count\":5,\"amount\":5,\"amountText\":\"5\"}]},\"healing\":{\"total\":22,\"rows\":[{\"rowKind\":\"ship\",\"label\":\"Hive\",\"count\":1,\"amount\":10,\"amountText\":\"10\"},{\"rowKind\":\"ship\",\"label\":\"Defense Swarm\",\"count\":1,\"amount\":6,\"amountText\":\"6\"},{\"rowKind\":\"ship\",\"label\":\"Quantum Mystic\",\"count\":1,\"amount\":5,\"amountText\":\"5\"},{\"rowKind\":\"ship\",\"label\":\"Defender\",\"count\":1,\"amount\":1,\"amountText\":\"1\"}]},\"chargeDeclarationUncertain\":true,\"withAutocast\":{\"damage\":{\"total\":22,\"rows\":[{\"rowKind\":\"ship\",\"label\":\"Hive\",\"count\":1,\"amount\":10,\"amountText\":\"10\"},{\"rowKind\":\"solar_power\",\"solarPowerId\":\"SSUP\",\"label\":\"Supernova\",\"count\":1,\"amount\":7,\"amountText\":\"7\"},{\"rowKind\":\"ship\",\"label\":\"Fighters\",\"count\":5,\"amount\":5,\"amountText\":\"5\"}]},\"healing\":{\"total\":30,\"rows\":[{\"rowKind\":\"ship\",\"label\":\"Hive\",\"count\":1,\"amount\":10,\"amountText\":\"10\"},{\"rowKind\":\"solar_power\",\"solarPowerId\":\"SSTA\",\"label\":\"Star Birth\",\"count\":1,\"amount\":8,\"amountText\":\"8\"},{\"rowKind\":\"ship\",\"label\":\"Defense Swarm\",\"count\":1,\"amount\":6,\"amountText\":\"6\"},{\"rowKind\":\"ship\",\"label\":\"Quantum Mystic\",\"count\":1,\"amount\":5,\"amountText\":\"5\"},{\"rowKind\":\"ship\",\"label\":\"Defender\",\"count\":1,\"amount\":1,\"amountText\":\"1\"}]}},\"otherSolarPowersPossible\":false}}}},\"requester\":{\"playerId\":\"p1\",\"availableActions\":[],\"winStreakReset\":{\"canRestart\":false,\"lifecycle\":null},\"buildEconomy\":{\"ordinaryLinesAvailable\":60,\"joiningLinesAvailable\":30,\"baseRollLines\":4,\"ordinaryBonusLines\":4,\"ordinaryBonusLinesOnEven\":0,\"joiningBonusLines\":0,\"chronoswarmBonusLines\":0,\"linesDistributed\":false},\"buildEconomyByPlayerId\":{\"p1\":{\"ordinaryLinesAvailable\":60,\"joiningLinesAvailable\":30,\"baseRollLines\":4,\"ordinaryBonusLines\":4,\"ordinaryBonusLinesOnEven\":0,\"joiningBonusLines\":0,\"chronoswarmBonusLines\":0,\"linesDistributed\":false},\"p2\":{\"ordinaryLinesAvailable\":30,\"joiningLinesAvailable\":15,\"baseRollLines\":4,\"ordinaryBonusLines\":0,\"ordinaryBonusLinesOnEven\":0,\"joiningBonusLines\":0,\"chronoswarmBonusLines\":0,\"linesDistributed\":false}},\"lastTurnDamageDealtBreakdownByPlayerId\":{},\"lastTurnHealingReceivedBreakdownByPlayerId\":{},\"presentationEvents\":{\"shipActivationCueBatches\":[]},\"thisTurn\":null},\"result\":{\"winnerPlayerId\":null,\"resultReason\":null}}"
  },
  {
    "name": "27-ship-reveal-p2",
    "state": {
      "gameId": "perf-complex-reveal",
      "status": "active",
      "stateRevision": 12,
      "players": [
        {
          "id": "p1",
          "name": "One",
          "role": "player",
          "faction": "xenite",
          "health": 20,
          "lines": 60,
          "joiningLines": 30
        },
        {
          "id": "p2",
          "name": "Two",
          "role": "player",
          "faction": "ancient",
          "health": 18,
          "lines": 30,
          "joiningLines": 15
        },
        {
          "id": "spec",
          "name": "Watcher",
          "role": "spectator",
          "faction": null
        }
      ],
      "gameData": {
        "turnNumber": 8,
        "currentPhase": "battle",
        "currentSubPhase": "reveal",
        "phaseReadiness": [],
        "ships": {
          "p1": [
            {
              "instanceId": "p1-def",
              "shipDefId": "DEF",
              "createdTurn": 4
            },
            {
              "instanceId": "p1-fig",
              "shipDefId": "FIG",
              "createdTurn": 4
            },
            {
              "instanceId": "p1-com",
              "shipDefId": "COM",
              "createdTurn": 4
            },
            {
              "instanceId": "p1-fri",
              "shipDefId": "FRI",
              "createdTurn": 4
            },
            {
              "instanceId": "p1-sci",
              "shipDefId": "SCI",
              "createdTurn": 4
            },
            {
              "instanceId": "p1-sol",
              "shipDefId": "SOL",
              "createdTurn": 4,
              "chargesCurrent": 1
            },
            {
              "instanceId": "xen-0",
              "shipDefId": "XEN",
              "createdTurn": 4
            },
            {
              "instanceId": "xen-1",
              "shipDefId": "XEN",
              "createdTurn": 4
            },
            {
              "instanceId": "xen-2",
              "shipDefId": "XEN",
              "createdTurn": 4
            },
            {
              "instanceId": "xen-3",
              "shipDefId": "XEN",
              "createdTurn": 4
            },
            {
              "instanceId": "xen-4",
              "shipDefId": "XEN",
              "createdTurn": 4
            },
            {
              "instanceId": "evo-1",
              "shipDefId": "EVO",
              "createdTurn": 4
            },
            {
              "instanceId": "evo-2",
              "shipDefId": "EVO",
              "createdTurn": 4
            },
            {
              "instanceId": "queen",
              "shipDefId": "QUE",
              "createdTurn": 4
            },
            {
              "instanceId": "dre-1",
              "shipDefId": "DRE",
              "createdTurn": 4
            },
            {
              "instanceId": "dre-2",
              "shipDefId": "DRE",
              "createdTurn": 4
            },
            {
              "instanceId": "sci-2",
              "shipDefId": "SCI",
              "createdTurn": 4
            },
            {
              "instanceId": "sol-0",
              "shipDefId": "SOL",
              "createdTurn": 4,
              "chargesCurrent": 0
            }
          ],
          "p2": [
            {
              "instanceId": "p2-def",
              "shipDefId": "DEF",
              "createdTurn": 4
            },
            {
              "instanceId": "p2-fig",
              "shipDefId": "FIG",
              "createdTurn": 4
            },
            {
              "instanceId": "enemy-0",
              "shipDefId": "FIG",
              "createdTurn": 4
            },
            {
              "instanceId": "enemy-1",
              "shipDefId": "FIG",
              "createdTurn": 4
            },
            {
              "instanceId": "enemy-2",
              "shipDefId": "FIG",
              "createdTurn": 4
            },
            {
              "instanceId": "enemy-3",
              "shipDefId": "FIG",
              "createdTurn": 4
            },
            {
              "instanceId": "enemy-hve",
              "shipDefId": "HVE",
              "createdTurn": 4
            },
            {
              "instanceId": "enemy-dsw",
              "shipDefId": "DSW",
              "createdTurn": 4
            },
            {
              "instanceId": "enemy-sol",
              "shipDefId": "SOL",
              "createdTurn": 4,
              "chargesCurrent": 3
            },
            {
              "instanceId": "enemy-qua",
              "shipDefId": "QUA",
              "createdTurn": 4,
              "permanentConfiguration": {
                "selectedNumber": 4
              }
            }
          ]
        },
        "voidShipsByPlayerId": {
          "p1": [],
          "p2": []
        },
        "powerMemory": {
          "onceOnlyFired": {},
          "frigateTriggerByInstanceId": {
            "p1-fri": 4
          },
          "quantumMysticRevealByInstanceId": {
            "enemy-qua": {
              "battleTurnNumber": 8,
              "controllerPlayerId": "p2"
            }
          }
        },
        "ancient": {
          "schemaVersion": 1,
          "energyByPlayerId": {
            "p2": {
              "battleTurnNumber": 8,
              "pool": {
                "green": 3,
                "red": 3,
                "blue": 1
              },
              "sources": []
            }
          },
          "acceptedDeclarationByPlayerId": {},
          "solarLedgerByPlayerId": {},
          "pendingSimulacrumCopies": [],
          "pendingBlackHoleDestructions": []
        },
        "turnData": {
          "turnNumber": 8,
          "currentMajorPhase": "battle",
          "currentSubPhase": "reveal",
          "commitments": {},
          "baseDiceRoll": 4,
          "diceRoll": 4,
          "effectiveDiceRoll": 4,
          "effectiveDiceRollByPlayerId": {
            "p1": 4,
            "p2": 4
          },
          "diceOverrideSourceByPlayerId": {
            "p1": "main",
            "p2": "main"
          },
          "chronoswarmRolls": [],
          "drawingPreludeByPlayerId": {
            "p1": {
              "turnNumber": 8,
              "requiredPassCount": 1,
              "activePassIndex": 1,
              "status": "complete",
              "eligibleSourcePowers": [],
              "resolvedSourcePowerKeysByPass": {}
            },
            "p2": {
              "turnNumber": 8,
              "requiredPassCount": 1,
              "activePassIndex": 1,
              "status": "complete",
              "eligibleSourcePowers": [],
              "resolvedSourcePowerKeysByPass": {}
            }
          },
          "buildDrawingPublicFleetByPlayerId": {
            "p1": [
              {
                "instanceId": "p1-def",
                "shipDefId": "DEF",
                "createdTurn": 4
              },
              {
                "instanceId": "p1-fig",
                "shipDefId": "FIG",
                "createdTurn": 4
              },
              {
                "instanceId": "p1-com",
                "shipDefId": "COM",
                "createdTurn": 4
              },
              {
                "instanceId": "p1-fri",
                "shipDefId": "FRI",
                "createdTurn": 4
              },
              {
                "instanceId": "p1-sci",
                "shipDefId": "SCI",
                "createdTurn": 4
              },
              {
                "instanceId": "p1-sol",
                "shipDefId": "SOL",
                "createdTurn": 4,
                "chargesCurrent": 1
              },
              {
                "instanceId": "xen-0",
                "shipDefId": "XEN",
                "createdTurn": 4
              },
              {
                "instanceId": "xen-1",
                "shipDefId": "XEN",
                "createdTurn": 4
              },
              {
                "instanceId": "xen-2",
                "shipDefId": "XEN",
                "createdTurn": 4
              },
              {
                "instanceId": "xen-3",
                "shipDefId": "XEN",
                "createdTurn": 4
              },
              {
                "instanceId": "xen-4",
                "shipDefId": "XEN",
                "createdTurn": 4
              },
              {
                "instanceId": "evo-1",
                "shipDefId": "EVO",
                "createdTurn": 4
              },
              {
                "instanceId": "evo-2",
                "shipDefId": "EVO",
                "createdTurn": 4
              },
              {
                "instanceId": "queen",
                "shipDefId": "QUE",
                "createdTurn": 4
              },
              {
                "instanceId": "dre-1",
                "shipDefId": "DRE",
                "createdTurn": 4
              },
              {
                "instanceId": "dre-2",
                "shipDefId": "DRE",
                "createdTurn": 4
              },
              {
                "instanceId": "sci-2",
                "shipDefId": "SCI",
                "createdTurn": 4
              },
              {
                "instanceId": "sol-0",
                "shipDefId": "SOL",
                "createdTurn": 4,
                "chargesCurrent": 0
              }
            ],
            "p2": [
              {
                "instanceId": "p2-def",
                "shipDefId": "DEF",
                "createdTurn": 4
              },
              {
                "instanceId": "p2-fig",
                "shipDefId": "FIG",
                "createdTurn": 4
              },
              {
                "instanceId": "enemy-0",
                "shipDefId": "FIG",
                "createdTurn": 4
              },
              {
                "instanceId": "enemy-1",
                "shipDefId": "FIG",
                "createdTurn": 4
              },
              {
                "instanceId": "enemy-2",
                "shipDefId": "FIG",
                "createdTurn": 4
              },
              {
                "instanceId": "enemy-3",
                "shipDefId": "FIG",
                "createdTurn": 4
              },
              {
                "instanceId": "enemy-hve",
                "shipDefId": "HVE",
                "createdTurn": 4
              },
              {
                "instanceId": "enemy-dsw",
                "shipDefId": "DSW",
                "createdTurn": 4
              },
              {
                "instanceId": "enemy-sol",
                "shipDefId": "SOL",
                "createdTurn": 4,
                "chargesCurrent": 3
              },
              {
                "instanceId": "enemy-qua",
                "shipDefId": "QUA",
                "createdTurn": 4,
                "permanentConfiguration": {
                  "selectedNumber": 4
                }
              }
            ]
          },
          "buildDrawingPublicSavedResourcesByPlayerId": {
            "p1": {
              "savedLines": 60,
              "savedJoiningLines": 30
            },
            "p2": {
              "savedLines": 30,
              "savedJoiningLines": 15
            }
          },
          "ancientBattleRevealPreparedTurnNumber": 8
        }
      },
      "actions": [],
      "battleLogScratch": {
        "currentTurnCapture": null,
        "lastFinalizedTurnNumber": 7,
        "archiveCheckpoint": null
      }
    },
    "viewer": "p2",
    "nowMs": 1800000000000,
    "json": "{\"gameId\":\"perf-complex-reveal\",\"status\":\"active\",\"stateRevision\":12,\"players\":[{\"id\":\"p1\",\"name\":\"One\",\"role\":\"player\",\"faction\":\"xenite\",\"health\":20,\"lines\":60,\"joiningLines\":30,\"isReady\":false},{\"id\":\"p2\",\"name\":\"Two\",\"role\":\"player\",\"faction\":\"ancient\",\"health\":18,\"lines\":30,\"joiningLines\":15,\"isReady\":false},{\"id\":\"spec\",\"name\":\"Watcher\",\"role\":\"spectator\",\"faction\":null,\"isReady\":false}],\"gameData\":{\"turnNumber\":8,\"currentPhase\":\"battle\",\"currentSubPhase\":\"reveal\",\"phaseReadiness\":[],\"ships\":{\"p1\":[{\"instanceId\":\"p1-def\",\"shipDefId\":\"DEF\",\"createdTurn\":4},{\"instanceId\":\"p1-fig\",\"shipDefId\":\"FIG\",\"createdTurn\":4},{\"instanceId\":\"p1-com\",\"shipDefId\":\"COM\",\"createdTurn\":4},{\"instanceId\":\"p1-fri\",\"shipDefId\":\"FRI\",\"createdTurn\":4},{\"instanceId\":\"p1-sci\",\"shipDefId\":\"SCI\",\"createdTurn\":4},{\"instanceId\":\"p1-sol\",\"shipDefId\":\"SOL\",\"createdTurn\":4,\"chargesCurrent\":1},{\"instanceId\":\"xen-0\",\"shipDefId\":\"XEN\",\"createdTurn\":4},{\"instanceId\":\"xen-1\",\"shipDefId\":\"XEN\",\"createdTurn\":4},{\"instanceId\":\"xen-2\",\"shipDefId\":\"XEN\",\"createdTurn\":4},{\"instanceId\":\"xen-3\",\"shipDefId\":\"XEN\",\"createdTurn\":4},{\"instanceId\":\"xen-4\",\"shipDefId\":\"XEN\",\"createdTurn\":4},{\"instanceId\":\"evo-1\",\"shipDefId\":\"EVO\",\"createdTurn\":4},{\"instanceId\":\"evo-2\",\"shipDefId\":\"EVO\",\"createdTurn\":4},{\"instanceId\":\"queen\",\"shipDefId\":\"QUE\",\"createdTurn\":4},{\"instanceId\":\"dre-1\",\"shipDefId\":\"DRE\",\"createdTurn\":4},{\"instanceId\":\"dre-2\",\"shipDefId\":\"DRE\",\"createdTurn\":4},{\"instanceId\":\"sci-2\",\"shipDefId\":\"SCI\",\"createdTurn\":4},{\"instanceId\":\"sol-0\",\"shipDefId\":\"SOL\",\"createdTurn\":4,\"chargesCurrent\":0}],\"p2\":[{\"instanceId\":\"p2-def\",\"shipDefId\":\"DEF\",\"createdTurn\":4},{\"instanceId\":\"p2-fig\",\"shipDefId\":\"FIG\",\"createdTurn\":4},{\"instanceId\":\"enemy-0\",\"shipDefId\":\"FIG\",\"createdTurn\":4},{\"instanceId\":\"enemy-1\",\"shipDefId\":\"FIG\",\"createdTurn\":4},{\"instanceId\":\"enemy-2\",\"shipDefId\":\"FIG\",\"createdTurn\":4},{\"instanceId\":\"enemy-3\",\"shipDefId\":\"FIG\",\"createdTurn\":4},{\"instanceId\":\"enemy-hve\",\"shipDefId\":\"HVE\",\"createdTurn\":4},{\"instanceId\":\"enemy-dsw\",\"shipDefId\":\"DSW\",\"createdTurn\":4},{\"instanceId\":\"enemy-sol\",\"shipDefId\":\"SOL\",\"createdTurn\":4,\"chargesCurrent\":3},{\"instanceId\":\"enemy-qua\",\"shipDefId\":\"QUA\",\"createdTurn\":4,\"permanentConfiguration\":{\"selectedNumber\":4}}]},\"voidShipsByPlayerId\":{\"p1\":[],\"p2\":[]},\"powerMemory\":{\"onceOnlyFired\":{},\"frigateTriggerByInstanceId\":{\"p1-fri\":4},\"quantumMysticRevealByInstanceId\":{\"enemy-qua\":{\"battleTurnNumber\":8,\"controllerPlayerId\":\"p2\"}}},\"turnData\":{\"turnNumber\":8,\"currentMajorPhase\":\"battle\",\"currentSubPhase\":\"reveal\",\"commitments\":{},\"baseDiceRoll\":4,\"diceRoll\":4,\"effectiveDiceRoll\":4,\"effectiveDiceRollByPlayerId\":{\"p1\":4,\"p2\":4},\"diceOverrideSourceByPlayerId\":{\"p1\":\"main\",\"p2\":\"main\"},\"chronoswarmRolls\":[],\"buildDrawingPublicSavedResourcesByPlayerId\":{\"p1\":{\"savedLines\":60,\"savedJoiningLines\":30},\"p2\":{\"savedLines\":30,\"savedJoiningLines\":15}},\"chronoswarmCountByPlayerId\":{},\"pendingKnoRerollChoiceByPassByPlayerId\":{},\"pendingCubeDiceChoiceByPlayerId\":{}}},\"actions\":[],\"currentPhase\":\"battle\",\"currentSubPhase\":\"reveal\",\"clock\":null,\"meta\":{\"turnNumber\":8,\"phaseKey\":\"battle.reveal\",\"subPhaseKey\":\"reveal\"},\"publicState\":{\"players\":[{\"id\":\"p1\",\"name\":\"One\",\"role\":\"player\",\"faction\":\"xenite\",\"health\":20,\"lines\":60,\"joiningLines\":30,\"isReady\":false,\"maxHealth\":35},{\"id\":\"p2\",\"name\":\"Two\",\"role\":\"player\",\"faction\":\"ancient\",\"health\":18,\"lines\":30,\"joiningLines\":15,\"isReady\":false,\"maxHealth\":35},{\"id\":\"spec\",\"name\":\"Watcher\",\"role\":\"spectator\",\"faction\":null,\"isReady\":false,\"maxHealth\":35}],\"phaseReadiness\":[],\"clock\":null,\"ships\":{\"p1\":[{\"instanceId\":\"p1-def\",\"shipDefId\":\"DEF\",\"createdTurn\":4},{\"instanceId\":\"p1-fig\",\"shipDefId\":\"FIG\",\"createdTurn\":4},{\"instanceId\":\"p1-com\",\"shipDefId\":\"COM\",\"createdTurn\":4},{\"instanceId\":\"p1-fri\",\"shipDefId\":\"FRI\",\"createdTurn\":4},{\"instanceId\":\"p1-sci\",\"shipDefId\":\"SCI\",\"createdTurn\":4},{\"instanceId\":\"p1-sol\",\"shipDefId\":\"SOL\",\"createdTurn\":4,\"chargesCurrent\":1},{\"instanceId\":\"xen-0\",\"shipDefId\":\"XEN\",\"createdTurn\":4},{\"instanceId\":\"xen-1\",\"shipDefId\":\"XEN\",\"createdTurn\":4},{\"instanceId\":\"xen-2\",\"shipDefId\":\"XEN\",\"createdTurn\":4},{\"instanceId\":\"xen-3\",\"shipDefId\":\"XEN\",\"createdTurn\":4},{\"instanceId\":\"xen-4\",\"shipDefId\":\"XEN\",\"createdTurn\":4},{\"instanceId\":\"evo-1\",\"shipDefId\":\"EVO\",\"createdTurn\":4},{\"instanceId\":\"evo-2\",\"shipDefId\":\"EVO\",\"createdTurn\":4},{\"instanceId\":\"queen\",\"shipDefId\":\"QUE\",\"createdTurn\":4},{\"instanceId\":\"dre-1\",\"shipDefId\":\"DRE\",\"createdTurn\":4},{\"instanceId\":\"dre-2\",\"shipDefId\":\"DRE\",\"createdTurn\":4},{\"instanceId\":\"sci-2\",\"shipDefId\":\"SCI\",\"createdTurn\":4},{\"instanceId\":\"sol-0\",\"shipDefId\":\"SOL\",\"createdTurn\":4,\"chargesCurrent\":0}],\"p2\":[{\"instanceId\":\"p2-def\",\"shipDefId\":\"DEF\",\"createdTurn\":4},{\"instanceId\":\"p2-fig\",\"shipDefId\":\"FIG\",\"createdTurn\":4},{\"instanceId\":\"enemy-0\",\"shipDefId\":\"FIG\",\"createdTurn\":4},{\"instanceId\":\"enemy-1\",\"shipDefId\":\"FIG\",\"createdTurn\":4},{\"instanceId\":\"enemy-2\",\"shipDefId\":\"FIG\",\"createdTurn\":4},{\"instanceId\":\"enemy-3\",\"shipDefId\":\"FIG\",\"createdTurn\":4},{\"instanceId\":\"enemy-hve\",\"shipDefId\":\"HVE\",\"createdTurn\":4},{\"instanceId\":\"enemy-dsw\",\"shipDefId\":\"DSW\",\"createdTurn\":4},{\"instanceId\":\"enemy-sol\",\"shipDefId\":\"SOL\",\"createdTurn\":4,\"chargesCurrent\":3},{\"instanceId\":\"enemy-qua\",\"shipDefId\":\"QUA\",\"createdTurn\":4,\"permanentConfiguration\":{\"selectedNumber\":4}}]},\"voidShipsByPlayerId\":{\"p1\":[],\"p2\":[]},\"visibleDice\":{\"diceRoll\":4,\"baseDiceRoll\":4,\"effectiveDiceRoll\":4,\"effectiveDiceRollByPlayerId\":{\"p1\":4,\"p2\":4},\"chronoswarmRolls\":[],\"cubeDiceValueByPlayerId\":{}},\"lastTurnStats\":{\"netByPlayerId\":{},\"damageByPlayerId\":{},\"healByPlayerId\":{}},\"controllersByPlayerId\":{},\"winStreakBonus\":{\"appliedCount\":0,\"recipientPlayerId\":null},\"savedLinesByPlayerId\":{\"p1\":60,\"p2\":30},\"joiningLinesByPlayerId\":{\"p1\":30,\"p2\":15},\"bonusLinesByPlayerId\":{\"p1\":4,\"p2\":0},\"bonusLinesOnEvenByPlayerId\":{\"p1\":0,\"p2\":0},\"joiningBonusLinesByPlayerId\":{\"p1\":0,\"p2\":0},\"bonusBreakdownByPlayerId\":{\"p1\":[{\"rowKind\":\"adjustment\",\"label\":\"Science Vessel\",\"amount\":4,\"amountText\":\"4\"}],\"p2\":[]},\"presentationEvents\":{\"shipActivationCueBatches\":[]},\"ancient\":{\"schemaVersion\":1,\"energyByPlayerId\":{\"p1\":{\"battleTurnNumber\":null,\"pool\":{\"green\":0,\"red\":0,\"blue\":0},\"sources\":[]},\"p2\":{\"battleTurnNumber\":8,\"pool\":{\"green\":3,\"red\":3,\"blue\":1},\"sources\":[]}},\"solarLedgerByPlayerId\":{\"p1\":{\"battleTurnNumber\":null,\"entries\":[]},\"p2\":{\"battleTurnNumber\":null,\"entries\":[]}},\"materializedSimulacrumFleetInstanceIdsByPlayerId\":{\"p1\":[],\"p2\":[]},\"materializedSimulacrumLedgerEntryIdsByPlayerId\":{\"p1\":[],\"p2\":[]}},\"thisTurn\":{\"identity\":{\"gameId\":\"perf-complex-reveal\",\"turnNumber\":8,\"phaseKey\":\"battle.reveal\",\"sourceContextKey\":\"b9e04a256ef1708d\"},\"battleLog\":{\"turnNumber\":8,\"diceValue\":null,\"buildLinesByPlayerId\":{\"p1\":[],\"p2\":[]},\"battleLinesByPlayerId\":{\"p1\":[],\"p2\":[]},\"concealedBuildPlayerIds\":[]},\"estimatesByPlayerId\":{\"p1\":{\"status\":\"estimated\",\"identity\":{\"sourceContextKey\":\"80d1a532fd5186b1\",\"draftKey\":\"5b9bc4ba528108e4\"},\"damage\":{\"total\":27,\"rows\":[{\"rowKind\":\"ship\",\"label\":\"Dreadnoughts\",\"count\":2,\"amount\":20,\"amountText\":\"20\"},{\"rowKind\":\"ship\",\"label\":\"Frigate\",\"count\":1,\"amount\":6,\"amountText\":\"6\"},{\"rowKind\":\"ship\",\"label\":\"Fighter\",\"count\":1,\"amount\":1,\"amountText\":\"1\"}]},\"healing\":{\"total\":18,\"rows\":[{\"rowKind\":\"adjustment\",\"label\":\"Science Vessel\",\"amount\":9,\"amountText\":\"9\"},{\"rowKind\":\"ship\",\"label\":\"Dreadnoughts\",\"count\":2,\"amount\":4,\"amountText\":\"4\"},{\"rowKind\":\"ship\",\"label\":\"Frigate\",\"count\":1,\"amount\":2,\"amountText\":\"2\"},{\"rowKind\":\"ship\",\"label\":\"Solar Grid\",\"count\":1,\"amount\":2,\"amountText\":\"2\"},{\"rowKind\":\"ship\",\"label\":\"Defender\",\"count\":1,\"amount\":1,\"amountText\":\"1\"}]},\"chargeDeclarationUncertain\":true},\"p2\":{\"status\":\"estimated\",\"identity\":{\"sourceContextKey\":\"bc67d9ca675ab9a1\",\"draftKey\":\"5b9bc4ba528108e4\"},\"damage\":{\"total\":15,\"rows\":[{\"rowKind\":\"ship\",\"label\":\"Hive\",\"count\":1,\"amount\":10,\"amountText\":\"10\"},{\"rowKind\":\"ship\",\"label\":\"Fighters\",\"count\":5,\"amount\":5,\"amountText\":\"5\"}]},\"healing\":{\"total\":22,\"rows\":[{\"rowKind\":\"ship\",\"label\":\"Hive\",\"count\":1,\"amount\":10,\"amountText\":\"10\"},{\"rowKind\":\"ship\",\"label\":\"Defense Swarm\",\"count\":1,\"amount\":6,\"amountText\":\"6\"},{\"rowKind\":\"ship\",\"label\":\"Quantum Mystic\",\"count\":1,\"amount\":5,\"amountText\":\"5\"},{\"rowKind\":\"ship\",\"label\":\"Defender\",\"count\":1,\"amount\":1,\"amountText\":\"1\"}]},\"chargeDeclarationUncertain\":true,\"withAutocast\":{\"damage\":{\"total\":22,\"rows\":[{\"rowKind\":\"ship\",\"label\":\"Hive\",\"count\":1,\"amount\":10,\"amountText\":\"10\"},{\"rowKind\":\"solar_power\",\"solarPowerId\":\"SSUP\",\"label\":\"Supernova\",\"count\":1,\"amount\":7,\"amountText\":\"7\"},{\"rowKind\":\"ship\",\"label\":\"Fighters\",\"count\":5,\"amount\":5,\"amountText\":\"5\"}]},\"healing\":{\"total\":30,\"rows\":[{\"rowKind\":\"ship\",\"label\":\"Hive\",\"count\":1,\"amount\":10,\"amountText\":\"10\"},{\"rowKind\":\"solar_power\",\"solarPowerId\":\"SSTA\",\"label\":\"Star Birth\",\"count\":1,\"amount\":8,\"amountText\":\"8\"},{\"rowKind\":\"ship\",\"label\":\"Defense Swarm\",\"count\":1,\"amount\":6,\"amountText\":\"6\"},{\"rowKind\":\"ship\",\"label\":\"Quantum Mystic\",\"count\":1,\"amount\":5,\"amountText\":\"5\"},{\"rowKind\":\"ship\",\"label\":\"Defender\",\"count\":1,\"amount\":1,\"amountText\":\"1\"}]}},\"otherSolarPowersPossible\":false}}}},\"requester\":{\"playerId\":\"p2\",\"availableActions\":[],\"winStreakReset\":{\"canRestart\":false,\"lifecycle\":null},\"buildEconomy\":{\"ordinaryLinesAvailable\":30,\"joiningLinesAvailable\":15,\"baseRollLines\":4,\"ordinaryBonusLines\":0,\"ordinaryBonusLinesOnEven\":0,\"joiningBonusLines\":0,\"chronoswarmBonusLines\":0,\"linesDistributed\":false},\"buildEconomyByPlayerId\":{\"p1\":{\"ordinaryLinesAvailable\":60,\"joiningLinesAvailable\":30,\"baseRollLines\":4,\"ordinaryBonusLines\":4,\"ordinaryBonusLinesOnEven\":0,\"joiningBonusLines\":0,\"chronoswarmBonusLines\":0,\"linesDistributed\":false},\"p2\":{\"ordinaryLinesAvailable\":30,\"joiningLinesAvailable\":15,\"baseRollLines\":4,\"ordinaryBonusLines\":0,\"ordinaryBonusLinesOnEven\":0,\"joiningBonusLines\":0,\"chronoswarmBonusLines\":0,\"linesDistributed\":false}},\"lastTurnDamageDealtBreakdownByPlayerId\":{},\"lastTurnHealingReceivedBreakdownByPlayerId\":{},\"presentationEvents\":{\"shipActivationCueBatches\":[]},\"thisTurn\":{\"currentProjection\":{\"status\":\"estimated\",\"identity\":{\"gameId\":\"perf-complex-reveal\",\"turnNumber\":8,\"phaseKey\":\"battle.reveal\",\"sourceContextKey\":\"76cd5c46f1d8372c\",\"draftKey\":\"5b9bc4ba528108e4\"},\"damage\":{\"total\":15,\"rows\":[{\"rowKind\":\"ship\",\"label\":\"Hive\",\"count\":1,\"amount\":10,\"amountText\":\"10\"},{\"rowKind\":\"ship\",\"label\":\"Fighters\",\"count\":5,\"amount\":5,\"amountText\":\"5\"}]},\"healing\":{\"total\":22,\"rows\":[{\"rowKind\":\"ship\",\"label\":\"Hive\",\"count\":1,\"amount\":10,\"amountText\":\"10\"},{\"rowKind\":\"ship\",\"label\":\"Defense Swarm\",\"count\":1,\"amount\":6,\"amountText\":\"6\"},{\"rowKind\":\"ship\",\"label\":\"Quantum Mystic\",\"count\":1,\"amount\":5,\"amountText\":\"5\"},{\"rowKind\":\"ship\",\"label\":\"Defender\",\"count\":1,\"amount\":1,\"amountText\":\"1\"}]},\"withAutocast\":{\"damage\":{\"total\":22,\"rows\":[{\"rowKind\":\"ship\",\"label\":\"Hive\",\"count\":1,\"amount\":10,\"amountText\":\"10\"},{\"rowKind\":\"solar_power\",\"solarPowerId\":\"SSUP\",\"label\":\"Supernova\",\"count\":1,\"amount\":7,\"amountText\":\"7\"},{\"rowKind\":\"ship\",\"label\":\"Fighters\",\"count\":5,\"amount\":5,\"amountText\":\"5\"}]},\"healing\":{\"total\":30,\"rows\":[{\"rowKind\":\"ship\",\"label\":\"Hive\",\"count\":1,\"amount\":10,\"amountText\":\"10\"},{\"rowKind\":\"solar_power\",\"solarPowerId\":\"SSTA\",\"label\":\"Star Birth\",\"count\":1,\"amount\":8,\"amountText\":\"8\"},{\"rowKind\":\"ship\",\"label\":\"Defense Swarm\",\"count\":1,\"amount\":6,\"amountText\":\"6\"},{\"rowKind\":\"ship\",\"label\":\"Quantum Mystic\",\"count\":1,\"amount\":5,\"amountText\":\"5\"},{\"rowKind\":\"ship\",\"label\":\"Defender\",\"count\":1,\"amount\":1,\"amountText\":\"1\"}]}}}}},\"result\":{\"winnerPlayerId\":null,\"resultReason\":null}}"
  },
  {
    "name": "27-ship-reveal-spec",
    "state": {
      "gameId": "perf-complex-reveal",
      "status": "active",
      "stateRevision": 12,
      "players": [
        {
          "id": "p1",
          "name": "One",
          "role": "player",
          "faction": "xenite",
          "health": 20,
          "lines": 60,
          "joiningLines": 30
        },
        {
          "id": "p2",
          "name": "Two",
          "role": "player",
          "faction": "ancient",
          "health": 18,
          "lines": 30,
          "joiningLines": 15
        },
        {
          "id": "spec",
          "name": "Watcher",
          "role": "spectator",
          "faction": null
        }
      ],
      "gameData": {
        "turnNumber": 8,
        "currentPhase": "battle",
        "currentSubPhase": "reveal",
        "phaseReadiness": [],
        "ships": {
          "p1": [
            {
              "instanceId": "p1-def",
              "shipDefId": "DEF",
              "createdTurn": 4
            },
            {
              "instanceId": "p1-fig",
              "shipDefId": "FIG",
              "createdTurn": 4
            },
            {
              "instanceId": "p1-com",
              "shipDefId": "COM",
              "createdTurn": 4
            },
            {
              "instanceId": "p1-fri",
              "shipDefId": "FRI",
              "createdTurn": 4
            },
            {
              "instanceId": "p1-sci",
              "shipDefId": "SCI",
              "createdTurn": 4
            },
            {
              "instanceId": "p1-sol",
              "shipDefId": "SOL",
              "createdTurn": 4,
              "chargesCurrent": 1
            },
            {
              "instanceId": "xen-0",
              "shipDefId": "XEN",
              "createdTurn": 4
            },
            {
              "instanceId": "xen-1",
              "shipDefId": "XEN",
              "createdTurn": 4
            },
            {
              "instanceId": "xen-2",
              "shipDefId": "XEN",
              "createdTurn": 4
            },
            {
              "instanceId": "xen-3",
              "shipDefId": "XEN",
              "createdTurn": 4
            },
            {
              "instanceId": "xen-4",
              "shipDefId": "XEN",
              "createdTurn": 4
            },
            {
              "instanceId": "evo-1",
              "shipDefId": "EVO",
              "createdTurn": 4
            },
            {
              "instanceId": "evo-2",
              "shipDefId": "EVO",
              "createdTurn": 4
            },
            {
              "instanceId": "queen",
              "shipDefId": "QUE",
              "createdTurn": 4
            },
            {
              "instanceId": "dre-1",
              "shipDefId": "DRE",
              "createdTurn": 4
            },
            {
              "instanceId": "dre-2",
              "shipDefId": "DRE",
              "createdTurn": 4
            },
            {
              "instanceId": "sci-2",
              "shipDefId": "SCI",
              "createdTurn": 4
            },
            {
              "instanceId": "sol-0",
              "shipDefId": "SOL",
              "createdTurn": 4,
              "chargesCurrent": 0
            }
          ],
          "p2": [
            {
              "instanceId": "p2-def",
              "shipDefId": "DEF",
              "createdTurn": 4
            },
            {
              "instanceId": "p2-fig",
              "shipDefId": "FIG",
              "createdTurn": 4
            },
            {
              "instanceId": "enemy-0",
              "shipDefId": "FIG",
              "createdTurn": 4
            },
            {
              "instanceId": "enemy-1",
              "shipDefId": "FIG",
              "createdTurn": 4
            },
            {
              "instanceId": "enemy-2",
              "shipDefId": "FIG",
              "createdTurn": 4
            },
            {
              "instanceId": "enemy-3",
              "shipDefId": "FIG",
              "createdTurn": 4
            },
            {
              "instanceId": "enemy-hve",
              "shipDefId": "HVE",
              "createdTurn": 4
            },
            {
              "instanceId": "enemy-dsw",
              "shipDefId": "DSW",
              "createdTurn": 4
            },
            {
              "instanceId": "enemy-sol",
              "shipDefId": "SOL",
              "createdTurn": 4,
              "chargesCurrent": 3
            },
            {
              "instanceId": "enemy-qua",
              "shipDefId": "QUA",
              "createdTurn": 4,
              "permanentConfiguration": {
                "selectedNumber": 4
              }
            }
          ]
        },
        "voidShipsByPlayerId": {
          "p1": [],
          "p2": []
        },
        "powerMemory": {
          "onceOnlyFired": {},
          "frigateTriggerByInstanceId": {
            "p1-fri": 4
          },
          "quantumMysticRevealByInstanceId": {
            "enemy-qua": {
              "battleTurnNumber": 8,
              "controllerPlayerId": "p2"
            }
          }
        },
        "ancient": {
          "schemaVersion": 1,
          "energyByPlayerId": {
            "p2": {
              "battleTurnNumber": 8,
              "pool": {
                "green": 3,
                "red": 3,
                "blue": 1
              },
              "sources": []
            }
          },
          "acceptedDeclarationByPlayerId": {},
          "solarLedgerByPlayerId": {},
          "pendingSimulacrumCopies": [],
          "pendingBlackHoleDestructions": []
        },
        "turnData": {
          "turnNumber": 8,
          "currentMajorPhase": "battle",
          "currentSubPhase": "reveal",
          "commitments": {},
          "baseDiceRoll": 4,
          "diceRoll": 4,
          "effectiveDiceRoll": 4,
          "effectiveDiceRollByPlayerId": {
            "p1": 4,
            "p2": 4
          },
          "diceOverrideSourceByPlayerId": {
            "p1": "main",
            "p2": "main"
          },
          "chronoswarmRolls": [],
          "drawingPreludeByPlayerId": {
            "p1": {
              "turnNumber": 8,
              "requiredPassCount": 1,
              "activePassIndex": 1,
              "status": "complete",
              "eligibleSourcePowers": [],
              "resolvedSourcePowerKeysByPass": {}
            },
            "p2": {
              "turnNumber": 8,
              "requiredPassCount": 1,
              "activePassIndex": 1,
              "status": "complete",
              "eligibleSourcePowers": [],
              "resolvedSourcePowerKeysByPass": {}
            }
          },
          "buildDrawingPublicFleetByPlayerId": {
            "p1": [
              {
                "instanceId": "p1-def",
                "shipDefId": "DEF",
                "createdTurn": 4
              },
              {
                "instanceId": "p1-fig",
                "shipDefId": "FIG",
                "createdTurn": 4
              },
              {
                "instanceId": "p1-com",
                "shipDefId": "COM",
                "createdTurn": 4
              },
              {
                "instanceId": "p1-fri",
                "shipDefId": "FRI",
                "createdTurn": 4
              },
              {
                "instanceId": "p1-sci",
                "shipDefId": "SCI",
                "createdTurn": 4
              },
              {
                "instanceId": "p1-sol",
                "shipDefId": "SOL",
                "createdTurn": 4,
                "chargesCurrent": 1
              },
              {
                "instanceId": "xen-0",
                "shipDefId": "XEN",
                "createdTurn": 4
              },
              {
                "instanceId": "xen-1",
                "shipDefId": "XEN",
                "createdTurn": 4
              },
              {
                "instanceId": "xen-2",
                "shipDefId": "XEN",
                "createdTurn": 4
              },
              {
                "instanceId": "xen-3",
                "shipDefId": "XEN",
                "createdTurn": 4
              },
              {
                "instanceId": "xen-4",
                "shipDefId": "XEN",
                "createdTurn": 4
              },
              {
                "instanceId": "evo-1",
                "shipDefId": "EVO",
                "createdTurn": 4
              },
              {
                "instanceId": "evo-2",
                "shipDefId": "EVO",
                "createdTurn": 4
              },
              {
                "instanceId": "queen",
                "shipDefId": "QUE",
                "createdTurn": 4
              },
              {
                "instanceId": "dre-1",
                "shipDefId": "DRE",
                "createdTurn": 4
              },
              {
                "instanceId": "dre-2",
                "shipDefId": "DRE",
                "createdTurn": 4
              },
              {
                "instanceId": "sci-2",
                "shipDefId": "SCI",
                "createdTurn": 4
              },
              {
                "instanceId": "sol-0",
                "shipDefId": "SOL",
                "createdTurn": 4,
                "chargesCurrent": 0
              }
            ],
            "p2": [
              {
                "instanceId": "p2-def",
                "shipDefId": "DEF",
                "createdTurn": 4
              },
              {
                "instanceId": "p2-fig",
                "shipDefId": "FIG",
                "createdTurn": 4
              },
              {
                "instanceId": "enemy-0",
                "shipDefId": "FIG",
                "createdTurn": 4
              },
              {
                "instanceId": "enemy-1",
                "shipDefId": "FIG",
                "createdTurn": 4
              },
              {
                "instanceId": "enemy-2",
                "shipDefId": "FIG",
                "createdTurn": 4
              },
              {
                "instanceId": "enemy-3",
                "shipDefId": "FIG",
                "createdTurn": 4
              },
              {
                "instanceId": "enemy-hve",
                "shipDefId": "HVE",
                "createdTurn": 4
              },
              {
                "instanceId": "enemy-dsw",
                "shipDefId": "DSW",
                "createdTurn": 4
              },
              {
                "instanceId": "enemy-sol",
                "shipDefId": "SOL",
                "createdTurn": 4,
                "chargesCurrent": 3
              },
              {
                "instanceId": "enemy-qua",
                "shipDefId": "QUA",
                "createdTurn": 4,
                "permanentConfiguration": {
                  "selectedNumber": 4
                }
              }
            ]
          },
          "buildDrawingPublicSavedResourcesByPlayerId": {
            "p1": {
              "savedLines": 60,
              "savedJoiningLines": 30
            },
            "p2": {
              "savedLines": 30,
              "savedJoiningLines": 15
            }
          },
          "ancientBattleRevealPreparedTurnNumber": 8
        }
      },
      "actions": [],
      "battleLogScratch": {
        "currentTurnCapture": null,
        "lastFinalizedTurnNumber": 7,
        "archiveCheckpoint": null
      }
    },
    "viewer": "spec",
    "nowMs": 1800000000000,
    "json": "{\"gameId\":\"perf-complex-reveal\",\"status\":\"active\",\"stateRevision\":12,\"players\":[{\"id\":\"p1\",\"name\":\"One\",\"role\":\"player\",\"faction\":\"xenite\",\"health\":20,\"lines\":60,\"joiningLines\":30,\"isReady\":false},{\"id\":\"p2\",\"name\":\"Two\",\"role\":\"player\",\"faction\":\"ancient\",\"health\":18,\"lines\":30,\"joiningLines\":15,\"isReady\":false},{\"id\":\"spec\",\"name\":\"Watcher\",\"role\":\"spectator\",\"faction\":null,\"isReady\":false}],\"gameData\":{\"turnNumber\":8,\"currentPhase\":\"battle\",\"currentSubPhase\":\"reveal\",\"phaseReadiness\":[],\"ships\":{\"p1\":[{\"instanceId\":\"p1-def\",\"shipDefId\":\"DEF\",\"createdTurn\":4},{\"instanceId\":\"p1-fig\",\"shipDefId\":\"FIG\",\"createdTurn\":4},{\"instanceId\":\"p1-com\",\"shipDefId\":\"COM\",\"createdTurn\":4},{\"instanceId\":\"p1-fri\",\"shipDefId\":\"FRI\",\"createdTurn\":4},{\"instanceId\":\"p1-sci\",\"shipDefId\":\"SCI\",\"createdTurn\":4},{\"instanceId\":\"p1-sol\",\"shipDefId\":\"SOL\",\"createdTurn\":4,\"chargesCurrent\":1},{\"instanceId\":\"xen-0\",\"shipDefId\":\"XEN\",\"createdTurn\":4},{\"instanceId\":\"xen-1\",\"shipDefId\":\"XEN\",\"createdTurn\":4},{\"instanceId\":\"xen-2\",\"shipDefId\":\"XEN\",\"createdTurn\":4},{\"instanceId\":\"xen-3\",\"shipDefId\":\"XEN\",\"createdTurn\":4},{\"instanceId\":\"xen-4\",\"shipDefId\":\"XEN\",\"createdTurn\":4},{\"instanceId\":\"evo-1\",\"shipDefId\":\"EVO\",\"createdTurn\":4},{\"instanceId\":\"evo-2\",\"shipDefId\":\"EVO\",\"createdTurn\":4},{\"instanceId\":\"queen\",\"shipDefId\":\"QUE\",\"createdTurn\":4},{\"instanceId\":\"dre-1\",\"shipDefId\":\"DRE\",\"createdTurn\":4},{\"instanceId\":\"dre-2\",\"shipDefId\":\"DRE\",\"createdTurn\":4},{\"instanceId\":\"sci-2\",\"shipDefId\":\"SCI\",\"createdTurn\":4},{\"instanceId\":\"sol-0\",\"shipDefId\":\"SOL\",\"createdTurn\":4,\"chargesCurrent\":0}],\"p2\":[{\"instanceId\":\"p2-def\",\"shipDefId\":\"DEF\",\"createdTurn\":4},{\"instanceId\":\"p2-fig\",\"shipDefId\":\"FIG\",\"createdTurn\":4},{\"instanceId\":\"enemy-0\",\"shipDefId\":\"FIG\",\"createdTurn\":4},{\"instanceId\":\"enemy-1\",\"shipDefId\":\"FIG\",\"createdTurn\":4},{\"instanceId\":\"enemy-2\",\"shipDefId\":\"FIG\",\"createdTurn\":4},{\"instanceId\":\"enemy-3\",\"shipDefId\":\"FIG\",\"createdTurn\":4},{\"instanceId\":\"enemy-hve\",\"shipDefId\":\"HVE\",\"createdTurn\":4},{\"instanceId\":\"enemy-dsw\",\"shipDefId\":\"DSW\",\"createdTurn\":4},{\"instanceId\":\"enemy-sol\",\"shipDefId\":\"SOL\",\"createdTurn\":4,\"chargesCurrent\":3},{\"instanceId\":\"enemy-qua\",\"shipDefId\":\"QUA\",\"createdTurn\":4,\"permanentConfiguration\":{\"selectedNumber\":4}}]},\"voidShipsByPlayerId\":{\"p1\":[],\"p2\":[]},\"powerMemory\":{\"onceOnlyFired\":{},\"frigateTriggerByInstanceId\":{\"p1-fri\":4},\"quantumMysticRevealByInstanceId\":{\"enemy-qua\":{\"battleTurnNumber\":8,\"controllerPlayerId\":\"p2\"}}},\"turnData\":{\"turnNumber\":8,\"currentMajorPhase\":\"battle\",\"currentSubPhase\":\"reveal\",\"commitments\":{},\"baseDiceRoll\":4,\"diceRoll\":4,\"effectiveDiceRoll\":4,\"effectiveDiceRollByPlayerId\":{\"p1\":4,\"p2\":4},\"diceOverrideSourceByPlayerId\":{\"p1\":\"main\",\"p2\":\"main\"},\"chronoswarmRolls\":[],\"buildDrawingPublicSavedResourcesByPlayerId\":{\"p1\":{\"savedLines\":60,\"savedJoiningLines\":30},\"p2\":{\"savedLines\":30,\"savedJoiningLines\":15}},\"chronoswarmCountByPlayerId\":{},\"pendingKnoRerollChoiceByPassByPlayerId\":{},\"pendingCubeDiceChoiceByPlayerId\":{}}},\"actions\":[],\"currentPhase\":\"battle\",\"currentSubPhase\":\"reveal\",\"clock\":null,\"meta\":{\"turnNumber\":8,\"phaseKey\":\"battle.reveal\",\"subPhaseKey\":\"reveal\"},\"publicState\":{\"players\":[{\"id\":\"p1\",\"name\":\"One\",\"role\":\"player\",\"faction\":\"xenite\",\"health\":20,\"lines\":60,\"joiningLines\":30,\"isReady\":false,\"maxHealth\":35},{\"id\":\"p2\",\"name\":\"Two\",\"role\":\"player\",\"faction\":\"ancient\",\"health\":18,\"lines\":30,\"joiningLines\":15,\"isReady\":false,\"maxHealth\":35},{\"id\":\"spec\",\"name\":\"Watcher\",\"role\":\"spectator\",\"faction\":null,\"isReady\":false,\"maxHealth\":35}],\"phaseReadiness\":[],\"clock\":null,\"ships\":{\"p1\":[{\"instanceId\":\"p1-def\",\"shipDefId\":\"DEF\",\"createdTurn\":4},{\"instanceId\":\"p1-fig\",\"shipDefId\":\"FIG\",\"createdTurn\":4},{\"instanceId\":\"p1-com\",\"shipDefId\":\"COM\",\"createdTurn\":4},{\"instanceId\":\"p1-fri\",\"shipDefId\":\"FRI\",\"createdTurn\":4},{\"instanceId\":\"p1-sci\",\"shipDefId\":\"SCI\",\"createdTurn\":4},{\"instanceId\":\"p1-sol\",\"shipDefId\":\"SOL\",\"createdTurn\":4,\"chargesCurrent\":1},{\"instanceId\":\"xen-0\",\"shipDefId\":\"XEN\",\"createdTurn\":4},{\"instanceId\":\"xen-1\",\"shipDefId\":\"XEN\",\"createdTurn\":4},{\"instanceId\":\"xen-2\",\"shipDefId\":\"XEN\",\"createdTurn\":4},{\"instanceId\":\"xen-3\",\"shipDefId\":\"XEN\",\"createdTurn\":4},{\"instanceId\":\"xen-4\",\"shipDefId\":\"XEN\",\"createdTurn\":4},{\"instanceId\":\"evo-1\",\"shipDefId\":\"EVO\",\"createdTurn\":4},{\"instanceId\":\"evo-2\",\"shipDefId\":\"EVO\",\"createdTurn\":4},{\"instanceId\":\"queen\",\"shipDefId\":\"QUE\",\"createdTurn\":4},{\"instanceId\":\"dre-1\",\"shipDefId\":\"DRE\",\"createdTurn\":4},{\"instanceId\":\"dre-2\",\"shipDefId\":\"DRE\",\"createdTurn\":4},{\"instanceId\":\"sci-2\",\"shipDefId\":\"SCI\",\"createdTurn\":4},{\"instanceId\":\"sol-0\",\"shipDefId\":\"SOL\",\"createdTurn\":4,\"chargesCurrent\":0}],\"p2\":[{\"instanceId\":\"p2-def\",\"shipDefId\":\"DEF\",\"createdTurn\":4},{\"instanceId\":\"p2-fig\",\"shipDefId\":\"FIG\",\"createdTurn\":4},{\"instanceId\":\"enemy-0\",\"shipDefId\":\"FIG\",\"createdTurn\":4},{\"instanceId\":\"enemy-1\",\"shipDefId\":\"FIG\",\"createdTurn\":4},{\"instanceId\":\"enemy-2\",\"shipDefId\":\"FIG\",\"createdTurn\":4},{\"instanceId\":\"enemy-3\",\"shipDefId\":\"FIG\",\"createdTurn\":4},{\"instanceId\":\"enemy-hve\",\"shipDefId\":\"HVE\",\"createdTurn\":4},{\"instanceId\":\"enemy-dsw\",\"shipDefId\":\"DSW\",\"createdTurn\":4},{\"instanceId\":\"enemy-sol\",\"shipDefId\":\"SOL\",\"createdTurn\":4,\"chargesCurrent\":3},{\"instanceId\":\"enemy-qua\",\"shipDefId\":\"QUA\",\"createdTurn\":4,\"permanentConfiguration\":{\"selectedNumber\":4}}]},\"voidShipsByPlayerId\":{\"p1\":[],\"p2\":[]},\"visibleDice\":{\"diceRoll\":4,\"baseDiceRoll\":4,\"effectiveDiceRoll\":4,\"effectiveDiceRollByPlayerId\":{\"p1\":4,\"p2\":4},\"chronoswarmRolls\":[],\"cubeDiceValueByPlayerId\":{}},\"lastTurnStats\":{\"netByPlayerId\":{},\"damageByPlayerId\":{},\"healByPlayerId\":{}},\"controllersByPlayerId\":{},\"winStreakBonus\":{\"appliedCount\":0,\"recipientPlayerId\":null},\"savedLinesByPlayerId\":{\"p1\":60,\"p2\":30},\"joiningLinesByPlayerId\":{\"p1\":30,\"p2\":15},\"bonusLinesByPlayerId\":{\"p1\":4,\"p2\":0},\"bonusLinesOnEvenByPlayerId\":{\"p1\":0,\"p2\":0},\"joiningBonusLinesByPlayerId\":{\"p1\":0,\"p2\":0},\"bonusBreakdownByPlayerId\":{\"p1\":[{\"rowKind\":\"adjustment\",\"label\":\"Science Vessel\",\"amount\":4,\"amountText\":\"4\"}],\"p2\":[]},\"presentationEvents\":{\"shipActivationCueBatches\":[]},\"ancient\":{\"schemaVersion\":1,\"energyByPlayerId\":{\"p1\":{\"battleTurnNumber\":null,\"pool\":{\"green\":0,\"red\":0,\"blue\":0},\"sources\":[]},\"p2\":{\"battleTurnNumber\":8,\"pool\":{\"green\":3,\"red\":3,\"blue\":1},\"sources\":[]}},\"solarLedgerByPlayerId\":{\"p1\":{\"battleTurnNumber\":null,\"entries\":[]},\"p2\":{\"battleTurnNumber\":null,\"entries\":[]}},\"materializedSimulacrumFleetInstanceIdsByPlayerId\":{\"p1\":[],\"p2\":[]},\"materializedSimulacrumLedgerEntryIdsByPlayerId\":{\"p1\":[],\"p2\":[]}},\"thisTurn\":{\"identity\":{\"gameId\":\"perf-complex-reveal\",\"turnNumber\":8,\"phaseKey\":\"battle.reveal\",\"sourceContextKey\":\"b9e04a256ef1708d\"},\"battleLog\":{\"turnNumber\":8,\"diceValue\":null,\"buildLinesByPlayerId\":{\"p1\":[],\"p2\":[]},\"battleLinesByPlayerId\":{\"p1\":[],\"p2\":[]},\"concealedBuildPlayerIds\":[]},\"estimatesByPlayerId\":{\"p1\":{\"status\":\"estimated\",\"identity\":{\"sourceContextKey\":\"80d1a532fd5186b1\",\"draftKey\":\"5b9bc4ba528108e4\"},\"damage\":{\"total\":27,\"rows\":[{\"rowKind\":\"ship\",\"label\":\"Dreadnoughts\",\"count\":2,\"amount\":20,\"amountText\":\"20\"},{\"rowKind\":\"ship\",\"label\":\"Frigate\",\"count\":1,\"amount\":6,\"amountText\":\"6\"},{\"rowKind\":\"ship\",\"label\":\"Fighter\",\"count\":1,\"amount\":1,\"amountText\":\"1\"}]},\"healing\":{\"total\":18,\"rows\":[{\"rowKind\":\"adjustment\",\"label\":\"Science Vessel\",\"amount\":9,\"amountText\":\"9\"},{\"rowKind\":\"ship\",\"label\":\"Dreadnoughts\",\"count\":2,\"amount\":4,\"amountText\":\"4\"},{\"rowKind\":\"ship\",\"label\":\"Frigate\",\"count\":1,\"amount\":2,\"amountText\":\"2\"},{\"rowKind\":\"ship\",\"label\":\"Solar Grid\",\"count\":1,\"amount\":2,\"amountText\":\"2\"},{\"rowKind\":\"ship\",\"label\":\"Defender\",\"count\":1,\"amount\":1,\"amountText\":\"1\"}]},\"chargeDeclarationUncertain\":true},\"p2\":{\"status\":\"estimated\",\"identity\":{\"sourceContextKey\":\"bc67d9ca675ab9a1\",\"draftKey\":\"5b9bc4ba528108e4\"},\"damage\":{\"total\":15,\"rows\":[{\"rowKind\":\"ship\",\"label\":\"Hive\",\"count\":1,\"amount\":10,\"amountText\":\"10\"},{\"rowKind\":\"ship\",\"label\":\"Fighters\",\"count\":5,\"amount\":5,\"amountText\":\"5\"}]},\"healing\":{\"total\":22,\"rows\":[{\"rowKind\":\"ship\",\"label\":\"Hive\",\"count\":1,\"amount\":10,\"amountText\":\"10\"},{\"rowKind\":\"ship\",\"label\":\"Defense Swarm\",\"count\":1,\"amount\":6,\"amountText\":\"6\"},{\"rowKind\":\"ship\",\"label\":\"Quantum Mystic\",\"count\":1,\"amount\":5,\"amountText\":\"5\"},{\"rowKind\":\"ship\",\"label\":\"Defender\",\"count\":1,\"amount\":1,\"amountText\":\"1\"}]},\"chargeDeclarationUncertain\":true,\"withAutocast\":{\"damage\":{\"total\":22,\"rows\":[{\"rowKind\":\"ship\",\"label\":\"Hive\",\"count\":1,\"amount\":10,\"amountText\":\"10\"},{\"rowKind\":\"solar_power\",\"solarPowerId\":\"SSUP\",\"label\":\"Supernova\",\"count\":1,\"amount\":7,\"amountText\":\"7\"},{\"rowKind\":\"ship\",\"label\":\"Fighters\",\"count\":5,\"amount\":5,\"amountText\":\"5\"}]},\"healing\":{\"total\":30,\"rows\":[{\"rowKind\":\"ship\",\"label\":\"Hive\",\"count\":1,\"amount\":10,\"amountText\":\"10\"},{\"rowKind\":\"solar_power\",\"solarPowerId\":\"SSTA\",\"label\":\"Star Birth\",\"count\":1,\"amount\":8,\"amountText\":\"8\"},{\"rowKind\":\"ship\",\"label\":\"Defense Swarm\",\"count\":1,\"amount\":6,\"amountText\":\"6\"},{\"rowKind\":\"ship\",\"label\":\"Quantum Mystic\",\"count\":1,\"amount\":5,\"amountText\":\"5\"},{\"rowKind\":\"ship\",\"label\":\"Defender\",\"count\":1,\"amount\":1,\"amountText\":\"1\"}]}},\"otherSolarPowersPossible\":false}}}},\"requester\":{\"playerId\":\"spec\",\"availableActions\":[],\"winStreakReset\":{\"canRestart\":false,\"lifecycle\":null},\"buildEconomy\":null,\"buildEconomyByPlayerId\":{\"p1\":{\"ordinaryLinesAvailable\":60,\"joiningLinesAvailable\":30,\"baseRollLines\":4,\"ordinaryBonusLines\":4,\"ordinaryBonusLinesOnEven\":0,\"joiningBonusLines\":0,\"chronoswarmBonusLines\":0,\"linesDistributed\":false},\"p2\":{\"ordinaryLinesAvailable\":30,\"joiningLinesAvailable\":15,\"baseRollLines\":4,\"ordinaryBonusLines\":0,\"ordinaryBonusLinesOnEven\":0,\"joiningBonusLines\":0,\"chronoswarmBonusLines\":0,\"linesDistributed\":false}},\"lastTurnDamageDealtBreakdownByPlayerId\":{},\"lastTurnHealingReceivedBreakdownByPlayerId\":{},\"presentationEvents\":{\"shipActivationCueBatches\":[]},\"thisTurn\":null},\"result\":{\"winnerPlayerId\":null,\"resultReason\":null}}"
  },
  {
    "name": "accepted-ancient-charge",
    "state": {
      "gameId": "perf-representative-charge_declaration",
      "status": "active",
      "stateRevision": 12,
      "players": [
        {
          "id": "p1",
          "name": "One",
          "role": "player",
          "faction": "xenite",
          "health": 20,
          "lines": 60,
          "joiningLines": 30
        },
        {
          "id": "p2",
          "name": "Two",
          "role": "player",
          "faction": "ancient",
          "health": 18,
          "lines": 30,
          "joiningLines": 15
        },
        {
          "id": "spec",
          "name": "Watcher",
          "role": "spectator",
          "faction": null
        }
      ],
      "gameData": {
        "turnNumber": 8,
        "currentPhase": "battle",
        "currentSubPhase": "charge_declaration",
        "phaseReadiness": [],
        "ships": {
          "p1": [
            {
              "instanceId": "p1-def",
              "shipDefId": "DEF",
              "createdTurn": 4
            },
            {
              "instanceId": "p1-fig",
              "shipDefId": "FIG",
              "createdTurn": 4
            },
            {
              "instanceId": "p1-com",
              "shipDefId": "COM",
              "createdTurn": 4
            },
            {
              "instanceId": "p1-fri",
              "shipDefId": "FRI",
              "createdTurn": 4
            },
            {
              "instanceId": "p1-sci",
              "shipDefId": "SCI",
              "createdTurn": 4
            },
            {
              "instanceId": "p1-sol",
              "shipDefId": "SOL",
              "createdTurn": 4,
              "chargesCurrent": 1
            }
          ],
          "p2": [
            {
              "instanceId": "p2-mer",
              "shipDefId": "MER",
              "createdTurn": 4
            },
            {
              "instanceId": "p2-plu",
              "shipDefId": "PLU",
              "createdTurn": 4
            }
          ]
        },
        "voidShipsByPlayerId": {
          "p1": [],
          "p2": []
        },
        "powerMemory": {
          "onceOnlyFired": {},
          "frigateTriggerByInstanceId": {
            "p1-fri": 4
          },
          "quantumMysticRevealByInstanceId": {}
        },
        "ancient": {
          "schemaVersion": 1,
          "energyByPlayerId": {
            "p2": {
              "battleTurnNumber": 8,
              "pool": {
                "green": 3,
                "red": 3,
                "blue": 1
              },
              "sources": []
            }
          },
          "acceptedDeclarationByPlayerId": {
            "p2": {
              "schemaVersion": 1,
              "contractVersion": 1,
              "declarationId": "representative-accepted-solar",
              "declarationFingerprint": "{\"contractVersion\":1,\"ordinaryChargeActions\":[],\"solarCasts\":[{\"solarPowerId\":\"SLIF\"}],\"autocastEnabled\":true}",
              "playerId": "p2",
              "context": {
                "contextVersion": 1,
                "battleTurnNumber": 8,
                "initialEnergy": {
                  "green": 3,
                  "red": 3,
                  "blue": 0
                },
                "energySourceIds": []
              },
              "ordinaryChargeActions": [],
              "solarCasts": [
                {
                  "solarPowerId": "SLIF"
                }
              ],
              "autocastEnabled": true
            }
          },
          "solarLedgerByPlayerId": {},
          "pendingSimulacrumCopies": [],
          "pendingBlackHoleDestructions": []
        },
        "turnData": {
          "turnNumber": 8,
          "currentMajorPhase": "battle",
          "currentSubPhase": "charge_declaration",
          "commitments": {},
          "baseDiceRoll": 4,
          "diceRoll": 4,
          "effectiveDiceRoll": 4,
          "effectiveDiceRollByPlayerId": {
            "p1": 4,
            "p2": 4
          },
          "diceOverrideSourceByPlayerId": {
            "p1": "main",
            "p2": "main"
          },
          "chronoswarmRolls": [],
          "drawingPreludeByPlayerId": {
            "p1": {
              "turnNumber": 8,
              "requiredPassCount": 1,
              "activePassIndex": 1,
              "status": "complete",
              "eligibleSourcePowers": [],
              "resolvedSourcePowerKeysByPass": {}
            },
            "p2": {
              "turnNumber": 8,
              "requiredPassCount": 1,
              "activePassIndex": 1,
              "status": "complete",
              "eligibleSourcePowers": [],
              "resolvedSourcePowerKeysByPass": {}
            }
          },
          "buildDrawingPublicFleetByPlayerId": {
            "p1": [
              {
                "instanceId": "p1-def",
                "shipDefId": "DEF",
                "createdTurn": 4
              },
              {
                "instanceId": "p1-fig",
                "shipDefId": "FIG",
                "createdTurn": 4
              },
              {
                "instanceId": "p1-com",
                "shipDefId": "COM",
                "createdTurn": 4
              },
              {
                "instanceId": "p1-fri",
                "shipDefId": "FRI",
                "createdTurn": 4
              },
              {
                "instanceId": "p1-sci",
                "shipDefId": "SCI",
                "createdTurn": 4
              },
              {
                "instanceId": "p1-sol",
                "shipDefId": "SOL",
                "createdTurn": 4,
                "chargesCurrent": 1
              }
            ],
            "p2": [
              {
                "instanceId": "p2-def",
                "shipDefId": "DEF",
                "createdTurn": 4
              },
              {
                "instanceId": "p2-fig",
                "shipDefId": "FIG",
                "createdTurn": 4
              }
            ]
          },
          "buildDrawingPublicSavedResourcesByPlayerId": {
            "p1": {
              "savedLines": 60,
              "savedJoiningLines": 30
            },
            "p2": {
              "savedLines": 30,
              "savedJoiningLines": 15
            }
          },
          "ancientBattleRevealPreparedTurnNumber": 8,
          "chargeDeclarationEligibleSourceIdsByPlayerId": {
            "p1": [],
            "p2": []
          },
          "chargeDeclarationFleetSnapshotByPlayerId": {
            "p1": [
              {
                "instanceId": "p1-def",
                "shipDefId": "DEF",
                "createdTurn": 4
              },
              {
                "instanceId": "p1-fig",
                "shipDefId": "FIG",
                "createdTurn": 4
              },
              {
                "instanceId": "p1-com",
                "shipDefId": "COM",
                "createdTurn": 4
              },
              {
                "instanceId": "p1-fri",
                "shipDefId": "FRI",
                "createdTurn": 4
              },
              {
                "instanceId": "p1-sci",
                "shipDefId": "SCI",
                "createdTurn": 4
              },
              {
                "instanceId": "p1-sol",
                "shipDefId": "SOL",
                "createdTurn": 4,
                "chargesCurrent": 1
              }
            ],
            "p2": [
              {
                "instanceId": "p2-mer",
                "shipDefId": "MER",
                "createdTurn": 4
              },
              {
                "instanceId": "p2-plu",
                "shipDefId": "PLU",
                "createdTurn": 4
              }
            ]
          },
          "chargeDeclarationVisibilitySnapshot": {
            "battleTurnNumber": 8,
            "voidShipsByPlayerId": {
              "p1": [],
              "p2": []
            },
            "healthByPlayerId": {
              "p1": 20,
              "p2": 18
            },
            "resourcesByPlayerId": {
              "p1": {
                "lines": 60,
                "joiningLines": 30
              },
              "p2": {
                "lines": 30,
                "joiningLines": 15
              }
            },
            "pendingTurn": {
              "damageByPlayerId": {},
              "healByPlayerId": {},
              "breakdownEntries": []
            },
            "powerMemory": {
              "onceOnlyFired": {},
              "frigateTriggerByInstanceId": {
                "p1-fri": 4
              },
              "quantumMysticRevealByInstanceId": {}
            },
            "ancientEnergyByPlayerId": {
              "p1": {
                "battleTurnNumber": null,
                "pool": {
                  "green": 0,
                  "red": 0,
                  "blue": 0
                },
                "sources": []
              },
              "p2": {
                "battleTurnNumber": 8,
                "pool": {
                  "green": 3,
                  "red": 3,
                  "blue": 1
                },
                "sources": []
              }
            },
            "ancientSolarLedgerByPlayerId": {
              "p1": {
                "battleTurnNumber": null,
                "entries": []
              },
              "p2": {
                "battleTurnNumber": null,
                "entries": []
              }
            },
            "ancientPendingSimulacrumCopies": [],
            "ancientPendingBlackHoleDestructions": []
          },
          "chargeDeclarationAcknowledgements": {
            "battleTurnNumber": 8,
            "chargeAfterByPlayerId": {}
          },
          "chargeDeclarationAcceptedOrdinaryActionsByPlayerId": {},
          "acceptedChargeDeclarationsByPlayerId": {}
        }
      },
      "actions": [],
      "battleLogScratch": {
        "currentTurnCapture": null,
        "lastFinalizedTurnNumber": 7,
        "archiveCheckpoint": null
      }
    },
    "viewer": "p2",
    "nowMs": 1800000000000,
    "json": "{\"gameId\":\"perf-representative-charge_declaration\",\"status\":\"active\",\"stateRevision\":12,\"players\":[{\"id\":\"p1\",\"name\":\"One\",\"role\":\"player\",\"faction\":\"xenite\",\"health\":20,\"lines\":60,\"joiningLines\":30,\"isReady\":false},{\"id\":\"p2\",\"name\":\"Two\",\"role\":\"player\",\"faction\":\"ancient\",\"health\":18,\"lines\":30,\"joiningLines\":15,\"isReady\":false},{\"id\":\"spec\",\"name\":\"Watcher\",\"role\":\"spectator\",\"faction\":null,\"isReady\":false}],\"gameData\":{\"turnNumber\":8,\"currentPhase\":\"battle\",\"currentSubPhase\":\"charge_declaration\",\"phaseReadiness\":[],\"ships\":{\"p1\":[{\"instanceId\":\"p1-def\",\"shipDefId\":\"DEF\",\"createdTurn\":4},{\"instanceId\":\"p1-fig\",\"shipDefId\":\"FIG\",\"createdTurn\":4},{\"instanceId\":\"p1-com\",\"shipDefId\":\"COM\",\"createdTurn\":4},{\"instanceId\":\"p1-fri\",\"shipDefId\":\"FRI\",\"createdTurn\":4},{\"instanceId\":\"p1-sci\",\"shipDefId\":\"SCI\",\"createdTurn\":4},{\"instanceId\":\"p1-sol\",\"shipDefId\":\"SOL\",\"createdTurn\":4,\"chargesCurrent\":1}],\"p2\":[{\"instanceId\":\"p2-mer\",\"shipDefId\":\"MER\",\"createdTurn\":4},{\"instanceId\":\"p2-plu\",\"shipDefId\":\"PLU\",\"createdTurn\":4}]},\"voidShipsByPlayerId\":{\"p1\":[],\"p2\":[]},\"turnData\":{\"turnNumber\":8,\"currentMajorPhase\":\"battle\",\"currentSubPhase\":\"charge_declaration\",\"commitments\":{},\"baseDiceRoll\":4,\"diceRoll\":4,\"effectiveDiceRoll\":4,\"effectiveDiceRollByPlayerId\":{\"p1\":4,\"p2\":4},\"diceOverrideSourceByPlayerId\":{\"p1\":\"main\",\"p2\":\"main\"},\"chronoswarmRolls\":[],\"buildDrawingPublicSavedResourcesByPlayerId\":{\"p1\":{\"savedLines\":60,\"savedJoiningLines\":30},\"p2\":{\"savedLines\":30,\"savedJoiningLines\":15}},\"chronoswarmCountByPlayerId\":{},\"pendingKnoRerollChoiceByPassByPlayerId\":{},\"pendingCubeDiceChoiceByPlayerId\":{}},\"powerMemory\":{\"frigateTriggerByInstanceId\":{\"p1-fri\":4}}},\"actions\":[],\"currentPhase\":\"battle\",\"currentSubPhase\":\"charge_declaration\",\"clock\":null,\"meta\":{\"turnNumber\":8,\"phaseKey\":\"battle.charge_declaration\",\"subPhaseKey\":\"charge_declaration\"},\"publicState\":{\"players\":[{\"id\":\"p1\",\"name\":\"One\",\"role\":\"player\",\"faction\":\"xenite\",\"health\":20,\"lines\":60,\"joiningLines\":30,\"isReady\":false,\"maxHealth\":35},{\"id\":\"p2\",\"name\":\"Two\",\"role\":\"player\",\"faction\":\"ancient\",\"health\":18,\"lines\":30,\"joiningLines\":15,\"isReady\":false,\"maxHealth\":35},{\"id\":\"spec\",\"name\":\"Watcher\",\"role\":\"spectator\",\"faction\":null,\"isReady\":false,\"maxHealth\":35}],\"phaseReadiness\":[],\"clock\":null,\"ships\":{\"p1\":[{\"instanceId\":\"p1-def\",\"shipDefId\":\"DEF\",\"createdTurn\":4},{\"instanceId\":\"p1-fig\",\"shipDefId\":\"FIG\",\"createdTurn\":4},{\"instanceId\":\"p1-com\",\"shipDefId\":\"COM\",\"createdTurn\":4},{\"instanceId\":\"p1-fri\",\"shipDefId\":\"FRI\",\"createdTurn\":4},{\"instanceId\":\"p1-sci\",\"shipDefId\":\"SCI\",\"createdTurn\":4},{\"instanceId\":\"p1-sol\",\"shipDefId\":\"SOL\",\"createdTurn\":4,\"chargesCurrent\":1}],\"p2\":[{\"instanceId\":\"p2-mer\",\"shipDefId\":\"MER\",\"createdTurn\":4},{\"instanceId\":\"p2-plu\",\"shipDefId\":\"PLU\",\"createdTurn\":4}]},\"voidShipsByPlayerId\":{\"p1\":[],\"p2\":[]},\"visibleDice\":{\"diceRoll\":4,\"baseDiceRoll\":4,\"effectiveDiceRoll\":4,\"effectiveDiceRollByPlayerId\":{\"p1\":4,\"p2\":4},\"chronoswarmRolls\":[],\"cubeDiceValueByPlayerId\":{}},\"lastTurnStats\":{\"netByPlayerId\":{},\"damageByPlayerId\":{},\"healByPlayerId\":{}},\"controllersByPlayerId\":{},\"winStreakBonus\":{\"appliedCount\":0,\"recipientPlayerId\":null},\"savedLinesByPlayerId\":{\"p1\":60,\"p2\":30},\"joiningLinesByPlayerId\":{\"p1\":30,\"p2\":15},\"bonusLinesByPlayerId\":{\"p1\":0,\"p2\":0},\"bonusLinesOnEvenByPlayerId\":{\"p1\":0,\"p2\":0},\"joiningBonusLinesByPlayerId\":{\"p1\":0,\"p2\":0},\"bonusBreakdownByPlayerId\":{\"p1\":[],\"p2\":[]},\"presentationEvents\":{\"shipActivationCueBatches\":[]},\"ancient\":{\"schemaVersion\":1,\"energyByPlayerId\":{\"p1\":{\"battleTurnNumber\":null,\"pool\":{\"green\":0,\"red\":0,\"blue\":0},\"sources\":[]},\"p2\":{\"battleTurnNumber\":8,\"pool\":{\"green\":3,\"red\":3,\"blue\":1},\"sources\":[]}},\"solarLedgerByPlayerId\":{\"p1\":{\"battleTurnNumber\":null,\"entries\":[]},\"p2\":{\"battleTurnNumber\":null,\"entries\":[]}},\"materializedSimulacrumFleetInstanceIdsByPlayerId\":{\"p1\":[],\"p2\":[]},\"materializedSimulacrumLedgerEntryIdsByPlayerId\":{\"p1\":[],\"p2\":[]}},\"thisTurn\":{\"identity\":{\"gameId\":\"perf-representative-charge_declaration\",\"turnNumber\":8,\"phaseKey\":\"battle.charge_declaration\",\"sourceContextKey\":\"26ac0c798cce1096\"},\"battleLog\":{\"turnNumber\":8,\"diceValue\":null,\"buildLinesByPlayerId\":{\"p1\":[],\"p2\":[]},\"battleLinesByPlayerId\":{\"p1\":[],\"p2\":[]},\"concealedBuildPlayerIds\":[]},\"estimatesByPlayerId\":{\"p1\":{\"status\":\"privacy_frozen\",\"identity\":{\"sourceContextKey\":\"b50e2f79c35072e4\",\"draftKey\":\"5b9bc4ba528108e4\"},\"damage\":{\"total\":7,\"rows\":[{\"rowKind\":\"ship\",\"label\":\"Frigate\",\"count\":1,\"amount\":6,\"amountText\":\"6\"},{\"rowKind\":\"ship\",\"label\":\"Fighter\",\"count\":1,\"amount\":1,\"amountText\":\"1\"}]},\"healing\":{\"total\":6,\"rows\":[{\"rowKind\":\"adjustment\",\"label\":\"Science Vessel\",\"amount\":3,\"amountText\":\"3\"},{\"rowKind\":\"ship\",\"label\":\"Frigate\",\"count\":1,\"amount\":2,\"amountText\":\"2\"},{\"rowKind\":\"ship\",\"label\":\"Defender\",\"count\":1,\"amount\":1,\"amountText\":\"1\"}]},\"chargeDeclarationUncertain\":true},\"p2\":{\"status\":\"privacy_frozen\",\"identity\":{\"sourceContextKey\":\"34cc4862c8b38f47\",\"draftKey\":\"5b9bc4ba528108e4\"},\"damage\":{\"total\":0,\"rows\":[]},\"healing\":{\"total\":0,\"rows\":[]},\"chargeDeclarationUncertain\":true,\"withAutocast\":{\"damage\":{\"total\":7,\"rows\":[{\"rowKind\":\"solar_power\",\"solarPowerId\":\"SSUP\",\"label\":\"Supernova\",\"count\":1,\"amount\":7,\"amountText\":\"7\"}]},\"healing\":{\"total\":8,\"rows\":[{\"rowKind\":\"solar_power\",\"solarPowerId\":\"SSTA\",\"label\":\"Star Birth\",\"count\":1,\"amount\":8,\"amountText\":\"8\"}]}},\"otherSolarPowersPossible\":false}}}},\"requester\":{\"playerId\":\"p2\",\"availableActions\":[],\"winStreakReset\":{\"canRestart\":false,\"lifecycle\":null},\"buildEconomy\":{\"ordinaryLinesAvailable\":30,\"joiningLinesAvailable\":15,\"baseRollLines\":4,\"ordinaryBonusLines\":0,\"ordinaryBonusLinesOnEven\":0,\"joiningBonusLines\":0,\"chronoswarmBonusLines\":0,\"linesDistributed\":false},\"buildEconomyByPlayerId\":{\"p1\":{\"ordinaryLinesAvailable\":60,\"joiningLinesAvailable\":30,\"baseRollLines\":4,\"ordinaryBonusLines\":0,\"ordinaryBonusLinesOnEven\":0,\"joiningBonusLines\":0,\"chronoswarmBonusLines\":0,\"linesDistributed\":false},\"p2\":{\"ordinaryLinesAvailable\":30,\"joiningLinesAvailable\":15,\"baseRollLines\":4,\"ordinaryBonusLines\":0,\"ordinaryBonusLinesOnEven\":0,\"joiningBonusLines\":0,\"chronoswarmBonusLines\":0,\"linesDistributed\":false}},\"lastTurnDamageDealtBreakdownByPlayerId\":{},\"lastTurnHealingReceivedBreakdownByPlayerId\":{},\"presentationEvents\":{\"shipActivationCueBatches\":[]},\"thisTurn\":{\"currentProjection\":{\"status\":\"privacy_frozen\",\"identity\":{\"gameId\":\"perf-representative-charge_declaration\",\"turnNumber\":8,\"phaseKey\":\"battle.charge_declaration\",\"sourceContextKey\":\"a6ca7664fd2ac246\",\"draftKey\":\"5b9bc4ba528108e4\",\"declarationFingerprint\":\"{\\\"contractVersion\\\":1,\\\"ordinaryChargeActions\\\":[],\\\"solarCasts\\\":[{\\\"solarPowerId\\\":\\\"SLIF\\\"}],\\\"autocastEnabled\\\":true}\"},\"damage\":{\"total\":0,\"rows\":[]},\"healing\":{\"total\":0,\"rows\":[]},\"withAutocast\":{\"damage\":{\"total\":7,\"rows\":[{\"rowKind\":\"solar_power\",\"solarPowerId\":\"SSUP\",\"label\":\"Supernova\",\"count\":1,\"amount\":7,\"amountText\":\"7\"}]},\"healing\":{\"total\":8,\"rows\":[{\"rowKind\":\"solar_power\",\"solarPowerId\":\"SSTA\",\"label\":\"Star Birth\",\"count\":1,\"amount\":8,\"amountText\":\"8\"}]}},\"withChargeDeclaration\":{\"damage\":{\"total\":7,\"rows\":[{\"rowKind\":\"solar_power\",\"solarPowerId\":\"SSUP\",\"label\":\"Supernova\",\"count\":1,\"amount\":7,\"amountText\":\"7\"}]},\"healing\":{\"total\":3,\"rows\":[{\"rowKind\":\"solar_power\",\"solarPowerId\":\"SLIF\",\"label\":\"Life\",\"count\":3,\"amount\":3,\"amountText\":\"3\"}]},\"autocastEnabled\":true,\"declarationFingerprint\":\"{\\\"contractVersion\\\":1,\\\"ordinaryChargeActions\\\":[],\\\"solarCasts\\\":[{\\\"solarPowerId\\\":\\\"SLIF\\\"}],\\\"autocastEnabled\\\":true}\"}}}},\"result\":{\"winnerPlayerId\":null,\"resultReason\":null}}"
  }
];
