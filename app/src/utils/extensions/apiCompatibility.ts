import gte from 'semver/functions/gte'
import valid from 'semver/functions/valid'

export const isApiVersionSupported = (
  apiVersion: string,
  minimumApiVersion: string | null | undefined
): boolean => {
  if (!minimumApiVersion) return false

  const normalizedApiVersion = valid(apiVersion)
  const normalizedMinimumApiVersion = valid(minimumApiVersion)

  if (!normalizedApiVersion || !normalizedMinimumApiVersion) return false

  return gte(normalizedApiVersion, normalizedMinimumApiVersion)
}
