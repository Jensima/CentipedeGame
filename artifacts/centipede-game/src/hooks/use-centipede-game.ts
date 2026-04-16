import { useState, useEffect, useCallback, useRef } from 'react';
import { 
  GameConfig, GameState, Action,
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
      const newHistory = [...prev.history, {
        stage: prev.stage,
        player: prev.currentPlayer,
        action,
        payoffsIfTaken: prev.takePayoffs[prev.stage]
      }];

      if (action === 'TAKE') {
        return {
          ...prev,
          isFinished: true,
          winner: prev.currentPlayer,
          finalPayoffs: prev.takePayoffs[prev.stage],
          history: newHistory
        };
      }

      if (prev.stage === config.numStages - 1) {
        // Last stage and passed -> mutual cooperation
        return {
          ...prev,
          isFinished: true,
          winner: null,
          finalPayoffs: prev.finalPassPayoff,
          history: newHistory
        };
      }

      return {
        ...prev,
        stage: prev.stage + 1,
        currentPlayer: prev.currentPlayer === 1 ? 2 : 1,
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