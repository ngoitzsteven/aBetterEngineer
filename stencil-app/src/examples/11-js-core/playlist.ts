// Example for lesson 11: JavaScript core
// Four traps in plain JavaScript, shown in a music playlist. Each has the bug and the fix side by side.

export interface Song {
  id: number;
  title: string;
  rating: number; // 0 to 5, and 0 is a valid rating
  artists: string[];
}

export const songs: Song[] = [
  { id: 1, title: 'Blue', rating: 0, artists: ['Ana'] },
  { id: 2, title: 'Red', rating: 4, artists: ['Ben', 'Cy'] },
];

// 1. SCOPE AND CLOSURES
// A closure remembers the VARIABLE, not its value at the time.
export function playButtonsBuggy(list: Song[]): Array<() => string> {
  const buttons: Array<() => string> = [];
  for (var i = 0; i < list.length; i++) {
    // `var i` is ONE variable for the whole function. When a button is clicked the loop is over
    // and i === list.length, so list[i] is undefined.
    buttons.push(() => list[i]?.title);
  }
  return buttons;
}

export function playButtons(list: Song[]): Array<() => string> {
  const buttons: Array<() => string> = [];
  for (let i = 0; i < list.length; i++) {
    // `let i` is a NEW variable for every iteration, so each closure keeps its own.
    buttons.push(() => list[i].title);
  }
  return buttons;
}
// playButtons(songs).map(play => play()) -> ['Blue', 'Red']

// 2. `this` DEPENDS ON HOW A FUNCTION IS CALLED
export class Player {
  played: string[] = [];

  play(song: Song) {
    this.played.push(song.title);
  }

  // An arrow function field captures `this` when the object is created, so it is safe to pass around.
  playSafe = (song: Song) => {
    this.played.push(song.title);
  };
}

export function playAll(list: Song[], player: Player) {
  // list.forEach(player.play);          // BUG: play is called bare, `this` is undefined
  list.forEach(song => player.play(song)); // FIX: called as player.play(...), so this === player
  // list.forEach(player.play.bind(player)); // also works: bind fixes `this`
  // list.forEach(player.playSafe);          // also works: arrow function field
}

// 3. SHALLOW VS DEEP COPY
export function copyShallow(song: Song): Song {
  // Spread copies one level. `artists` is still the SAME array as in the original.
  return { ...song };
}

export function copyDeep(song: Song): Song {
  // structuredClone copies nested arrays and objects too.
  return structuredClone(song);
  // Same result for this shape: { ...song, artists: [...song.artists] }
}

// 4. TRUTHINESS: 0, '', NaN, null, undefined and false are all falsy
export function ratingLabelBuggy(rating?: number | null): string {
  return rating ? `${rating} stars` : 'Not rated'; // BUG: a 0 rating shows "Not rated"
}

export function ratingLabel(rating?: number | null): string {
  // `== null` is true for both null and undefined, and only those. It is the one common use of ==.
  return rating == null ? 'Not rated' : `${rating} stars`;
}
// ratingLabel(0) -> '0 stars', ratingLabel(undefined) -> 'Not rated'

// EQUALITY: prefer ===. == converts types first: 0 == '' is true, 0 === '' is false.
