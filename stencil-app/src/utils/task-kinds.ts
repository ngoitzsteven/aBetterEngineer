// Different kinds of task: some have a timer, some repeat, some both.
// Instead of a class hierarchy (BaseTask > TimedTask > RecurringTask), a task is COMPOSED of optional parts.
// A new kind is just a new combination; nothing has to be re-arranged.

export interface Timer {
  minutes: number;
}

export interface Repeat {
  every: 'day' | 'week' | 'month';
}

export interface TaskDetails {
  title: string;
  timer?: Timer;
  repeat?: Repeat;
}

/** "Stretch", "Stretch (10 min)", "Stretch (every day)" or "Stretch (10 min, every day)". */
export function describeTask(task: TaskDetails): string {
  const parts: string[] = [];
  if (task.timer) parts.push(`${task.timer.minutes} min`);
  if (task.repeat) parts.push(`every ${task.repeat.every}`);
  return parts.length ? `${task.title} (${parts.join(', ')})` : task.title;
}
