import { getBridge } from '../shared/bridge'
import type { CommandOptions } from '../shared/types'

export const shell = {
  /** Run a shell command, receiving its output as it is produced */
  run: (command: string, { onStdout, onStderr, ...options }: CommandOptions = {}) =>
    getBridge().call('shell.run', [command, options], ({ stream, data }) => {
      const listener = stream === 'stdout' ? onStdout : onStderr
      listener?.(data)
    })
}
