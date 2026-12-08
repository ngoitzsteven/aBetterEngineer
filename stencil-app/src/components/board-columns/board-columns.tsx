import { Component, h } from '@stencil/core';

interface Card {
  title: string;
  blocked?: boolean;
}

const COLUMNS: Array<{ title: string; cards: Card[] }> = [
  { title: 'To do', cards: [{ title: 'Write the release notes' }, { title: 'Reply to the design review', blocked: true }] },
  { title: 'Doing', cards: [{ title: 'Make the board work on phones' }, { title: 'A-very-long-task-title-without-spaces-that-should-wrap-not-overflow' }] },
  { title: 'Done', cards: [{ title: 'Set up the dev server' }] },
];

/**
 * A three-column overview of the board (To do, Doing, Done). It exists for the responsive CSS lesson:
 * the markup is fixed, and all the layout work happens in board-columns.css.
 */
@Component({
  tag: 'board-columns',
  styleUrl: 'board-columns.css',
  shadow: true,
})
export class BoardColumns {
  render() {
    return (
      <div class="columns">
        {COLUMNS.map(column => (
          <section class="column">
            <h2 class="title">{column.title}</h2>
            {column.cards.map(card => (
              <p class={{ card: true, blocked: !!card.blocked }}>{card.title}</p>
            ))}
          </section>
        ))}
      </div>
    );
  }
}
