import { createRoot } from 'react-dom/client';

import { CellSketches } from './prototypes/CellSketches';

const root = document.getElementById('app');
if (root) createRoot(root).render(<CellSketches />);
