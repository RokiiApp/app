import { StrictMode } from 'react';
import ReactDOM from 'react-dom/client'
import { Rokii } from './Rokii'
import { Toast } from './components/Toast'
import { Router } from 'wouter'
import { useHashLocation } from 'wouter/use-hash-location'
import '@rokii/ui/dist/index.css'
import './globals.css'

const $root = document.getElementById('root') as HTMLElement;

ReactDOM.createRoot($root).render(
  <StrictMode>
    <Router hook={useHashLocation}>
      <Rokii />
      <Toast />
    </Router>
  </StrictMode>
)
