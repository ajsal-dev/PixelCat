import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './proxyInterceptor.js' // MUST BE IMPORTED BEFORE FIREBASE/APP
import './index.css'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
