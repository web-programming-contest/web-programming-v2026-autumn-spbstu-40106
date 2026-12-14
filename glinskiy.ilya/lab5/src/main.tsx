import {createRoot} from 'react-dom/client';
import {StrictMode} from 'react';
import {App} from './App';

const root = createRoot(document.querySelector('main[data-testid="app"]')!);

root.render(
  <StrictMode>
    <App />
  </StrictMode>,
);
