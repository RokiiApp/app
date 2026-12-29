import { getBridge } from '../shared/bridge'

export const clipboard = {
  writeText: (text: string) => getBridge().call('clipboard.writeText', [text])
}
