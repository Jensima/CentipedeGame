import { GameState, PENALTY_TURNS } from '@/lib/game-logic';
import { cn } from '@/lib/utils';
import { motion } from 'framer-motion';
import { Check } from 'lucide-react';

interface CentipedePathProps {
  gameState: GameState;
  p1IsAI: boolean;
  p2IsAI: boolean;
}

export function CentipedePath({ gameState, p1IsAI, p2IsAI }: CentipedePathProps) {
  const { stage, isFinished, takePayoffs, finalPassPayoff, history } = gameState;
  const numStages = takePayoffs.length;

  return (
    <div className="relative py-8 overflow-x-auto overflow-y-hidden">
      <div className="flex items-center min-w-max px-4">
        {Array.from({ length: numStages }).map((_, i) => {
          const isP1Node = i % 2 === 0;
          const isCurrent = !isFinished && stage === i;
          const entry = history.find(item => item.stage === i);
          const isPassed = entry?.action === 'PASS';
          const isTaken = entry?.action === 'TAKE';
          const isPenaltyStage = i < PENALTY_TURNS;
          const payoffs = takePayoffs[i];
          
          return (
            <div key={i} className="flex items-center">
              {/* Node */}
              <div className="relative flex flex-col items-center">
                {/* Payoff if Taken */}
                <div className="absolute -top-12 flex flex-col items-center text-xs whitespace-nowrap">
                  <span className="text-muted-foreground mb-1 font-mono">{isPenaltyStage ? "Take Penalty" : "If Take"}</span>
                  <div className="flex gap-2">
                    <span className="text-primary font-bold">{payoffs[0]}</span>
                    <span className="text-warning font-bold">{payoffs[1]}</span>
                  </div>
                </div>

                <motion.div 
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className={cn(
                    "w-12 h-12 rounded-full flex items-center justify-center border-2 transition-all duration-300 z-10",
                    isCurrent ? "border-white bg-white/10 ring-4 ring-white/20" : "border-muted-foreground/30 bg-card",
                    isTaken ? (entry?.penalty ? "border-warning bg-warning/20" : "border-destructive bg-destructive/20") : "",
                    isPassed ? "border-success bg-success/20" : "",
                    isP1Node ? (isCurrent ? "shadow-[0_0_15px_rgba(59,130,246,0.5)]" : "") : (isCurrent ? "shadow-[0_0_15px_rgba(245,158,11,0.5)]" : "")
                  )}
                >
                  {isP1Node ? (
                    <span className="text-primary font-bold">P1</span>
                  ) : (
                    <span className="text-warning font-bold">P2</span>
                  )}
                </motion.div>

                {/* Player Label */}
                <div className="absolute -bottom-8 flex flex-col items-center text-xs">
                  <span className={cn(
                    "font-semibold",
                    isP1Node ? "text-primary" : "text-warning"
                  )}>
                    Stage {i + 1}
                  </span>
                </div>
                
                {/* Take action visualization */}
                {isTaken && !entry?.penalty && (
                  <motion.div 
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 40, opacity: 1 }}
                    className="absolute top-12 w-0.5 bg-destructive z-0"
                  />
                )}
              </div>

              {/* Edge */}
              <div className="relative w-16 h-0.5 mx-2 bg-muted-foreground/20">
                {isPassed && (
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: '100%' }}
                    className="absolute left-0 top-0 h-full bg-success shadow-[0_0_8px_rgba(16,185,129,0.5)]"
                  />
                )}
              </div>
            </div>
          );
        })}

        {/* Final Pass Node */}
        <div className="relative flex flex-col items-center">
           <div className="absolute -top-12 flex flex-col items-center text-xs whitespace-nowrap">
              <span className="text-muted-foreground mb-1 font-mono">Mutual Pass</span>
              <div className="flex gap-2">
                <span className="text-primary font-bold">{finalPassPayoff[0]}</span>
                <span className="text-warning font-bold">{finalPassPayoff[1]}</span>
              </div>
            </div>

          <div className={cn(
            "w-12 h-12 rounded-lg rotate-45 flex items-center justify-center border-2 z-10 transition-all",
            isFinished && gameState.winner === null ? "border-success bg-success/20 shadow-[0_0_20px_rgba(16,185,129,0.5)]" : "border-muted-foreground/30 bg-card"
          )}>
            <div className="-rotate-45 text-success">
              <Check size={20} />
            </div>
          </div>
          
           <div className="absolute -bottom-8 flex flex-col items-center text-xs">
              <span className="font-semibold text-success">End</span>
            </div>
        </div>

      </div>
    </div>
  );
}