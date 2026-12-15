import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/global.css';
import App from './App.tsx';

// Precarga las fuentes de las cartas para evitar el salto al voltearlas
void Promise.all([
  document.fonts.load('700 1rem "Caveat"'),
  document.fonts.load('1rem "Anton"')
]);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);