import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import { EnvironmentBlocked } from '@/app/EnvironmentBlocked';
import { checkEnvironment } from '@/lib/environment';
import '@/styles/index.css';
import '@/styles/global.scss';

const root = createRoot(document.getElementById('root')!);
const problem = checkEnvironment();

if (problem) {
  // Render the explanation without ever loading Firebase (no connection is made).
  root.render(<EnvironmentBlocked problem={problem} />);
} else {
  const { App } = await import('@/app/App');
  root.render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}
