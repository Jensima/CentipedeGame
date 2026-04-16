import { GameConfig, AIStyle } from '@/lib/game-logic';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Slider } from '@/components/ui/slider';
import { Settings2, Users, User, Bot } from 'lucide-react';

interface SetupPanelProps {
  config: GameConfig;
  updateConfig: (config: Partial<GameConfig>) => void;
  disabled: boolean;
}

export function SetupPanel({ config, updateConfig, disabled }: SetupPanelProps) {
  return (
    <Card className="bg-card/40 border-muted backdrop-blur-sm">
      <CardHeader className="pb-4">
        <CardTitle className="text-lg flex items-center gap-2">
          <Settings2 className="w-5 h-5" />
          Scenario Config
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        
        {/* Mode Selection */}
        <div className="space-y-3">
          <Label className="text-muted-foreground text-xs uppercase tracking-wider">Match Mode</Label>
          <RadioGroup 
            disabled={disabled}
            value={config.mode} 
            onValueChange={(val: any) => updateConfig({ mode: val })}
            className="flex flex-col space-y-2"
          >
            <div className="flex items-center space-x-2 bg-background/50 p-2 rounded-md border border-border/50">
              <RadioGroupItem value="PvP" id="mode-pvp" />
              <Label htmlFor="mode-pvp" className="flex items-center gap-2 cursor-pointer flex-1">
                <Users className="w-4 h-4 text-primary" /> Human vs Human
              </Label>
            </div>
            <div className="flex items-center space-x-2 bg-background/50 p-2 rounded-md border border-border/50">
              <RadioGroupItem value="PvAI" id="mode-pvai" />
              <Label htmlFor="mode-pvai" className="flex items-center gap-2 cursor-pointer flex-1">
                <User className="w-4 h-4 text-primary" /> Human vs <Bot className="w-4 h-4 text-warning" /> AI
              </Label>
            </div>
            <div className="flex items-center space-x-2 bg-background/50 p-2 rounded-md border border-border/50">
              <RadioGroupItem value="AIvAI" id="mode-aivai" />
              <Label htmlFor="mode-aivai" className="flex items-center gap-2 cursor-pointer flex-1">
                <Bot className="w-4 h-4 text-primary" /> AI vs <Bot className="w-4 h-4 text-warning" /> AI
              </Label>
            </div>
          </RadioGroup>
        </div>

        {/* Stages Slider */}
        <div className="space-y-3">
          <div className="flex justify-between">
             <Label className="text-muted-foreground text-xs uppercase tracking-wider">Number of Stages</Label>
             <span className="text-xs font-mono bg-muted px-1.5 rounded">{config.numStages}</span>
          </div>
          <Slider 
            disabled={disabled}
            value={[config.numStages]} 
            min={4} 
            max={12} 
            step={2}
            onValueChange={(val) => updateConfig({ numStages: val[0] })}
            className="py-2"
          />
        </div>

        {/* AI Styles Configuration */}
        {config.mode !== 'PvP' && (
          <div className="space-y-3 pt-2 border-t border-border/50">
            <Label className="text-muted-foreground text-xs uppercase tracking-wider">AI Behavior Profiles</Label>
            
            {config.mode === 'AIvAI' && (
              <div className="space-y-2">
                <Label className="text-xs text-primary">Player 1 AI</Label>
                <Select disabled={disabled} value={config.p1AIStyle} onValueChange={(val: AIStyle) => updateConfig({ p1AIStyle: val })}>
                  <SelectTrigger className="bg-background">
                    <SelectValue placeholder="Select style" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="RATIONAL">Rational (SPNE)</SelectItem>
                    <SelectItem value="COOPERATIVE">Cooperative</SelectItem>
                    <SelectItem value="GREEDY">Greedy</SelectItem>
                    <SelectItem value="RISK_AVERSE">Risk Averse (Minimax)</SelectItem>
                    <SelectItem value="MIXED">Mixed / Unpredictable</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className="space-y-2">
               <Label className="text-xs text-warning">Player 2 AI</Label>
               <Select disabled={disabled} value={config.p2AIStyle} onValueChange={(val: AIStyle) => updateConfig({ p2AIStyle: val })}>
                <SelectTrigger className="bg-background">
                  <SelectValue placeholder="Select style" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="RATIONAL">Rational (SPNE)</SelectItem>
                  <SelectItem value="COOPERATIVE">Cooperative</SelectItem>
                  <SelectItem value="GREEDY">Greedy</SelectItem>
                  <SelectItem value="RISK_AVERSE">Risk Averse (Minimax)</SelectItem>
                  <SelectItem value="MIXED">Mixed / Unpredictable</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}