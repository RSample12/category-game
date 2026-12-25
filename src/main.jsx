import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/rammetto-one';
import '@fontsource-variable/figtree';
import './styles/app.css';
import App from './App.jsx';
import { startAnalytics } from './lib/analytics.js';

startAnalytics();

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
