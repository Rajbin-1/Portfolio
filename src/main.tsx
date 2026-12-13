import './tt-init';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

const gf = document.getElementById('gfonts');
if (gf instanceof HTMLLinkElement && gf.media !== 'all') {
  gf.media = 'all';
}

createRoot(document.getElementById('root')!).render(<App />);
