import { StrictMode } from 'react';
import ReactDOM from 'react-dom/client'
import { Rokii } from './Rokii'
import { AppContextProvider } from './context/AppContext'
import './globals.css'

const $root = document.getElementById('root') as HTMLElement;

ReactDOM.createRoot($root).render(
  <StrictMode>
    <AppContextProvider>
      <Rokii />
    </AppContextProvider>
  </StrictMode>
)
