import { createRoot } from 'react-dom/client';

import { BoardPlay } from './prototypes/boards/BoardPlay';

const root = document.getElementById('app');
if (root) createRoot(root).render(<BoardPlay />);
