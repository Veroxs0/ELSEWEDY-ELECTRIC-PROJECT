import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { loadHeroViewer, loadAuthViewer } from './components/viewerLoaders.js'
import './theme.css'
import './auth-refinement.css'
import './home-atmosphere.css'
import './auth-layout-refinement.css'
import './hologram.css'
import './responsive-layout.css'

// Fetch the viewer alongside the application on its entry routes.
const path = window.location.pathname;
if (path === '/' || path === '/home') {
  loadHeroViewer().catch(() => {});
} else if (['/login', '/signup', '/user-signup', '/forgot-password'].includes(path)) {
  loadAuthViewer().catch(() => {});
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

