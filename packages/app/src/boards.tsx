import { createRoot } from 'react-dom/client';

import { BoardLab } from './prototypes/BoardLab';

const root = document.getElementById('app');
if (root) createRoot(root).render(<BoardLab />);
