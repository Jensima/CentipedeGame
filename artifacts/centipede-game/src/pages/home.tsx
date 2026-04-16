import { useCentipedeGame } from '@/hooks/use-centipede-game';
import { SetupPanel } from '@/components/game/SetupPanel';
import { CentipedePath } from '@/components/game/CentipedePath';
import { AnalysisPanel } from '@/components/game/AnalysisPanel';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Play, RotateCcw, Pause, StepForward, ArrowRight, Grab } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';

export default function Home() {
  const {
    config,
    gameState,
    updateConfig,
    handleAction,
    resetGame,
    autoPlay,
    setAutoPlay,
    stepAI
  } = useCentipedeGame();

  const isP1Turn = gameState.currentPlayer === 1;
  const isAITurn = (isP1Turn && config.p1IsAI) || (!isP1Turn && config.p2IsAI);
  const currentPlayerColor = isP1Turn ? "text-primary" : "text-warning";
  const currentPayoffs = gameState.isFinished ? null : gameState.takePayoffs[gameState.stage];

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col font-sans">
      {/* Header */}
      <header className="border-b border-border/40 bg-card/50 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded bg-primary/20 flex items-center justify-center">
              <BrainIcon className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h1 className="font-bold text-lg tracking-tight">Centipede Simulator</h1>
              <p className="text-xs text-muted-foreground font-mono">Game Theory Lab</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-sm font-mono bg-muted px-3 py-1 rounded-full border border-border">
              {config.mode}
            </span>
            <Button variant="outline" size="sm" onClick={resetGame}>
              <RotateCcw className="w-4 h-4 mr-2" /> Reset
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl mx-auto w-full p-4 grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Column: Setup & History */}
        <div className="lg:col-span-3 space-y-6">
          <SetupPanel 
            config={config} 
            updateConfig={updateConfig} 
            disabled={gameState.stage > 0 || gameState.isFinished} 
          />

          {/* History Log */}
          <Card className="bg-card/40 border-muted">
            <div className="p-4 border-b border-border/50">
              <h3 className="font-semibold text-sm uppercase tracking-wider text-muted-foreground">Action Log</h3>
            </div>
            <div className="p-4 space-y-3 h-[300px] overflow-y-auto font-mono text-sm">
              {gameState.history.length === 0 ? (
                <p className="text-muted-foreground text-xs text-center italic mt-10">Game has not started</p>
              ) : (
                gameState.history.map((entry, idx) => (
                  <div key={idx} className="flex justify-between items-center bg-background/50 p-2 rounded border border-border/50">
                    <span className={entry.player === 1 ? 'text-primary' : 'text-warning'}>
                      P{entry.player}
                    </span>
                    <span className={entry.action === 'PASS' ? 'text-success' : 'text-destructive font-bold'}>
                      {entry.action}
                    </span>
                  </div>
                ))
              )}
              {gameState.isFinished && (
                <div className="mt-4 p-3 bg-card border border-border rounded text-center">
                  <div className="text-xs text-muted-foreground mb-1">Final Payouts</div>
                  <div className="flex justify-center gap-4 font-bold text-lg">
                    <span className="text-primary">{gameState.finalPayoffs?.[0]}</span>
                    <span className="text-muted-foreground">-</span>
                    <span className="text-warning">{gameState.finalPayoffs?.[1]}</span>
                  </div>
                </div>
              )}
            </div>
          </Card>
        </div>

        {/* Right Column: Game Board & Interaction */}
        <div className="lg:col-span-9 flex flex-col space-y-6">
          
          {/* Game Board Visualization */}
          <Card className="bg-card border-muted shadow-lg overflow-hidden relative">
            <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px]"></div>
            <CardContent className="p-6 relative">
              <CentipedePath gameState={gameState} p1IsAI={config.p1IsAI} p2IsAI={config.p2IsAI} />
            </CardContent>
          </Card>

          {/* Action Area & Analysis Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 flex-1">
            
            {/* Player Action Box */}
            <Card className={cn(
              "border-2 transition-colors duration-500",
              gameState.isFinished ? "border-muted" : 
              isP1Turn ? "border-primary/50 bg-primary/5" : "border-warning/50 bg-warning/5"
            )}>
              <CardContent className="p-6 h-full flex flex-col">
                <AnimatePresence mode="wait">
                  {gameState.isFinished ? (
                    <motion.div 
                      key="finished"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="flex-1 flex flex-col items-center justify-center text-center space-y-4"
                    >
                      <h2 className="text-2xl font-bold text-foreground">Game Over</h2>
                      <div className="text-muted-foreground">
                        {gameState.winner ? `Player ${gameState.winner} took the pot.` : "Mutual cooperation reached."}
                      </div>
                      <Button onClick={resetGame} className="mt-4">Play Again</Button>
                    </motion.div>
                  ) : (
                    <motion.div 
                      key="playing"
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      className="flex-1 flex flex-col"
                    >
                      <div className="flex justify-between items-start mb-8">
                        <div>
                          <h2 className="text-xl font-bold flex items-center gap-2">
                            <span className={currentPlayerColor}>Player {gameState.currentPlayer}</span> Turn
                          </h2>
                          <p className="text-sm text-muted-foreground mt-1">
                            {isAITurn ? "AI is processing..." : "Make your choice."}
                          </p>
                        </div>
                        <div className="text-right">
                          <div className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Stage {gameState.stage + 1} Pot</div>
                          <div className="font-mono text-2xl font-bold text-foreground">
                            {currentPayoffs?.[0]} / {currentPayoffs?.[1]}
                          </div>
                        </div>
                      </div>

                      {config.mode === 'AIvAI' ? (
                        <div className="mt-auto flex justify-center gap-4">
                          <Button 
                            size="lg" 
                            variant={autoPlay ? "destructive" : "default"}
                            onClick={() => setAutoPlay(!autoPlay)}
                            className="w-32"
                          >
                            {autoPlay ? <Pause className="mr-2" /> : <Play className="mr-2" />}
                            {autoPlay ? 'Pause' : 'Start'}
                          </Button>
                          <Button 
                            size="lg" 
                            variant="secondary"
                            onClick={stepAI}
                            disabled={autoPlay}
                          >
                            <StepForward className="mr-2" /> Step
                          </Button>
                        </div>
                      ) : (
                        <div className="mt-auto grid grid-cols-2 gap-4">
                          <Button 
                            size="lg" 
                            variant="outline" 
                            className="h-20 text-lg border-success/30 hover:border-success hover:bg-success/10 text-success"
                            onClick={() => handleAction('PASS')}
                            disabled={isAITurn}
                          >
                            <ArrowRight className="mr-2 w-6 h-6" /> PASS
                          </Button>
                          <Button 
                            size="lg" 
                            variant="outline"
                            className="h-20 text-lg border-destructive/30 hover:border-destructive hover:bg-destructive/10 text-destructive"
                            onClick={() => handleAction('TAKE')}
                            disabled={isAITurn}
                          >
                            <Grab className="mr-2 w-6 h-6" /> TAKE
                          </Button>
                        </div>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </CardContent>
            </Card>

            {/* Analysis Panel */}
            <div className="h-full">
              <AnalysisPanel gameState={gameState} isAITurn={isAITurn} />
            </div>

          </div>
        </div>
      </main>
    </div>
  );
}

function BrainIcon(props: any) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M12 5a3 3 0 1 0-5.997.125 4 4 0 0 0-2.526 5.77 4 4 0 0 0 .556 6.588A4 4 0 1 0 12 18Z" />
      <path d="M12 5a3 3 0 1 1 5.997.125 4 4 0 0 1 2.526 5.77 4 4 0 0 1-.556 6.588A4 4 0 1 1 12 18Z" />
      <path d="M15 13a4.5 4.5 0 0 1-3-4 4.5 4.5 0 0 1-3 4" />
      <path d="M17.599 6.5a3 3 0 0 0 .399-1.375" />
      <path d="M6.003 5.125A3 3 0 0 0 6.401 6.5" />
      <path d="M3.477 10.896a4 4 0 0 1 .585-.396" />
      <path d="M19.938 10.5a4 4 0 0 1 .585.396" />
      <path d="M6 18a4 4 0 0 1-1.967-.516" />
      <path d="M19.967 17.484A4 4 0 0 1 18 18" />
    </svg>
  )
}