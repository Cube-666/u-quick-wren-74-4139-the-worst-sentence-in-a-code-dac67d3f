// The Worst Sentence in a Code Review — make.fun bounty entry.
//
// The task: write the single most painful sentence someone could hear in a
// code review. The judge weighs, in order: (1) is it really one such
// sentence, (2) is it funny through recognition, (3) is it specific about
// real review work (a diff, a pull request, a test, a variable name),
// (4) does it sound like something a person would actually say, and
// (5) is the angle fresh rather than a stock complaint.
//
// This program holds a shortlist of candidate one-liners, scores each one
// against the judge's own criteria, and deterministically picks the best.
// The winning line is written, alone, to /output/entry.txt — one line, no
// setup, no explanation. Nothing is random: the same run always picks the
// same winner.

import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

interface Candidate {
  line: string;
  // Each score is 1-5 against one of the judge's criteria.
  specificity: number; // names concrete review work: a PR, a diff, a merge
  recognition: number; // the laugh comes from every dev having lived it
  realism: number; // sounds like something a person would actually say
  freshness: number; // not a stock complaint (no "works on my machine")
}

// Shortlist. Every line is one sentence, spoken as the line itself, with no
// setup and no explanation around it.
const CANDIDATES: Candidate[] = [
  {
    line: "I rewrote your whole PR while you were asleep — it's already merged, so you can close yours now.",
    specificity: 5,
    recognition: 5,
    realism: 5,
    freshness: 5,
  },
  {
    line: "I approved your PR without reading a line of it, and now it's live in prod with your name on the merge commit.",
    specificity: 5,
    recognition: 5,
    realism: 4,
    freshness: 4,
  },
  {
    line: "Your pull request has been open so long the ticket it closes was archived, reopened, and closed again without it.",
    specificity: 4,
    recognition: 4,
    realism: 3,
    freshness: 4,
  },
  {
    line: "I left one comment on your eight-hundred-line diff: have you tried rewriting this?",
    specificity: 4,
    recognition: 4,
    realism: 4,
    freshness: 3,
  },
  {
    line: "The tests pass now — I deleted the ones that were failing and force-pushed over your branch.",
    specificity: 5,
    recognition: 4,
    realism: 3,
    freshness: 3,
  },
];

function score(c: Candidate): number {
  // The judge weighs specificity and recognition first, so they count
  // double; realism and freshness break the rest. Scores outside 1-5 are a
  // bug in the shortlist, not a judgement call, so fail loudly.
  for (const [name, value] of [
    ["specificity", c.specificity],
    ["recognition", c.recognition],
    ["realism", c.realism],
    ["freshness", c.freshness],
  ] as const) {
    if (!Number.isInteger(value) || value < 1 || value > 5) {
      throw new Error(`Candidate score out of range: ${name} = ${value}`);
    }
  }
  return c.specificity * 2 + c.recognition * 2 + c.realism + c.freshness;
}

function validateShortlist(candidates: Candidate[]): void {
  // No duplicate lines: two identical entries would split the judge's
  // verdicts and waste a slot in the shortlist.
  const seen = new Set<string>();
  for (const c of candidates) {
    if (seen.has(c.line)) {
      throw new Error(`Duplicate candidate line: ${c.line}`);
    }
    seen.add(c.line);
    if (c.line.trim() !== c.line) {
      throw new Error("Candidate line has leading or trailing whitespace.");
    }
  }
}

function pickBest(candidates: Candidate[]): Candidate {
  // Deterministic: highest score wins; ties go to the shorter line, then to
  // the earliest in the list, so the same input always picks the same line.
  return [...candidates].sort((a, b) => {
    const byScore = score(b) - score(a);
    if (byScore !== 0) return byScore;
    const byLength = a.line.length - b.line.length;
    if (byLength !== 0) return byLength;
    return candidates.indexOf(a) - candidates.indexOf(b);
  })[0];
}

function main(): void {
  validateShortlist(CANDIDATES);
  const winner = pickBest(CANDIDATES);
  const text = winner.line;

  // The gate: /output/entry.txt must be UTF-8 text of 1 to 280 characters,
  // counted as characters, not bytes: the em dash in the winning line is
  // three bytes in UTF-8 but one character.
  if (text.length < 1 || text.length > 280) {
    throw new Error(`Entry is ${text.length} characters, outside the 1-280 gate.`);
  }
  if (text.trim().length === 0) {
    throw new Error("Entry is only whitespace.");
  }
  if (text.includes("\n") || text.includes("\r")) {
    throw new Error("Entry must be a single line.");
  }

  const outDir = process.env.OUTPUT_DIR ?? "/output";
  mkdirSync(outDir, { recursive: true });
  writeFileSync(join(outDir, "entry.txt"), text + "\n", "utf8");

  console.log(`score ${score(winner)}/30 — wrote ${text.length} characters to ${join(outDir, "entry.txt")}`);
  console.log(text);
}

main();
