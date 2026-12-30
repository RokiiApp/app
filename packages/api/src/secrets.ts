import { getBridgeFor } from './shared/bridge'

const request = (operation: 'get' | 'set' | 'delete', args: string[]) =>
  getBridgeFor('worker').secrets(operation, args)

/**
 * Encrypted storage for tokens and passwords, private to your plugin. Workers only:
 * let your apps use a secret through your `methods`, without returning it.
 * Calls fail if the user has no OS keyring.
 */
export const secrets = {
  get: async (key: string) => (await request('get', [key]) ?? undefined) as string | undefined,
  set: async (key: string, value: string) => { await request('set', [key, value]) },
  delete: async (key: string) => { await request('delete', [key]) }
}
