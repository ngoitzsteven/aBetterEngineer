// Example for lesson 2: State and immutability
import { Component, State, h } from '@stencil/core';

interface CartItem {
  id: number;
  name: string;
  qty: number;
}

@Component({ tag: 'ex-shopping-cart', shadow: true })
export class ShoppingCart {
  // @State() marks data this component OWNS and that changes over time.
  // Assigning a new value to it makes Stencil call render() again.
  @State() items: CartItem[] = [{ id: 1, name: 'Apples', qty: 1 }];

  private nextId = 2; // not @State: changing it does not need a re-render

  // ADD: build a new array with spread, then assign it.
  // this.items.push(x) would change the SAME array, so Stencil would not notice.
  private add = () => {
    this.items = [...this.items, { id: this.nextId++, name: `Item ${this.nextId - 1}`, qty: 1 }];
  };

  // UPDATE ONE: map returns a new array; { ...item, qty } copies the item with one field changed.
  // item.qty++ would mutate the object in place: same bug as push.
  private increase = (id: number) => {
    this.items = this.items.map(item => (item.id === id ? { ...item, qty: item.qty + 1 } : item));
  };

  // REMOVE: filter returns a new array without the item.
  private remove = (id: number) => {
    this.items = this.items.filter(item => item.id !== id);
  };

  render() {
    // Values derived from state are computed during render, not stored separately.
    const total = this.items.reduce((sum, item) => sum + item.qty, 0);
    return (
      <section>
        <ul>
          {this.items.map(item => (
            // `key` helps Stencil match rows between renders when the list changes.
            <li key={item.id}>
              {item.name} x {item.qty}{' '}
              <button type="button" onClick={() => this.increase(item.id)}>+1</button>{' '}
              <button type="button" onClick={() => this.remove(item.id)}>Remove</button>
            </li>
          ))}
        </ul>
        <button type="button" onClick={this.add}>Add item</button>
        <p>{total} items in cart</p>
      </section>
    );
  }
}
