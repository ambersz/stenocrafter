import "./style.css";
import type {
	EstimateInputData,
	EstimateInfo,
	ConflictInfo,
	FeatureStatsInfo,
} from "./EstimateInfo";
let wordlist: string[] = [];
function clearRegexError() {
	const parentNode = document.getElementById("error")!;
	parentNode.textContent = "";
}
function renderRegexError(line: number, source: string) {
	debugger;
	const parentNode = document.getElementById("error")!;
	parentNode.textContent = `Invalid Regex in line ${line}: ${source}`;
}
function renderEstimateLoading(
	target: "estimate" | "conflicts" | "feature stats"
) {
	const parentNode = document.getElementById(target)!;
	parentNode.replaceChildren(`Calculating theory ${target}...`);
}
function renderConflicts({ partitions }: ConflictInfo) {
	const conflictList: HTMLLIElement[] = [];
	let conflictCount = 0;
	for (const p of partitions) {
		conflictCount += p.length - 1;
		const li = document.createElement("li");
		const div = document.createElement("div");
		div.className = "conflicts";
		li.appendChild(div);
		for (const w of p) {
			const pre = document.createElement("code");
			pre.textContent = w;
			div.appendChild(pre);
		}
		conflictList.push(li);
	}
	const parentNode = document.getElementById("conflicts")!;
	const ul = document.createElement("ul");
	ul.textContent = "Conflicting partitions: ";
	ul.append(...conflictList);
	parentNode.replaceChildren(ul);
}
function renderEstimate({ estimatedKeys }: EstimateInfo) {
	const estimate = document.createElement("div");
	let estimateMessage = "";
	if (estimatedKeys) {
		if (estimatedKeys[0] !== estimatedKeys[1]) {
			estimateMessage = `Estimated ${estimatedKeys[1]} - ${estimatedKeys[0]} keys as XOR theory`;
		} else {
			estimateMessage = `Estimated ${estimatedKeys[0]} keys as XOR theory`;
		}
		estimate.textContent = estimateMessage;
	}
	const parentNode = document.getElementById("estimate")!;
	parentNode.replaceChildren(estimate);
}
let estimateWorker: Worker | undefined = undefined;
const REGEX_REGEX = /^\/(.*)\/([dgimsuvy]*)$/;
function validateRegex(): RegExp[] | void {
	console.log(1);
	debugger;
	const regexStrings = matchers.value.split("\n");
	let rgxs: RegExp[] = [];
	for (let g = 0; g < regexStrings.length; g++) {
		const rmatch = regexStrings[g].match(REGEX_REGEX);
		if (!rmatch) {
			// can't parse as a regex literal
			return renderRegexError(g + 1, regexStrings[g]);
		}
		const [_, source, flags] = rmatch;
		try {
			rgxs.push(new RegExp(source, flags));
		} catch {
			// break out now so we don't send invalid regex to the worker
			return renderRegexError(g + 1, regexStrings[g]);
		}
	}
	clearRegexError();
	return rgxs;
}
function updateEstimateInfo() {
	const matcherRegexGroups = validateRegex();
	if (!matcherRegexGroups) return;
	if (estimateWorker) {
		estimateWorker.terminate();
	} else {
		renderEstimateLoading("estimate");
	}
	estimateWorker = new Worker(new URL("estimateWorker.js", import.meta.url));

	estimateWorker.postMessage({
		matchers: matcherRegexGroups,
		wordlist: wordlist,
	} as EstimateInputData);

	estimateWorker.onmessage = (e) => {
		renderEstimate(e.data);
		estimateWorker?.terminate();
		estimateWorker = undefined;
	};
}
let conflictWorker: Worker | undefined = undefined;
function updateConflictInfo() {
	console.log(2);
	const matcherRegexGroups = validateRegex();
	if (!matcherRegexGroups) return;

	if (conflictWorker) {
		conflictWorker.terminate();
	} else {
		renderEstimateLoading("conflicts");
	}
	conflictWorker = new Worker(new URL("conflictWorker.js", import.meta.url));

	conflictWorker.postMessage({
		matchers: matcherRegexGroups,
		wordlist: wordlist,
	} as EstimateInputData);

	conflictWorker.onmessage = (e) => {
		renderConflicts(e.data);
		conflictWorker?.terminate();
		conflictWorker = undefined;
	};
}

function handleWordlistChange(newWordlist: string) {
	wordlist = Array.from(new Set(newWordlist.split(/\r?\n/)));
	stateChanged();
}
function onWordlistInputChange() {
	const reader = new FileReader();
	reader.onload = () => {
		if (reader.result) handleWordlistChange(reader.result as string);
	};
	reader.onerror = (e) => {
		console.log(e);
		debugger;
	};
	const file = importInput.files?.[0];
	if (file) reader.readAsText(file);
}
const importInput = document.querySelector<HTMLInputElement>("#import")!;
let featureStatsWorker: Worker | undefined = undefined;
function runFeatureStatsWorker() {
	const matcherRegexGroups = validateRegex();
	if (!matcherRegexGroups) return;

	if (featureStatsWorker) {
		featureStatsWorker.terminate();
	} else {
		renderEstimateLoading("feature stats");
	}
	featureStatsWorker = new Worker(
		new URL("featureStatsWorker.ts", import.meta.url)
	);

	featureStatsWorker.postMessage({
		matchers: matcherRegexGroups,
		wordlist: wordlist,
	} as EstimateInputData);

	featureStatsWorker.onmessage = (e) => {
		renderFeatureStats(e.data);
		featureStatsWorker?.terminate();
		featureStatsWorker = undefined;
	};
}
function renderFeatureStats({
	criticalConflictsResolved,
	mergeableWith,
}: FeatureStatsInfo) {
	const ol = document.createElement("ul");
	for (let i = 0; i < criticalConflictsResolved.length; i++) {}
}
function stateChanged() {
	console.log(3);
	localStorage.matchers = matchers.value;
	// run all workers
	updateConflictInfo();
	updateEstimateInfo();
	// runFeatureStatsWorker();
}
importInput.onchange = onWordlistInputChange;
let matchers = document.querySelector<HTMLTextAreaElement>("#matchers")!;
if (localStorage.matchers) {
	matchers.value = localStorage.matchers;
}
matchers.onchange = stateChanged;
if (importInput?.files?.length) onWordlistInputChange();
