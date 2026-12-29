import { getBridge } from '../shared/bridge'
import type { ToastInput } from '../shared/types'

/** Notifications inside the Rokii window */
export const toast = {
  show: (input: ToastInput) => getBridge().call('toast.show', [input])
}
