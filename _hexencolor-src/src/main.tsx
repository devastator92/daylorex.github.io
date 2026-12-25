import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';
import { App } from './App';
import { openStorage } from './lib/storage/db';
import { store } from './state/store';

void openStorage().then((s) => store.init(s));

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
