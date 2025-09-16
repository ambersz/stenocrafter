export type EstimateInfo = {
	estimatedKeys: [number, number]; // 5th percentile, 95th percentile
};
export type ConflictInfo = {
	partitions: string[][];
};
export type FeatureStatsInfo = {
	criticalConflictsResolved: number[];
	// minimalPairExample: [string, string][];
	// which pairs are mergable
	mergeableWith: string[][];
	// monte carlo shapley value conflicts reduced?
	// averageConflictsResolved: number[];
};
export type EstimateInputData = {
	matchers: RegExp[];
	wordlist: string[];
};
export type MergeInput = {
	target: RegExp;
	matchers: [string[], string[]];
	wordlist: string[];
};
