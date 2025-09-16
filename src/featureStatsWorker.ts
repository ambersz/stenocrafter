import type { FeatureStatsInfo, EstimateInputData } from "./EstimateInfo";
onmessage = (e) => {
	const { matchers, wordlist }: EstimateInputData = e.data;
	postMessage(main(matchers, wordlist));
};
function main(matchers: RegExp[], wordlist: string[]): FeatureStatsInfo {
	wordlist.push("");
	let partitionsMap = new Map<bigint, string[]>();
	const words: [string, bigint][] = [];
	for (const w of wordlist) {
		let id: bigint = 0n;
		for (let i = 0; i < matchers.length; i++) {
			if (w.match(matchers[i])) {
				id |= 1n << BigInt(i);
			}
		}
		words.push([w, id]);
		if (partitionsMap.has(id)) {
			partitionsMap.get(id)?.push(w);
		} else {
			partitionsMap.set(id, [w]);
		}
	}
	// debugger;
	const partitions = Array.from(partitionsMap.values()).filter(
		(a) => a.length > 1
	);
	const baseConflicts = partitions.reduce((a, b) => a + b.length - 1, 0);
	const criticalConflictsResolved: number[] = [];
	for (let i = 0n; i < matchers.length; i++) {
		let partitionsMap = new Map<bigint, string[]>();
		for (let [w, id] of words) {
			id |= 1n << i;
			if (partitionsMap.has(id)) {
				partitionsMap.get(id)?.push(w);
			} else {
				partitionsMap.set(id, [w]);
			}
		}
		const partitions = Array.from(partitionsMap.values()).filter(
			(a) => a.length > 1
		);
		const netConflictsResolved =
			partitions.reduce((a, b) => a + b.length - 1, 0) - baseConflicts;
		if (netConflictsResolved < 0) {
			debugger;
		}
		criticalConflictsResolved.push(netConflictsResolved);
	}
	const mergeableWith: string[][] = [];
	for (let i = 0; i < matchers.length; i++) {
		for (let j = i + 1; j < matchers.length; j++) {
			const mask = (1n << BigInt(i)) | (1n << BigInt(j));
			let partitionsMap = new Map<bigint, [string, bigint][]>();
			for (let word of words) {
				let [_, id] = word;
				id |= mask;
				if (partitionsMap.has(id)) {
					partitionsMap.get(id)?.push(word);
				} else {
					partitionsMap.set(id, [word]);
				}
			}
			const partitions = Array.from(partitionsMap.values()).filter(
				(a) => a.length > 1
			);
			if (
				partitions.every((p) => {
					let target = 0n;
					if (
						!p.every(([_, id]) => {
							const cand = id & mask;
							if (!cand) return true;
							if (!target) {
								target = cand;
								return true;
							}
							return target === cand;
						})
					) {
						return false;
					}
					return true;
				})
			)
				mergeableWith.push([matchers[i].toString(), matchers[j].toString()]);
		}
	}
	return {
		criticalConflictsResolved,
		mergeableWith,
	};
}
