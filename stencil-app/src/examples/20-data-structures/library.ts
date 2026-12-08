// Example for lesson 20: Data structures
// A small library app: books, members, a text editor with undo, and threaded comments.

export interface Book {
  isbn: string;
  title: string;
  authors: string[];
}

// ARRAY: ordered, great for "show them all in order". Finding one by value means scanning: O(n).
export const findBookSlow = (books: readonly Book[], isbn: string) => books.find(b => b.isbn === isbn);

// MAP: key to value. Build once (O(n)), then every lookup is O(1) on average.
// Rendering 1,000 loans that each look up their book: 1,000 x 1,000 scans vs 1,000 lookups.
export const indexBooks = (books: readonly Book[]) => new Map(books.map(b => [b.isbn, b]));
// const byIsbn = indexBooks(books); byIsbn.get('978-0262033848')

// Map vs plain object: Map keys can be any type (numbers stay numbers), it keeps insertion order,
// has .size, and has no inherited keys like "constructor". Objects are fine for fixed, known keys.

// SET: unique values. has() is O(1).
export function allAuthors(books: readonly Book[]): string[] {
  const seen = new Set<string>();
  for (const book of books) book.authors.forEach(a => seen.add(a)); // adding a duplicate does nothing
  return [...seen].sort();
}
export const isBlocked = (blocked: ReadonlySet<string>, memberId: string) => blocked.has(memberId);

// QUEUE: first in, first out. The reservation list for a popular book.
export class Waitlist {
  #queue: string[] = [];
  join(memberId: string) {
    this.#queue.push(memberId); // add at the back
  }
  next(): string | undefined {
    return this.#queue.shift(); // take from the front (shift is O(n) on big arrays; fine for short lists)
  }
}

// STACK: last in, first out. Two stacks give an editor undo AND redo.
export class Editor {
  #undo: string[] = [];
  #redo: string[] = [];
  text = '';

  type(newText: string) {
    this.#undo.push(this.text); // remember where we were
    this.#redo = [];            // a new edit makes the old "future" invalid
    this.text = newText;
  }
  undo() {
    const prev = this.#undo.pop();
    if (prev === undefined) return;
    this.#redo.push(this.text); // so redo can bring it back
    this.text = prev;
  }
  redo() {
    const next = this.#redo.pop();
    if (next === undefined) return;
    this.#undo.push(this.text);
    this.text = next;
  }
}
// type 'a', type 'ab', undo -> 'a', redo -> 'ab', type 'x' -> redo now does nothing

// TREE from a FLAT LIST: comments stored in a database row each, with a parentId.
export interface Comment {
  id: number;
  parentId: number | null;
  text: string;
}
export interface Thread extends Comment {
  replies: Thread[];
}

export function toThreads(comments: readonly Comment[]): Thread[] {
  // Pass 1: one node per comment, by id. Pass 2: attach each node to its parent.
  // Two passes means the input can be in any order. Total work: O(n).
  // (Searching the whole list for each comment's children instead would be O(n²).)
  const byId = new Map<number, Thread>(comments.map(c => [c.id, { ...c, replies: [] }]));
  const roots: Thread[] = [];
  for (const c of comments) {
    const node = byId.get(c.id)!;
    const parent = c.parentId === null ? undefined : byId.get(c.parentId);
    (parent ? parent.replies : roots).push(node);
  }
  return roots;
}

// RECURSION walks a tree of any depth.
export const countReplies = (thread: Thread): number =>
  thread.replies.reduce((sum, r) => sum + 1 + countReplies(r), 0);

// GRAPH: "this book is part of a series after that one". Nodes with edges, stored as an adjacency Map.
export const readingOrder = new Map<string, string[]>([
  ['book-1', ['book-2']],
  ['book-2', ['book-3', 'side-story']],
]);

// LINKED LIST (concept): each item points to the next. Inserting after a known item is O(1),
// but reaching item 500 means following 500 links. JavaScript arrays are usually the better choice.
export interface ListNode<T> {
  value: T;
  next: ListNode<T> | null;
}
