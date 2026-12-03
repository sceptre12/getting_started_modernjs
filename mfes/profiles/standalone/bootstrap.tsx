import { createRoot } from 'react-dom/client';
import { BrowserRouter } from '@modern-js/runtime/router';
import { StandaloneRoutes } from './routes';

createRoot(document.getElementById('root') as HTMLElement).render(
  <BrowserRouter>
    <StandaloneRoutes />
  </BrowserRouter>,
);
