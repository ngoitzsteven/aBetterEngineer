// Example for lesson 5: Styling. The interesting part is profile-card.css.
import { Component, Prop, h } from '@stencil/core';

@Component({
  tag: 'ex-profile-card',
  styleUrl: 'profile-card.css', // scoped to this component by Shadow DOM
  shadow: true,
})
export class ProfileCard {
  @Prop() name = 'Grace';
  @Prop() status = 'online';
  @Prop() away = false;

  render() {
    return (
      <div class={{ row: true, away: this.away }}>
        <span class="avatar">{this.name[0]}</span>
        <span class="name">{this.name}</span>
        <span class="badge">{this.status}</span>
      </div>
    );
  }
}
