export type Player = 1 | 2;
export type Action = 'PASS' | 'TAKE';
export type AIStyle = 'RATIONAL' | 'COOPERATIVE' | 'GREEDY' | 'MIXED' | 'RISK_AVERSE';
export type GameMode = 'PvP' | 'PvAI' | 'AIvAI';

export interface GameConfig {
  numStages: number;
  mode: GameMode;
  p1IsAI: boolean;
  p2IsAI: boolean;
  p1AIStyle: AIStyle;
  p2AIStyle: AIStyle;
}

export interface GameState {
  stage: number; // 0 to numStages - 1
  currentPlayer: Player;
  isFinished: boolean;
  winner: Player | null; // null if reached end pass
  finalPayoffs: [number, number] | null;
  history: HistoryEntry[];
  takePayoffs: [number, number][]; // pre-calculated payoffs for taking at each stage
  finalPassPayoff: [number, number]; // payoff if both pass all the way
}

export interface HistoryEntry {
  stage: number;
  player: Player;
  action: Action;
  payoffsIfTaken: [number, number];
}

export function generatePayoffs(numStages: number): { takePayoffs: [number, number][], finalPassPayoff: [number, number] } {
  const payoffs: [number, number][] = [];
  let p1 = 2;
  let p2 = 0;
  for (let i = 0; i < numStages; i++) {
    payoffs.push([p1, p2]);
    if (i % 2 === 0) {
      // P1's turn just happened
      p1 -= 1;
      p2 += 3;
    } else {
      // P2's turn just happened
      p1 += 4;
      p2 -= 1;
    }
  }
  return { takePayoffs: payoffs, finalPassPayoff: [p1 + 2, p2 + 2] };
}

export function getExpectedPayoff(
  stage: number, 
  player: Player, 
  takePayoffs: [number, number][], 
  finalPassPayoff: [number, number],
  opponentPassProbability: number
): { expectedPass: number, takeNow: number } {
  const numStages = takePayoffs.length;
  const pIndex = player === 1 ? 0 : 1;
  
  const takeNow = takePayoffs[stage][pIndex];
  
  let expectedPass = 0;
  if (stage === numStages - 1) {
    expectedPass = finalPassPayoff[pIndex];
  } else {
    const oppTakePayoff = takePayoffs[stage + 1][pIndex];
    // If we pass, opponent might take or pass.
    // If opponent passes, we assume we will act optimally later, but for simplicity of this metric,
    // let's look one step ahead: EP = P(opp pass) * (payoff if we take at stage+2) + P(opp take) * (payoff if they take at stage+1)
    let payoffIfWeTakeNext = 0;
    if (stage + 2 < numStages) {
      payoffIfWeTakeNext = takePayoffs[stage + 2][pIndex];
    } else {
      payoffIfWeTakeNext = finalPassPayoff[pIndex];
    }
    
    expectedPass = (opponentPassProbability * payoffIfWeTakeNext) + ((1 - opponentPassProbability) * oppTakePayoff);
  }
  
  return { expectedPass, takeNow };
}

export function getAIAction(style: AIStyle, stage: number, player: Player, takePayoffs: [number, number][], finalPassPayoff: [number, number]): Action {
  const isLastStage = stage === takePayoffs.length - 1;
  
  switch (style) {
    case 'RATIONAL':
      // Subgame Perfect Nash Equilibrium (SPNE) dictates taking immediately.
      return 'TAKE';
    case 'GREEDY':
      // Takes immediately no matter what
      return 'TAKE';
    case 'COOPERATIVE':
      // Always passes unless it's the very last stage and passing gives less than taking.
      // But in our setup, finalPassPayoff is always better than taking at the last stage for both.
      return 'PASS';
    case 'RISK_AVERSE':
      // Uses minimax. Passing risks getting the payoff where opponent takes.
      // If opponent taking gives less than taking now, take now.
      if (isLastStage) return 'PASS'; // Usually final pass is better
      const pIndex = player === 1 ? 0 : 1;
      const takeNow = takePayoffs[stage][pIndex];
      const oppTakeNext = takePayoffs[stage + 1][pIndex];
      if (oppTakeNext < takeNow) return 'TAKE';
      return 'PASS';
    case 'MIXED':
      // Randomly pass or take, with bias towards passing early on
      const passProb = Math.max(0.1, 0.8 - (stage * 0.1));
      return Math.random() < passProb ? 'PASS' : 'TAKE';
    default:
      return 'TAKE';
  }
}

export function generateRecommendation(
  stage: number, 
  player: Player, 
  takePayoffs: [number, number][], 
  finalPassPayoff: [number, number]
) {
  const pIndex = player === 1 ? 0 : 1;
  const takeNow = takePayoffs[stage][pIndex];
  
  const isLastStage = stage === takePayoffs.length - 1;
  const passOutcome = isLastStage ? finalPassPayoff[pIndex] : takePayoffs[stage+1][pIndex];
  
  const spneRecommend = "TAKE";
  const spneReason = "Backward Induction (SPNE) assumes a fully rational opponent will take at their next opportunity to maximize their own payoff, leaving you with less. Therefore, it recommends taking now.";

  // Assume a neutral 50/50 opponent for Expected Value
  const ep = getExpectedPayoff(stage, player, takePayoffs, finalPassPayoff, 0.5);
  let evRecommend = ep.expectedPass > ep.takeNow ? "PASS" : "TAKE";
  let evReason = `If you believe there is a 50% chance the opponent will cooperate and pass on their next turn, passing gives an expected payoff of ${ep.expectedPass.toFixed(1)}, compared to ${ep.takeNow} for taking now.`;

  let minimaxRecommend = "TAKE";
  let minimaxReason = `Minimax minimizes your worst-case scenario. Passing risks the opponent taking next turn, leaving you with ${isLastStage ? 'N/A' : takePayoffs[stage+1][pIndex]}. Taking guarantees ${takeNow}.`;
  
  if (isLastStage && finalPassPayoff[pIndex] > takeNow) {
     minimaxRecommend = "PASS";
     minimaxReason = `This is the final stage. Passing guarantees ${finalPassPayoff[pIndex]}, which is better than taking (${takeNow}).`;
     evRecommend = "PASS";
     evReason = `Passing guarantees a higher payout of ${finalPassPayoff[pIndex]}.`;
  }

  return {
    spne: { action: spneRecommend, reason: spneReason },
    ev: { action: evRecommend, reason: evReason, expectedPass: ep.expectedPass, takeNow: ep.takeNow },
    minimax: { action: minimaxRecommend, reason: minimaxReason }
  };
}