import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerAppServiceWorker } from '../shared/pwa';
import App from './App';
import './styles.css';

registerAppServiceWorker('/lecker-schmecker/gitti/sw.js', '/lecker-schmecker/gitti/');

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
