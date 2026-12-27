import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/rammetto-one';
import '@fontsource-variable/figtree';
import './styles/app.css';
import App from './App.jsx';
import Crash from './components/Crash.jsx';
import { startAnalytics } from './lib/analytics.js';
import { keepForOffline } from './lib/offline.js';

startAnalytics();
keepForOffline();

const start = () =>
  createRoot(document.getElementById('root')).render(
    <StrictMode>
      <Crash>
        <App />
      </Crash>
    </StrictMode>,
  );

// Wait for both fonts so the text doesn't flash and change shape. On a very slow connection,
// start anyway after a second and let them swap in.
const fonts = ['400 20px "Rammetto One"', '500 16px "Figtree Variable"'].map((f) => document.fonts.load(f));
Promise.race([Promise.all(fonts), new Promise((ok) => setTimeout(ok, 1000))]).then(start, start);
