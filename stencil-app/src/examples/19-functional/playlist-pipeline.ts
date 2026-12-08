// Example for lesson 19: Functional programming techniques
// Building a music playlist screen from small pure functions.

export interface Track {
  id: number;
  title: string;
  seconds: number;
  liked: boolean;
  genres: readonly string[];
}

// HIGHER-ORDER FUNCTION: takes a function, or returns one.
export const longerThan = (seconds: number) => (t: Track): boolean => t.seconds > seconds;
// tracks.filter(longerThan(180))

// ONE-PASS REDUCE instead of loops and counters.
// Each step returns a NEW accumulator, so there is nothing to forget to reset.
export function stats(tracks: readonly Track[]) {
  return tracks.reduce(
    (acc, t) => ({
      count: acc.count + 1,
      totalSeconds: acc.totalSeconds + t.seconds,
      liked: acc.liked + (t.liked ? 1 : 0),
    }),
    { count: 0, totalSeconds: 0, liked: 0 },
  );
}
// The loop version needs three `let` counters and is easy to get subtly wrong:
//   let count = 0, total = 0, liked = 0; for (const t of tracks) { count++; total += t.seconds; if (t.liked) liked++; }

// NESTED IMMUTABLE UPDATE: copy every level on the path to the change.
export function addGenre(tracks: readonly Track[], id: number, genre: string): Track[] {
  return tracks.map(t =>                       // new array
    t.id === id
      ? { ...t, genres: [...t.genres, genre] }  // new track, new genres array
      : t,                                       // unchanged tracks are reused
  );
}
// `readonly Track[]` and `readonly string[]` make push/sort a COMPILE error.
// Object.freeze(obj) makes mutation a RUN-TIME error (in strict mode), but only one level deep.

// COMPOSITION
export const pipe =
  <T>(...fns: Array<(x: T) => T>) =>
  (x: T): T =>
    fns.reduce((acc, fn) => fn(acc), x);

// CURRIED STEPS: settings first, data last, so they slot into a pipe.
export const onlyLiked = (tracks: readonly Track[]) => tracks.filter(t => t.liked);
export const sortBy = (key: 'title' | 'seconds') => (tracks: readonly Track[]) =>
  [...tracks].sort((a, b) => (key === 'title' ? a.title.localeCompare(b.title) : a.seconds - b.seconds));
export const take = (n: number) => (tracks: readonly Track[]) => tracks.slice(0, n);

// The screen's logic reads top to bottom, and every step can be tested on its own.
export const shortlist = pipe<readonly Track[]>(onlyLiked, sortBy('seconds'), take(10));

// PARTIAL APPLICATION: fix some arguments now, the rest later.
const formatDuration = (separator: string, seconds: number) => `${Math.floor(seconds / 60)}${separator}${String(seconds % 60).padStart(2, '0')}`;
export const clock = (seconds: number) => formatDuration(':', seconds); // clock(185) -> '3:05'

// PURE CORE, IMPURE EDGES
// shuffle() needs randomness. Instead of calling Math.random() inside, take it as an argument.
export function shuffle<T>(items: readonly T[], random: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
// In the app:   shuffle(tracks, Math.random)
// In a test:    shuffle([1, 2, 3], () => 0)  -> always the same order, so you can assert on it
// (The loop mutates `copy`, but copy is a new local array, so the function is still pure.)
