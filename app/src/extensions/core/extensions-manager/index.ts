import { AppItem, ExtensionModule, ROKII_API_VERSION } from '@rokii/api'
import icon from '../icon.png'
import { initializeAsync } from './initializeAsync'
import { ExtensionManagerApp } from './ExtensionsManagerApp';

const managerLauncherAction = new AppItem({ title: 'Manage extensions', appName: ExtensionManagerApp.id, icon })

const ExtensionsManagerExtension: ExtensionModule = {
  minimumApiVersion: ROKII_API_VERSION,
  name: 'Extensions',
  icon,
  initializeAsync,
  run: ({ ui }) => ui.displayItems([managerLauncherAction]),
  apps: [ ExtensionManagerApp ]
}

export default ExtensionsManagerExtension
