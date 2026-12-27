import { Component } from 'react';
import { ArrowCounterClockwise, House } from '@phosphor-icons/react';
import { trackCrash } from '../lib/analytics.js';
import { EMAIL } from '../lib/contact.js';
import { GAME_KEY, readJson, write } from '../lib/storage.js';
import Critter from './Critter.jsx';
import Icon from './Icon.jsx';

const inRoom = () => new URLSearchParams(window.location.search).has('room');

/** If a mistake in the game stops it from drawing, this shows instead of an empty page, and we count it. */
export default class Crash extends Component {
  state = { broken: false };

  static getDerivedStateFromError() {
    return { broken: true };
  }

  componentDidCatch() {
    trackCrash(inRoom() ? 'room' : readJson(GAME_KEY)?.screen);
  }

  render() {
    if (!this.state.broken) return this.props.children;
    return (
      <div id="app">
        <main className="screen rays leave">
          <div className="fill middle" role="alert">
            <Critter p={2} />
            <h1>Something broke</h1>
            <p className="say">Sorry, that’s on us. {inRoom() ? 'Your room is still there.' : 'Your game is saved.'} If it keeps happening, start fresh.</p>
            <p>
              Tell us: <a className="mail" href={`mailto:${EMAIL}?subject=${encodeURIComponent('Guesswork: something is broken')}`}>{EMAIL}</a>
            </p>
          </div>
          <div className="foot">
            <button
              type="button"
              className="btn big plain"
              onClick={() => {
                write(GAME_KEY, null); // the saved game may be what breaks it. Categories stay
                window.location.replace('/');
              }}
            >
              <Icon of={House} /> Start fresh
            </button>
            <button type="button" className="btn big" onClick={() => window.location.reload()}>
              <Icon of={ArrowCounterClockwise} /> Try again
            </button>
          </div>
        </main>
      </div>
    );
  }
}
