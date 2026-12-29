import { getBridge } from '../shared/bridge'

export const settings = {
  /** The settings of your plugin, as `{ [settingId]: value }` */
  get: <S extends Record<string, unknown> = Record<string, unknown>>() => getBridge().getSettings() as S
}
