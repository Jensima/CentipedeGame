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
  penalties: [number, number];
  history: HistoryEntry[];
  takePayoffs: [number, number][]; // pre-calculated payoffs for taking at each stage
  finalPassPayoff: [number, number]; // payoff if both pass all the way
}

export interface HistoryEntry {
  stage: number;
  player: Player;
  action: Action;
  payoffsIfTaken: [number, number];
  penalty?: number;
}

export const EARLY_TAKE_PENALTY = 2;
export const PENALTY_TURNS = 2;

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

export function applyPenalties(payoffs: [number, number], penalties: [number, number]): [number, number] {
  return [payoffs[0] - penalties[0], payoffs[1] - penalties[1]];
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
  finalPassPayoff: [number, number],
  penalties: [number, number] = [0, 0]
) {
  const pIndex = player === 1 ? 0 : 1;
  const takeNow = applyPenalties(takePayoffs[stage], penalties)[pIndex];
  
  const isLastStage = stage === takePayoffs.length - 1;
  const isPenaltyStage = stage < PENALTY_TURNS;
  const adjustedFinalPass = applyPenalties(finalPassPayoff, penalties);
  const passOutcome = isLastStage ? adjustedFinalPass[pIndex] : applyPenalties(takePayoffs[stage + 1], penalties)[pIndex];
  const futureBest = Math.max(passOutcome, adjustedFinalPass[pIndex]);
  const stageNumber = stage + 1;
  
  let primaryAction: Action = "PASS";
  let primaryReason = "";
  let spneRecommend: Action = "PASS";
  let spneReason = "";

  if (isPenaltyStage) {
    primaryAction = "PASS";
    primaryReason = `Stage ${stageNumber} is protected. If Player ${player} chooses Take now, the game will not end; Player ${player} receives a ${EARLY_TAKE_PENALTY}-point penalty and the game moves on. Use the Nash-equilibrium strategy here: Pass and keep your payoff position clean.`;
    spneReason = `With the penalty rule, backward induction starts after the first two protected turns. Since Take is punished here, the equilibrium move at Stage ${stageNumber} is Pass.`;
  } else if (isLastStage) {
    primaryAction = adjustedFinalPass[pIndex] >= takeNow ? "PASS" : "TAKE";
    primaryReason = primaryAction === "PASS"
      ? `This is the final decision. The Nash-style move is to Pass because mutual pass gives Player ${player} ${adjustedFinalPass[pIndex]}, which is better than taking ${takeNow}.`
      : `This is the final decision. Take is stronger because it gives Player ${player} ${takeNow}, while passing gives ${adjustedFinalPass[pIndex]}.`;
    spneRecommend = primaryAction;
    spneReason = `Backward induction checks the final node directly: choose the action with the higher payoff for Player ${player}.`;
  } else {
    primaryAction = futureBest >= takeNow ? "PASS" : "TAKE";
    primaryReason = primaryAction === "PASS"
      ? `Use the Nash-equilibrium path: Pass now. If rational play continues, the future payoff path is better for Player ${player} than taking ${takeNow} immediately.`
      : `Use the Nash-equilibrium path: Take now. Waiting gives Player ${player} a weaker guaranteed position than taking ${takeNow}.`;
    spneRecommend = primaryAction;
    spneReason = `Backward induction compares taking now against the best payoff available after passing. For Player ${player}, taking gives ${takeNow}; continuing can lead toward ${futureBest}.`;
  }

  const ep = getExpectedPayoff(stage, player, takePayoffs, finalPassPayoff, 0.5);
  let evRecommend: Action = ep.expectedPass > ep.takeNow ? "PASS" : "TAKE";
  let evReason = `With a 50/50 belief about the next player, passing has expected value ${ep.expectedPass.toFixed(1)} while taking now is worth ${ep.takeNow}.`;

  let minimaxRecommend: Action = "TAKE";
  let minimaxReason = `Minimax protects against the worst case. Passing could let the other player take next, leaving Player ${player} with ${isLastStage ? adjustedFinalPass[pIndex] : passOutcome}; taking later/now guarantees ${takeNow}.`;
  
  if (isPenaltyStage) {
     evRecommend = "PASS";
     evReason = `Taking is not a real ending move during Stage ${stageNumber}; it creates a ${EARLY_TAKE_PENALTY}-point penalty. Passing keeps Player ${player} on the main payoff path.`;
     minimaxRecommend = "PASS";
     minimaxReason = `The worst case from taking now is self-inflicted: Player ${player} loses ${EARLY_TAKE_PENALTY} points and still gives the other player the next move. Pass avoids that risk.`;
  } else if (isLastStage && adjustedFinalPass[pIndex] > takeNow) {
     minimaxRecommend = "PASS";
     minimaxReason = `This is the final stage. Passing guarantees ${adjustedFinalPass[pIndex]}, which is better than taking ${takeNow}.`;
     evRecommend = "PASS";
     evReason = `There is no next opponent decision if you pass at the final stage. Passing directly gives Player ${player} ${adjustedFinalPass[pIndex]}.`;
  }

  return {
    primary: { action: primaryAction, reason: primaryReason },
    spne: { action: spneRecommend, reason: spneReason },
    ev: { action: evRecommend, reason: evReason, expectedPass: ep.expectedPass, takeNow: ep.takeNow },
    minimax: { action: minimaxRecommend, reason: minimaxReason }
  };
}