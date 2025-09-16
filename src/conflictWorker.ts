import type { ConflictInfo, EstimateInputData } from "./EstimateInfo";
onmessage = (e) => {
	const { matchers, wordlist }: EstimateInputData = e.data;
	postMessage(estimateKeys(matchers, wordlist));
};
function estimateKeys(
	matchers: RegExp[],
	wordlist: string[]
): ConflictInfo {
	wordlist.push("");
	let partitions: string[][] = [wordlist];
	while (matchers.length) {
		const match = matchers.pop()!;
		partitions = partitions.flatMap((p) => {
			const have = [];
			const nothave = [];
			for (const w of p) {
				if (w.match(match)) {
					have.push(w);
				} else {
					nothave.push(w);
				}
			}
			return [have, nothave].filter((a) => a.length > 1);
		});
	}
	partitions.sort((a, b) => b.length - a.length);
	return {
		partitions,
	};
}
