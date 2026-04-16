import { useState, useEffect, useCallback, useRef } from 'react';
import { 
  GameConfig, GameState, Action,
  EARLY_TAKE_PENALTY,
  PENALTY_TURNS,
  applyPenalties,
  generatePayoffs
} from '../lib/game-logic';

const DEFAULT_CONFIG: GameConfig = {
  numStages: 4,
  mode: 'PvP',
  p1IsAI: false,
  p2IsAI: false,
  p1AIStyle: 'RATIONAL',
  p2AIStyle: 'RATIONAL',
};

export function useCentipedeGame() {
  const [config, setConfig] = useState<GameConfig>(DEFAULT_CONFIG);
  const [gameState, setGameState] = useState<GameState>(() => {
    const { takePayoffs, finalPassPayoff } = generatePayoffs(DEFAULT_CONFIG.numStages);
    return {
      stage: 0,
      currentPlayer: 1,
      isFinished: false,
      winner: null,
      finalPayoffs: null,
      penalties: [0, 0],
      history: [],
      takePayoffs,
      finalPassPayoff
    };
  });

  const [autoPlay, setAutoPlay] = useState(false);
  const autoPlayTimerRef = useRef<number | null>(null);

  const resetGame = useCallback(() => {
    const { takePayoffs, finalPassPayoff } = generatePayoffs(config.numStages);
    setGameState({
      stage: 0,
      currentPlayer: 1,
      isFinished: false,
      winner: null,
      finalPayoffs: null,
      penalties: [0, 0],
      history: [],
      takePayoffs,
      finalPassPayoff
    });
    setAutoPlay(false);
  }, [config]);

  const updateConfig = (newConfig: Partial<GameConfig>) => {
    setConfig(prev => {
      return {
        ...prev,
        ...newConfig,
        numStages: 4,
        mode: 'PvP',
        p1IsAI: false,
        p2IsAI: false
      };
    });
  };

  useEffect(() => {
    resetGame();
  }, [config.numStages, resetGame]);

  const handleAction = useCallback((action: Action) => {
    if (gameState.isFinished) return;

    setGameState(prev => {
      const isPenaltyTake = action === 'TAKE' && prev.stage < PENALTY_TURNS;
      const playerIndex = prev.currentPlayer === 1 ? 0 : 1;
      const penalties: [number, number] = [...prev.penalties];
      if (isPenaltyTake) {
        penalties[playerIndex] += EARLY_TAKE_PENALTY;
      }

      const newHistory = [...prev.history, {
        stage: prev.stage,
        player: prev.currentPlayer,
        action,
        payoffsIfTaken: applyPenalties(prev.takePayoffs[prev.stage], penalties),
        penalty: isPenaltyTake ? EARLY_TAKE_PENALTY : undefined
      }];

      if (action === 'TAKE' && !isPenaltyTake) {
        return {
          ...prev,
          isFinished: true,
          winner: prev.currentPlayer,
          finalPayoffs: applyPenalties(prev.takePayoffs[prev.stage], penalties),
          penalties,
          history: newHistory
        };
      }

      if (prev.stage === config.numStages - 1) {
        return {
          ...prev,
          isFinished: true,
          winner: null,
          finalPayoffs: applyPenalties(prev.finalPassPayoff, penalties),
          penalties,
          history: newHistory
        };
      }

      return {
        ...prev,
        stage: prev.stage + 1,
        currentPlayer: prev.currentPlayer === 1 ? 2 : 1,
        penalties,
        history: newHistory
      };
    });
  }, [gameState.isFinished, config.numStages]);

  useEffect(() => {
    return () => {
      if (autoPlayTimerRef.current) clearTimeout(autoPlayTimerRef.current);
    }
  }, []);

  return {
    config,
    gameState,
    updateConfig,
    handleAction,
    resetGame,
    autoPlay,
    setAutoPlay,
    stepAI: () => {}
  };
}