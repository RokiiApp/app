import { API_VERSION } from '@rokii/api/manifest'
import gte from 'semver/functions/gte'
import major from 'semver/functions/major'
import valid from 'semver/functions/valid'

/**
 * Whether this app can run a plugin which requires `minimumApiVersion`: a version
 * of the same major, not newer than the one of the app
 */
export const isApiVersionSupported = (minimumApiVersion: string | null | undefined): boolean => {
  const minimum = valid(minimumApiVersion)
  if (!minimum) return false

  return major(minimum) === major(API_VERSION) && gte(API_VERSION, minimum)
}
