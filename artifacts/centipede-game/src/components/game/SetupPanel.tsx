import { GameConfig } from '@/lib/game-logic';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Settings2, Users, Lock } from 'lucide-react';

interface SetupPanelProps {
  config: GameConfig;
  updateConfig: (config: Partial<GameConfig>) => void;
  disabled: boolean;
}

export function SetupPanel({ config }: SetupPanelProps) {
  return (
    <Card className="bg-card/40 border-muted backdrop-blur-sm">
      <CardHeader className="pb-4">
        <CardTitle className="text-lg flex items-center gap-2">
          <Settings2 className="w-5 h-5" />
          Scenario Config
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="space-y-3">
          <Label className="text-muted-foreground text-xs uppercase tracking-wider">Match Mode</Label>
          <div className="flex items-center gap-2 bg-background/50 p-3 rounded-md border border-primary/30">
            <Users className="w-4 h-4 text-primary" />
            <span className="text-sm font-medium">Human vs Human</span>
            <Lock className="w-3.5 h-3.5 text-muted-foreground ml-auto" />
          </div>
        </div>

        <div className="space-y-3">
          <div className="flex justify-between">
            <Label className="text-muted-foreground text-xs uppercase tracking-wider">Number of Stages</Label>
            <span className="text-xs font-mono bg-muted px-1.5 rounded">4</span>
          </div>
          <div className="rounded-md border border-border/60 bg-background/50 p-3 text-sm text-muted-foreground">
            The match is fixed to four decision stages. Taking on stages 1 or 2 creates a penalty and play continues. From stage 3 onward, Take can end the game. If both players keep passing through stage 4, the game ends with the final mutual-pass payoff.
          </div>
        </div>
      </CardContent>
    </Card>
  );
}