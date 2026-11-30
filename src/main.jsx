import { createRoot } from 'react-dom/client';
import { registerCache } from './systems/registerCache.js';
import App from './App.jsx';

createRoot(document.getElementById('root')).render(<App />);

registerCache();
