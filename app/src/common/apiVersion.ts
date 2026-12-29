import { API_VERSION } from '@rokii/api/manifest'
import gte from 'semver/functions/gte'
import valid from 'semver/functions/valid'

/** Plugins written for older versions use an API which no longer exists */
const OLDEST_PLUGIN_API_VERSION = '0.9.0'

/** Whether this app can run a plugin which requires `minimumApiVersion` */
export const isApiVersionSupported = (minimumApiVersion: string | null | undefined): boolean => {
  const minimum = valid(minimumApiVersion)
  if (!minimum) return false

  return gte(API_VERSION, minimum) && gte(minimum, OLDEST_PLUGIN_API_VERSION)
}
