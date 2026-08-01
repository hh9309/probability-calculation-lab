export type LabTab = "classical" | "conditional" | "distributions" | "cdfpdf" | "aiinsight";

export interface DiceStats {
  rolls: number[];
  counts: Record<number, number>;
  empiricalProbabilities: Record<number, number>;
  totalRolls: number;
}

export interface CardStats {
  cardsDrawn: { rank: string; suit: string; color: "red" | "black" }[];
  drawnCount: Record<string, number>; // suitability or faces counters
  suitCounts: { Hearts: number; Diamonds: number; Clubs: number; Spades: number };
  totalDrawn: number;
}

export interface RandomWalkPath {
  steps: number[];
  finalPosition: number;
}

export interface BayesScenario {
  prevalence: number;      // P(Disease)
  sensitivity: number;     // P(Positive | Disease)
  falsePositive: number;   // P(Positive | Healthy)
}

export interface ProbabilityDistribution {
  id: string;
  name: string;
  type: "discrete" | "continuous";
  formula: string;
  parameters: {
    name: string;
    label: string;
    min: number;
    max: number;
    step: number;
    defaultValue: number;
  }[];
}
