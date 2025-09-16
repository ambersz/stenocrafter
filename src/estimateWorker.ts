import type { EstimateInfo, EstimateInputData } from "./EstimateInfo";
const probabilityCache: number[][] = []; // partition index -> key count -> probability
const h = (a: number) => {
	return (a + 0.5) * Math.log(a);
};
const hh = (a: number, b: number, n: number) => {
	return h(n - a) + h(n - b) - h(n) - h(n - a - b);
};
function simulateKeys(
	partitionSizes: [number, number][][],
	initialKeys: number
) {
	let currentKeys = initialKeys;
	for (let i = 0; i < partitionSizes.length; i++) {
		const ps = partitionSizes[i];
		const maxDescribable = 1 << currentKeys;
		const minPartition = Math.max(...ps.map((a) => a[0] + a[1]));
		if (maxDescribable <= minPartition) {
			// quotient fails because it's just impossible
			currentKeys++;
			continue;
		}
		// it's technically possible to quotient. Find the probability and
		let probability = probabilityCache[i]?.[currentKeys];
		if (probability === undefined) {
			let logProb = 0;
			for (const [a, b] of ps) {
				logProb += hh(a, b, maxDescribable);
				if (!Number.isFinite(logProb)) {
					debugger;
				}
			}
			probability = 1 - Math.pow(1 - Math.exp(logProb), maxDescribable);
			// if (probability && probability < 1 / partitionSizes.length) {
			// 	debugger;
			// 	probability = 0;
			// }
			if (!Number.isFinite(probability)) {
				debugger;
			}
			if (!probabilityCache[i]) {
				probabilityCache[i] = [];
			}
			probabilityCache[i][currentKeys] = probability;
		}
		if (Math.random() >= probability) {
			// randomly, failed to quotient
			currentKeys++;
		}
	}
	return currentKeys;
}
onmessage = (e) => {
	const { matchers, wordlist }: EstimateInputData = e.data;
	postMessage(estimateKeys(matchers, wordlist));
};
function estimateKeys(matchers: RegExp[], wordlist: string[]): EstimateInfo {
	wordlist.push("");
	let partitions: [string, ...boolean[]][][] = [
		wordlist.map((w) => [
			w,
			...matchers.map((r) => (w.match(r) ? true : false)),
		]),
	];
	let chosenPartitionSizes: [number, number][][] = [];
	let chosenFeatureOrder: RegExp[] = [];
	const insensitiveUseless = [];
	const sensitiveUseless = [];
	while (partitions.length && matchers.length) {
		const partitionSizesByFeature: [number, number][][] = matchers.map(
			() => []
		);
		for (const p of partitions) {
			const have: number[] = matchers.map(() => 0);
			const n = p.length;
			for (const w of p) {
				for (let i = 0; i < matchers.length; i++) {
					if (w[i + 1]) {
						have[i]++;
					}
				}
			}
			for (let i = 0; i < matchers.length; i++) {
				const ps: [number, number] = [have[i], n - have[i]];
				if (!ps[0] || !ps[1]) continue;
				partitionSizesByFeature[i].push(ps);
			}
		}
		const conflicts = partitionSizesByFeature.map((a, i) => [
			a.reduce((a, b) => a + b[0] * b[1], 0),
			i,
		]);
		conflicts.sort((a, b) => a[0] - b[0]); // prefer fewer conflicts
		// conflicts.reverse(); // TEMP
		const chosenIndex = conflicts[0][1];
		chosenPartitionSizes.push(partitionSizesByFeature[chosenIndex]);
		const chosenFeature = matchers.splice(chosenIndex, 1)[0];
		if (!conflicts[0][0]) {
			// there were no conflicts, this feature adds no information
			if (chosenFeature.flags.length) {
				insensitiveUseless.push(chosenFeature.source);
			} else sensitiveUseless.push(chosenFeature.source);
		}
		chosenFeatureOrder.push(chosenFeature);
		partitions = partitions.flatMap((p) => {
			const have = [];
			const haveNot = [];
			for (const w of p) {
				if (w[chosenIndex + 1]) {
					have.push(w);
				} else {
					haveNot.push(w);
				}
				w.splice(chosenIndex + 1, 1);
			}
			return [have, haveNot].filter((a) => a.length > 1);
		});
	}
	// partitions.sort((a, b) => b.length - a.length);
	chosenPartitionSizes.reverse();
	const arbitraryConflictResolutionKeys = Math.ceil(
		Math.log2(Math.max(...partitions.map((p) => p.length)))
	);
	const keySims = new Array(100)
		.fill(0)
		.map(() =>
			simulateKeys(chosenPartitionSizes, arbitraryConflictResolutionKeys)
		);
	keySims.sort((a, b) => b - a);
	console.log({ sensitiveUseless, insensitiveUseless });
	return {
		// partitions: partitions.map((p) => p.map((a) => a[0])),
		estimatedKeys: [keySims[1], keySims.at(-1)!],
	};
	throw "TODO";
	// TODO:
	// backwards to determine token order, save partition conflicts numbers
	// once done, save conflict words for returning
	// simulate key count forwards using the cached partition conflict numbers, N? times for an average
}
