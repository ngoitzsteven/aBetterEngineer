// Example for lesson 9: Async data and error handling
import { Component, Prop, State, h } from '@stencil/core';

interface Weather {
  city: string;
  tempC: number;
  summary: string;
}

// A small service function: knows HOW to fetch, nothing about the UI.
async function getWeather(url: string): Promise<Weather> {
  const response = await fetch(url); // await pauses here until the response arrives
  // fetch only REJECTS on network failure. A 404 or 500 still RESOLVES,
  // so check response.ok (status 200-299) and throw yourself.
  if (!response.ok) {
    throw new Error(`Weather request failed: ${response.status}`);
  }
  return response.json(); // parsing the body is async too
}

@Component({ tag: 'ex-weather-widget', shadow: true })
export class WeatherWidget {
  // Try url="/assets/missing.json" to see the error state.
  @Prop() url = '/assets/examples/weather.json';

  // Every request has THREE possible states. Model each one.
  @State() weather: Weather | null = null;
  @State() loading = true;
  @State() error = '';

  // A lifecycle method: Stencil calls it once before the first render.
  // Returning a Promise (async) makes Stencil wait for it.
  async componentWillLoad() {
    try {
      this.weather = await getWeather(this.url); // success path
    } catch (err) {
      this.error = (err as Error).message;       // failure path
    } finally {
      this.loading = false;                      // runs on BOTH paths
    }
  }

  render() {
    if (this.loading) return <p>Loading weather...</p>;
    if (this.error) return <p role="alert">Could not load weather. {this.error}</p>;
    return (
      <p>
        {this.weather.city}: {this.weather.tempC} C, {this.weather.summary}
      </p>
    );
  }
}
