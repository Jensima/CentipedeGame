import { GameState, generateRecommendation } from '@/lib/game-logic';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Brain, Lightbulb, ShieldAlert, TrendingUp } from 'lucide-react';
import { cn } from '@/lib/utils';

interface AnalysisPanelProps {
  gameState: GameState;
  isAITurn: boolean;
}

export function AnalysisPanel({ gameState, isAITurn }: AnalysisPanelProps) {
  if (gameState.isFinished) return null;

  const { stage, currentPlayer, takePayoffs, finalPassPayoff } = gameState;
  const analysis = generateRecommendation(stage, currentPlayer, takePayoffs, finalPassPayoff);

  const getBadgeColor = (action: string) => 
    action === 'PASS' ? 'bg-success/10 text-success border-success/20' : 'bg-destructive/10 text-destructive border-destructive/20';

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold flex items-center gap-2">
        <Brain className="w-5 h-5 text-accent-foreground" />
        Player {currentPlayer} Suggestion
      </h3>
      
      {isAITurn ? (
        <Card className="bg-card/50 border-muted">
          <CardContent className="p-6 flex flex-col items-center justify-center text-center space-y-3">
            <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center animate-pulse">
              <Brain className="w-6 h-6 text-muted-foreground" />
            </div>
            <p className="text-sm text-muted-foreground">AI is calculating its next move based on its configured style...</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-3">
          <Card className="bg-primary/10 border-primary/30">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-primary mb-2">
                <Lightbulb className="w-4 h-4" />
                Do this first
              </div>
              <p className="text-sm text-foreground leading-relaxed">
                Compare taking now with what you expect the other player to do next. If you trust them to pass, passing can grow the payoff; if you think they will take, taking now protects your current payoff.
              </p>
            </CardContent>
          </Card>
          <AnalysisCard 
            title="Backward Induction (SPNE)"
            icon={<Lightbulb className="w-4 h-4" />}
            action={analysis.spne.action}
            reason={analysis.spne.reason}
          />
          <AnalysisCard 
            title="Expected Value (50/50 Belief)"
            icon={<TrendingUp className="w-4 h-4" />}
            action={analysis.ev.action}
            reason={analysis.ev.reason}
          />
          <AnalysisCard 
            title="Minimax (Risk Averse)"
            icon={<ShieldAlert className="w-4 h-4" />}
            action={analysis.minimax.action}
            reason={analysis.minimax.reason}
          />
        </div>
      )}
    </div>
  );
}

function AnalysisCard({ title, icon, action, reason }: { title: string, icon: React.ReactNode, action: string, reason: string }) {
  const isPass = action === 'PASS';
  
  return (
    <Card className="bg-card/50 border-muted overflow-hidden">
      <div className={cn(
        "h-1 w-full",
        isPass ? "bg-success" : "bg-destructive"
      )} />
      <CardContent className="p-4">
        <div className="flex justify-between items-start mb-2">
          <div className="flex items-center gap-2 text-sm font-medium text-foreground">
            {icon}
            {title}
          </div>
          <span className={cn(
            "px-2 py-0.5 rounded text-xs font-bold border",
            isPass ? "bg-success/10 text-success border-success/20" : "bg-destructive/10 text-destructive border-destructive/20"
          )}>
            {action}
          </span>
        </div>
        <p className="text-xs text-muted-foreground leading-relaxed">
          {reason}
        </p>
      </CardContent>
    </Card>
  );
}