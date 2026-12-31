/** Names under which Rokii's own results are listed. Plugins cannot take them */
export const CORE_SOURCES = {
  rokii: 'Rokii',
  apps: 'Apps',
  plugins: 'Plugins'
} as const

export { rokiiActions } from './rokii'
export { pluginsActions } from './plugins'
