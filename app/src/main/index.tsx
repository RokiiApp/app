import { StrictMode } from 'react';
import ReactDOM from 'react-dom/client'
import { Rokii } from './Rokii'
import { AppContextProvider } from './context/AppContext'
import { RokiiNavigationProvider } from './context/NavigationContext'
import { Home } from './components/Home'
import { Toast } from './components/Toast'
import '@rokii/ui/dist/index.css'
import './globals.css'

const $root = document.getElementById('root') as HTMLElement;

ReactDOM.createRoot($root).render(
  <StrictMode>
    <RokiiNavigationProvider initial={<Home />}>
      <AppContextProvider>
        <Rokii />
        <Toast />
      </AppContextProvider>
    </RokiiNavigationProvider>
  </StrictMode>
)
