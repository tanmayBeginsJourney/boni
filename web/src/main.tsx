import { Screen } from './Lock';
import { createRoot } from 'react-dom/client';
import './styles.css';
import { App } from './App';
import { Setup } from './Setup';
import { useStore } from './store';

/** The opening screen until she is set up (or after Settings > Reset), then the chat. */
function Root() {
  return useStore().setup ? <App /> : <Setup />;
}

const root = document.getElementById('root');
if (root) createRoot(root).render(<Screen><Root /></Screen>);
