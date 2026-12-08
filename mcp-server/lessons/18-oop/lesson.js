const STORE = 'src/utils/task-store.ts';
const KINDS = 'src/utils/task-kinds.ts';
const json = v => JSON.stringify(v);
const task = (id, priority = 2) => ({ id, title: `T${id}`, done: false, priority });

/** A storage object that is not one of the app's classes, to prove the repository only needs the interface. */
const fakeStorage = initial => {
  const calls = [];
  return { calls, load: () => structuredClone(initial), save: tasks => calls.push(structuredClone(tasks)) };
};

export default {
  id: 'oop',
  title: 'Object-oriented programming',
  summary: 'Encapsulate state in a class, depend on an interface, keep a subclass true to its parent, and prefer composition to deep inheritance.',
  example: 'src/examples/18-oop/notifications.ts',
  concept: `
Object-oriented programming groups data with the methods that work on it, and hides the details behind a
small public surface.

  - Class: a blueprint with a constructor, fields and methods. new creates an instance.
  - Encapsulation: keep state private so only the class can change it. TypeScript's private is checked only
    at compile time; JavaScript's #field is private at run time too. Return copies, not your internals.
  - Interface + polymorphism: code depends on WHAT an object can do (load, save), not which class it is.
    Any object with those methods can be swapped in: memory, localStorage, a fake in tests.
  - Inheritance (extends) shares code but couples classes tightly. A subclass must keep every promise the
    parent makes (the Liskov substitution principle), or code written for the parent breaks.
  - Composition: build objects from small parts instead of deep hierarchies. It usually wins.
  - A plain function is often better than a class with no state.
`,
  task: `
Two files, four problems:

src/utils/task-store.ts
1. TaskRepository exposes its tasks array: callers can push into repo.all() or repo.tasks and skip saving.
   Make the array a #private field and return a copy from all(). add() must not mutate the old array.
2. TaskRepository only accepts a MemoryStorage, and LocalStorageStorage uses different method names.
   Declare an interface TaskStorage { load(): Task[]; save(tasks: Task[]): void }, make both storages
   implement it, and make the repository's constructor take a TaskStorage.
3. SortedMemoryStorage.save sorts the caller's array in place, breaking MemoryStorage's contract
   ("never changes the array it is given"). Keep the sorting, keep the contract.

src/utils/task-kinds.ts
4. describeTask crashes for a repeating task without a timer, because RecurringTask extends TimedTask.
   Remove the class hierarchy and build the description from the optional parts (composition).
`,
  hints: [
    'Open src/examples/18-oop/notifications.ts. It has a class with a #private field, an interface with two implementations, a subclass that keeps its parent contract, and a composed object replacing a hierarchy.',
    '1: #tasks: Task[]; all() returns [...this.#tasks]; add() builds a new array. 2: export interface TaskStorage { load(): Task[]; save(tasks: Task[]): void; } then class MemoryStorage implements TaskStorage, rename read/write to load/save in LocalStorageStorage, and constructor(private readonly storage: TaskStorage). 3: sort a copy: [...tasks].sort(...). 4: collect parts in an array: if (task.timer) parts.push(...); if (task.repeat) parts.push(...).',
    '4: const parts: string[] = []; if (task.timer) parts.push(`${task.timer.minutes} min`); if (task.repeat) parts.push(`every ${task.repeat.every}`); return parts.length ? `${task.title} (${parts.join(\', \')})` : task.title;',
  ],
  checks: [
    {
      name: 'TaskRepository keeps its tasks private',
      run: async ({ importTs }) => {
        const { TaskRepository } = await importTs(STORE);
        const repo = new TaskRepository(fakeStorage([task(1)]));
        if (Object.values(repo).some(Array.isArray)) return 'The tasks array is still reachable from outside (a public or TypeScript-private field). Use a #private field.';
        const list = repo.all();
        try { list.push(task(99)); } catch { /* a frozen copy is fine too */ }
        if (repo.all().length !== 1) return 'Pushing into the array from all() changed the repository. Return a copy.';
        const before = repo.all();
        repo.add('New');
        if (before.length !== 1) return 'add() changed an array a caller already had. Build a new array instead of push.';
        return repo.all().length === 2 || 'add() should add a task.';
      },
    },
    {
      name: 'Storages share a TaskStorage interface the repository depends on',
      run: async ({ src, importTs }) => {
        const code = await src(STORE);
        if (!/interface\s+TaskStorage\s*\{[^}]*\bload\s*\(\s*\)[^}]*\bsave\s*\(/.test(code)) return 'Declare interface TaskStorage with load() and save(tasks).';
        for (const cls of ['MemoryStorage', 'LocalStorageStorage']) {
          if (!new RegExp(`class\\s+${cls}\\s+implements\\s+TaskStorage`).test(code)) return `${cls} should implement TaskStorage.`;
        }
        if (!/constructor\s*\([^)]*storage\s*:\s*TaskStorage/.test(code)) return "TaskRepository's constructor should take a TaskStorage, not a concrete class.";
        const { TaskRepository, LocalStorageStorage } = await importTs(STORE);
        const map = new Map();
        const store = { getItem: k => map.get(k) ?? null, setItem: (k, v) => map.set(k, v) };
        const repo = new TaskRepository(new LocalStorageStorage('t', store));
        repo.add('Saved');
        return json(JSON.parse(map.get('t')).map(t => t.title)) === '["Saved"]' || 'A repository using LocalStorageStorage should save through it.';
      },
    },
    {
      name: 'SortedMemoryStorage keeps the parent contract',
      run: async ({ importTs }) => {
        const { SortedMemoryStorage } = await importTs(STORE);
        const storage = new SortedMemoryStorage();
        const input = [task(1, 3), task(2, 1), task(3, 2)];
        storage.save(input);
        if (json(input.map(t => t.id)) !== '[1,2,3]') return "save() reordered the caller's array. The parent promises never to change it.";
        const ids = storage.load().map(t => t.id);
        return json(ids) === '[2,3,1]' || `load() should return tasks sorted by priority (ids [2,3,1]), got ${json(ids)}.`;
      },
    },
    {
      name: 'describeTask composes optional parts instead of inheriting',
      run: async ({ src, importTs }) => {
        if (/\bextends\b/.test(await src(KINDS))) return 'task-kinds.ts still uses extends. Replace the hierarchy with optional parts.';
        const { describeTask } = await importTs(KINDS);
        const cases = [
          [{ title: 'Stretch' }, 'Stretch'],
          [{ title: 'Stretch', timer: { minutes: 10 } }, 'Stretch (10 min)'],
          [{ title: 'Stretch', repeat: { every: 'day' } }, 'Stretch (every day)'],
          [{ title: 'Stretch', timer: { minutes: 10 }, repeat: { every: 'week' } }, 'Stretch (10 min, every week)'],
        ];
        for (const [input, expected] of cases) {
          let got;
          try { got = describeTask(input); } catch (err) { return `describeTask(${json(input)}) threw "${err.message}".`; }
          if (got !== expected) return `describeTask(${json(input)}) should be ${json(expected)}, got ${json(got)}.`;
        }
        return true;
      },
    },
  ],
  takeaway: `
Good object-oriented code is mostly about boundaries: private state, small public methods, and depending on
interfaces instead of concrete classes. That is what lets you swap localStorage for an API, or a real database
for a fake in tests, without touching the callers. Reach for composition first and keep inheritance shallow.
`,
};
