import { createRoot } from 'react-dom/client';

import { OvalLab } from './oval/Lab';

const root = document.getElementById('app');
if (root) createRoot(root).render(<OvalLab />);
