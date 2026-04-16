import { useState, useEffect, useCallback, useRef } from 'react';
import { 
  GameConfig, GameState, Action, Player, 
  generatePayoffs, getAIAction 
} from '../lib/game-logic';

const DEFAULT_CONFIG: GameConfig = {
  numStages: 6,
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

  // Update config and reset if necessary
  const updateConfig = (newConfig: Partial<GameConfig>) => {
    setConfig(prev => {
      const updated = { ...prev, ...newConfig };
      if (newConfig.mode) {
        if (newConfig.mode === 'PvP') {
          updated.p1IsAI = false;
          updated.p2IsAI = false;
        } else if (newConfig.mode === 'PvAI') {
          updated.p1IsAI = false;
          updated.p2IsAI = true;
        } else if (newConfig.mode === 'AIvAI') {
          updated.p1IsAI = true;
          updated.p2IsAI = true;
        }
      }
      return updated;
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

  const stepAI = useCallback(() => {
    if (gameState.isFinished) return;
    
    const isP1Turn = gameState.currentPlayer === 1;
    const isAITurn = (isP1Turn && config.p1IsAI) || (!isP1Turn && config.p2IsAI);
    
    if (isAITurn) {
      const style = isP1Turn ? config.p1AIStyle : config.p2AIStyle;
      const action = getAIAction(
        style, 
        gameState.stage, 
        gameState.currentPlayer, 
        gameState.takePayoffs, 
        gameState.finalPassPayoff
      );
      handleAction(action);
    }
  }, [gameState, config, handleAction]);

  // AI vs AI auto-play loop
  useEffect(() => {
    if (autoPlay && !gameState.isFinished && config.mode === 'AIvAI') {
      autoPlayTimerRef.current = window.setTimeout(() => {
        stepAI();
      }, 1000);
    }
    
    return () => {
      if (autoPlayTimerRef.current) clearTimeout(autoPlayTimerRef.current);
    };
  }, [autoPlay, gameState.stage, gameState.isFinished, config.mode, stepAI]);

  // Human vs AI trigger
  useEffect(() => {
    if (config.mode === 'PvAI' && !gameState.isFinished) {
      const isP1Turn = gameState.currentPlayer === 1;
      if (!isP1Turn) { // P2 is AI
        const timer = setTimeout(() => {
          stepAI();
        }, 1200); // Small delay to feel natural
        return () => clearTimeout(timer);
      }
    }
  }, [config.mode, gameState.currentPlayer, gameState.isFinished, stepAI]);

  return {
    config,
    gameState,
    updateConfig,
    handleAction,
    resetGame,
    autoPlay,
    setAutoPlay,
    stepAI
  };
}