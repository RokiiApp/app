import { showToast } from '@/services/toast'
import type { DomainHandlers } from './types'

export const toastHandlers: DomainHandlers<'toast'> = {
  'toast.show': ([toast]) => showToast(toast)
}
