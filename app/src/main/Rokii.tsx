import { Route, Switch } from 'wouter'
import { PluginsPage } from '@/routes/plugins/PluginsPage'
import { SettingsPage } from '@/routes/settings/SettingsPage'
import { useNavigationStore } from '@/stores/NavigationStore'
import { PluginApp } from './components/PluginApp'
import { Home } from './components/Home'
import { useEscapeKey } from './hooks/useEscapeKey'
import { useGlobalSettings } from './hooks/useGlobalSettings'
import { useHomeResults } from './hooks/useHomeResults'
import { useWindowListeners } from './hooks/useWindowListeners'

/** The visible plugin app, or the home list */
const HomeRoute = () => {
  const app = useNavigationStore(s => s.stack.at(-1))
  return app ? <PluginApp {...app} /> : <Home />
}

/** The Rokii app entry point */
export const Rokii = () => {
  useGlobalSettings()
  useWindowListeners()
  useEscapeKey()
  useHomeResults()

  return (
    <Switch>
      <Route path="/settings"><SettingsPage /></Route>
      <Route path="/plugins"><PluginsPage /></Route>
      <Route><HomeRoute /></Route>
    </Switch>
  )
}
