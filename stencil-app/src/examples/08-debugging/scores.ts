// Example for lesson 8: Debugging. A worked bug hunt, written out step by step.

// BUG REPORT: "The leaderboard shows 10 above 9, and after viewing it,
//              the scores page is in a different order too."

// ---- The buggy code ---------------------------------------------------------
export function leaderboardBuggy(scores: number[]): number[] {
  return scores.sort();
}

// ---- Step 1: Reproduce ------------------------------------------------------
//   const scores = [10, 9, 100];
//   leaderboardBuggy(scores);   // [10, 100, 9]   expected [100, 10, 9]
//   scores;                     // [10, 100, 9]   the ORIGINAL changed too!
// Two symptoms. Write both down before touching code.

// ---- Step 2: Narrow down ----------------------------------------------------
// Log the input and output of each step:
//   console.log('before', [...scores]);
//   const result = leaderboardBuggy(scores);
//   console.log('after', result, 'original', scores);
// The value is already wrong right after .sort(), so the bug is on that line.

// ---- Step 3: Root cause (read the docs for Array.prototype.sort) -------------
// a) With no comparator, sort converts values to STRINGS: "10" < "100" < "9".
// b) sort works IN PLACE: it reorders the array you call it on and returns it.
//    So the caller's array changes too: that explains symptom 2.

// ---- Step 4: Fix and verify -------------------------------------------------
export function leaderboard(scores: number[]): number[] {
  // Copy first so the caller's array is untouched, then compare as numbers.
  // A comparator returns: negative = a first, positive = b first, 0 = keep.
  // b - a sorts highest first; a - b would sort lowest first.
  return [...scores].sort((a, b) => b - a);
}
//   leaderboard([10, 9, 100]);  // [100, 10, 9], and the input is unchanged.
// Re-run the reproduction steps, and check other callers of the function still work.
