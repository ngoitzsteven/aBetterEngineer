// Example for lesson 18: Object-oriented programming
// Sending notifications through different channels (email, SMS, a fake for tests).

// INTERFACE: what a channel can do. Code that sends notifications depends on this, not on a class.
export interface Channel {
  send(to: string, text: string): void;
}

// TWO IMPLEMENTATIONS of the same interface: POLYMORPHISM.
export class EmailChannel implements Channel {
  send(to: string, text: string): void {
    console.log(`email to ${to}: ${text}`);
  }
}

export class SmsChannel implements Channel {
  // A parameter property: `private readonly maxLength` declares and assigns the field in one go.
  constructor(private readonly maxLength = 160) {}

  send(to: string, text: string): void {
    console.log(`sms to ${to}: ${text.slice(0, this.maxLength)}`);
  }
}

// A FAKE for tests: any object with a matching send() works, no inheritance needed.
export class RecordingChannel implements Channel {
  readonly sent: string[] = [];
  send(to: string, text: string): void {
    this.sent.push(`${to}: ${text}`);
  }
}

// ENCAPSULATION: the outbox's state is private, and it only changes through methods.
export class Outbox {
  // #queue is private at RUN time too. TypeScript's `private queue` would only be checked by the compiler:
  // plain JavaScript (or `as any`) could still read and change it.
  #queue: Array<{ to: string; text: string }> = [];

  // The outbox gets a Channel. It never knows (or cares) which one: DEPENDENCY INJECTION.
  constructor(private readonly channel: Channel) {}

  add(to: string, text: string): void {
    if (!text.trim()) throw new Error('Empty notification');
    this.#queue = [...this.#queue, { to, text }];
  }

  // A GETTER: read-only computed property, used like a field: outbox.size
  get size(): number {
    return this.#queue.length;
  }

  // Hand out a COPY, so callers cannot change the queue behind the outbox's back.
  pending(): ReadonlyArray<{ to: string; text: string }> {
    return [...this.#queue];
  }

  flush(): void {
    this.#queue.forEach(n => this.channel.send(n.to, n.text));
    this.#queue = [];
  }
}
// const outbox = new Outbox(new RecordingChannel()); in tests
// const outbox = new Outbox(new EmailChannel());     in the app

// INHERITANCE DONE RIGHT: the subclass keeps every promise of its parent (Liskov substitution).
// Outbox promises: add() queues one notification and pending() returns a copy.
export class DedupingOutbox extends Outbox {
  add(to: string, text: string): void {
    // Skipping exact duplicates still "queues the notification" from the caller's point of view.
    if (this.pending().some(n => n.to === to && n.text === text)) return;
    super.add(to, text);
  }
}
// A subclass that, say, made add() throw for SMS-length text, or returned the real queue from pending(),
// would break code written for Outbox. That is a sign it should not be a subclass.

// COMPOSITION INSTEAD OF A HIERARCHY
// Tempting: class Notification > UrgentNotification > ScheduledUrgentNotification ...
// Each new combination (scheduled but not urgent?) forces a re-shuffle. Compose optional parts instead:
export interface NotificationParts {
  text: string;
  urgent?: { reason: string };
  schedule?: { at: string };
}

export function label(n: NotificationParts): string {
  const tags = [n.urgent && `URGENT: ${n.urgent.reason}`, n.schedule && `at ${n.schedule.at}`].filter(Boolean);
  return tags.length ? `${n.text} [${tags.join('; ')}]` : n.text;
}

// STATIC vs PLAIN FUNCTION: a class with only static methods and no state is just a namespace.
// export class TextUtils { static shout(s: string) { return s.toUpperCase(); } }  // not needed
export const shout = (s: string): string => s.toUpperCase(); // simpler
