import { runShellCommand } from '@/services/ShellService'
import type { DomainHandlers } from './types'

export const shellHandlers: DomainHandlers<'shell'> = {
  'shell.run': ([command, options], { emit }) => runShellCommand(command, {
    ...options,
    onStdout: data => emit({ stream: 'stdout', data }),
    onStderr: data => emit({ stream: 'stderr', data })
  })
}
