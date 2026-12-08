// Different kinds of task: some have a timer, some repeat, some both.

export class BaseTask {
  constructor(public title: string) {}

  describe(): string {
    return this.title;
  }
}

export class TimedTask extends BaseTask {
  constructor(title: string, public minutes: number) {
    super(title);
  }

  describe(): string {
    return `${this.title} (${this.minutes} min)`;
  }
}

// A repeating task had to extend TimedTask to reuse its code, so every repeating task needs a timer.
export class RecurringTask extends TimedTask {
  constructor(title: string, minutes: number, public every: 'day' | 'week' | 'month') {
    super(title, minutes);
  }

  describe(): string {
    return `${this.title} (${this.minutes} min, every ${this.every})`;
  }
}

export interface TaskDetails {
  title: string;
  timer?: { minutes: number };
  repeat?: { every: 'day' | 'week' | 'month' };
}

/** "Stretch", "Stretch (10 min)", "Stretch (every day)" or "Stretch (10 min, every day)". */
export function describeTask(task: TaskDetails): string {
  if (task.repeat) return new RecurringTask(task.title, task.timer!.minutes, task.repeat.every).describe();
  if (task.timer) return new TimedTask(task.title, task.timer.minutes).describe();
  return new BaseTask(task.title).describe();
}
