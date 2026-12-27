import { App } from '@rokii/api'
import { getPlugins } from './utils/loadPlugins';
import { ExtensionsManagerView } from './components/ExtensionsManagerView';

export const ExtensionManagerApp: App = {
    id: "ExtensionsManager",
    render: (context) => (
        <ExtensionsManagerView context={context} getExtensions={getPlugins} />
    )
}
