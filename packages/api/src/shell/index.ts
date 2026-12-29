export const SHELL_COMMAND_REQUEST_EVENT = 'rokii:shell-command:request'
export const SHELL_COMMAND_RESPONSE_EVENT = 'rokii:shell-command:response'
export const SHELL_COMMAND_STDOUT_EVENT = 'rokii:shell-command:stdout'
export const SHELL_COMMAND_STDERR_EVENT = 'rokii:shell-command:stderr'
export const SHELL_COMMAND_CLOSE_EVENT = 'rokii:shell-command:close'

export interface ShellCommandSpawnOptions {
  cwd?: string
  env?: Record<string, string>
  encoding?: string
  processGroup?: boolean
}

export interface ShellCommandListeners {
  onClose?: (payload: ShellCommandClosePayload) => void
  onError?: (error: unknown) => void
  onStdout?: (data: string) => void
  onStderr?: (data: string) => void
}

export interface ShellCommandOptions {
  listeners?: ShellCommandListeners
  spawnOptions?: ShellCommandSpawnOptions
}

export interface ShellCommandClosePayload {
  code: number | null
  signal: number | null
}

export interface ShellCommandResult {
  code: number | null
  signal: number | null
  stdout: string
  stderr: string
}

export interface ShellCommandRequest {
  id: string
  command: string
  spawnOptions?: ShellCommandSpawnOptions
}

export interface ShellCommandResponse {
  id: string
  result?: ShellCommandResult
  error?: string
}

export interface ShellCommandStream {
  id: string
  data: string
}

export interface ShellCommandClose {
  id: string
  payload: ShellCommandClosePayload
}

export const shellCommand = async (
  command: string,
  options?: ShellCommandOptions
): Promise<ShellCommandResult> => {
  const id = crypto.randomUUID()
  const listeners = options?.listeners

  return await new Promise((resolve, reject) => {
    const onStdout = (event: Event) => {
      const detail = (event as CustomEvent<ShellCommandStream>).detail
      if (detail.id === id) listeners?.onStdout?.(detail.data)
    }

    const onStderr = (event: Event) => {
      const detail = (event as CustomEvent<ShellCommandStream>).detail
      if (detail.id === id) listeners?.onStderr?.(detail.data)
    }

    const onClose = (event: Event) => {
      const detail = (event as CustomEvent<ShellCommandClose>).detail
      if (detail.id === id) listeners?.onClose?.(detail.payload)
    }

    const onResponse = (event: Event) => {
      const detail = (event as CustomEvent<ShellCommandResponse>).detail
      if (detail.id !== id) return

      window.removeEventListener(SHELL_COMMAND_STDOUT_EVENT, onStdout)
      window.removeEventListener(SHELL_COMMAND_STDERR_EVENT, onStderr)
      window.removeEventListener(SHELL_COMMAND_CLOSE_EVENT, onClose)
      window.removeEventListener(SHELL_COMMAND_RESPONSE_EVENT, onResponse)

      if (detail.error !== undefined) {
        const error = new Error(detail.error)
        listeners?.onError?.(error)
        reject(error)
        return
      }

      if (detail.result === undefined) {
        const error = new Error('Shell command response did not contain a result')
        listeners?.onError?.(error)
        reject(error)
        return
      }

      resolve(detail.result)
    }

    window.addEventListener(SHELL_COMMAND_STDOUT_EVENT, onStdout)
    window.addEventListener(SHELL_COMMAND_STDERR_EVENT, onStderr)
    window.addEventListener(SHELL_COMMAND_CLOSE_EVENT, onClose)
    window.addEventListener(SHELL_COMMAND_RESPONSE_EVENT, onResponse)

    window.dispatchEvent(new CustomEvent<ShellCommandRequest>(
      SHELL_COMMAND_REQUEST_EVENT,
      {
        detail: {
          id,
          command,
          spawnOptions: options?.spawnOptions
        }
      }
    ))
  })
}
