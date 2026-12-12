import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { StateFlipProvider } from 'stateflip';
import { App } from './App';
import './styles.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <StateFlipProvider
      enabled={process.env.NODE_ENV !== 'production'}
      shortcut="ctrl+shift+u"
      network={{ slowDelay: 3000 }}
    >
      <App />
    </StateFlipProvider>
  </StrictMode>,
);
