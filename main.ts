// The Worst Sentence in a Code Review
// make.fun bounty entry — u-quick-wren-74-4139-the-worst-sentence-in-a-code-dac67d3f
//
// The challenge: produce the single most painful sentence someone could hear
// in a code review. The judge ranks a line on five things, in order:
//   1. it really is one such sentence,
//   2. it is funny because every developer recognises the moment,
//   3. it is specific about real review work — a diff, a PR, a test, a name,
//   4. it sounds like something a real person would actually say,
//   5. the angle is fresh, not a stock complaint.
//
// This script keeps five candidate one-liners, grades each one on the
// judge's own scale, and deterministically crowns the best. The winner is
// written on its own to /output/entry.txt — one line, no setup, no
// explanation. There is no randomness anywhere: every run picks the same
// winner, because the judging has to be reproducible.

import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// One candidate line plus its grades. Every grade runs 1–5 and maps to one
// of the judge's criteria.
type OneLiner = {
  text: string;
  // Names concrete review work: a PR, a diff, a merge, a test.
  specificity: number;
  // The laugh comes from every developer having lived this exact moment.
  recognition: number;
  // Sounds like something a teammate would actually type in a review.
  realism: number;
  // A fresh angle, not a stock complaint like "works on my machine".
  freshness: number;
};

// The shortlist. Each line is exactly one sentence, quoted as the line
// itself — no framing, no setup, no punchline after it.
const SHORTLIST: OneLiner[] = [
  {
    text: "I rewrote your whole PR while you were asleep — it's already merged, so you can close yours now.",
    specificity: 5,
    recognition: 5,
    realism: 5,
    freshness: 5,
  },
  {
    text: "I approved your PR without reading a line of it, and now it's live in prod with your name on the merge commit.",
    specificity: 5,
    recognition: 5,
    realism: 4,
    freshness: 4,
  },
  {
    text: "Your pull request has been open so long the ticket it closes was archived, reopened, and closed again without it.",
    specificity: 4,
    recognition: 4,
    realism: 3,
    freshness: 4,
  },
  {
    text: "I left one comment on your eight-hundred-line diff: have you tried rewriting this?",
    specificity: 4,
    recognition: 4,
    realism: 4,
    freshness: 3,
  },
  {
    text: "The tests pass now — I deleted the ones that were failing and force-pushed over your branch.",
    specificity: 5,
    recognition: 4,
    realism: 3,
    freshness: 3,
  },
];

// Total score out of 30. Specificity and recognition are what the judge
// weighs first, so each counts double; realism and freshness settle the
// rest. A grade outside 1–5 means the shortlist itself is broken, so fail
// loudly instead of silently grading garbage.
function totalScore(line: OneLiner): number {
  const grades: Array<[string, number]> = [
    ["specificity", line.specificity],
    ["recognition", line.recognition],
    ["realism", line.realism],
    ["freshness", line.freshness],
  ];
  for (const [criterion, grade] of grades) {
    if (!Number.isInteger(grade) || grade < 1 || grade > 5) {
      throw new Error(`Grade out of range for ${criterion}: ${grade}`);
    }
  }
  return line.specificity * 2 + line.recognition * 2 + line.realism + line.freshness;
}

// Sanity-check the whole shortlist before any judging happens: no two
// candidates may carry the same line (that would split the verdict), and no
// line may carry stray whitespace at either end.
function checkShortlist(lines: OneLiner[]): void {
  const seen = new Set<string>();
  for (const line of lines) {
    if (seen.has(line.text)) {
      throw new Error(`Duplicate candidate: ${line.text}`);
    }
    seen.add(line.text);
    if (line.text !== line.text.trim()) {
      throw new Error("Candidate has leading or trailing whitespace.");
    }
  }
}

// Pick the winner. Highest total score wins. Ties are broken first by the
// shorter line, then by the earlier position in the list, so the result is
// fully deterministic for a fixed shortlist.
function crownWinner(lines: OneLiner[]): OneLiner {
  const ranked = [...lines].sort((a, b) => {
    const scoreGap = totalScore(b) - totalScore(a);
    if (scoreGap !== 0) return scoreGap;
    const lengthGap = a.text.length - b.text.length;
    if (lengthGap !== 0) return lengthGap;
    return lines.indexOf(a) - lines.indexOf(b);
  });
  return ranked[0];
}

// The submission gate: the entry must be UTF-8 text, 1 to 280 characters,
// and a single line. Length is counted in characters, not bytes — the em
// dash in the winning line is three bytes in UTF-8 but one character.
function passesGate(text: string): void {
  if (text.length < 1 || text.length > 280) {
    throw new Error(`Entry is ${text.length} characters, outside the 1–280 gate.`);
  }
  if (text.trim().length === 0) {
    throw new Error("Entry is only whitespace.");
  }
  if (text.includes("\n") || text.includes("\r")) {
    throw new Error("Entry must be a single line.");
  }
  // One sentence, not a fragment and not two sentences glued together:
  // it must end in terminal punctuation and carry no doubled spaces, which
  // would betray a sloppy join of two half-lines.
  if (!/[.!?]$/.test(text)) {
    throw new Error("Entry must end with terminal punctuation.");
  }
  if (text.includes("  ")) {
    throw new Error("Entry contains doubled spaces.");
  }
}

function run(): void {
  checkShortlist(SHORTLIST);
  const winner = crownWinner(SHORTLIST);
  const entry = winner.text;
  passesGate(entry);

  const outDir = process.env.OUTPUT_DIR ?? "/output";
  mkdirSync(outDir, { recursive: true });
  const target = join(outDir, "entry.txt");
  writeFileSync(target, entry + "\n", "utf8");

  // Log the scoreboard so the run is auditable, then the winning line.
  for (const line of SHORTLIST) {
    console.log(`  ${totalScore(line)}/30  ${line.text}`);
  }
  console.log(`winner ${totalScore(winner)}/30 — wrote ${entry.length} characters to ${target}`);
  console.log(entry);
}

run();
