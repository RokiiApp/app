import { Command } from '@tauri-apps/plugin-shell'
import {
  SHELL_COMMAND_CLOSE_EVENT,
  SHELL_COMMAND_REQUEST_EVENT,
  SHELL_COMMAND_RESPONSE_EVENT,
  SHELL_COMMAND_STDERR_EVENT,
  SHELL_COMMAND_STDOUT_EVENT,
  type ShellCommandClose,
  type ShellCommandRequest,
  type ShellCommandResponse,
  type ShellCommandStream
} from '@rokii/api'

const ShellService = {
  start() {
    window.addEventListener(SHELL_COMMAND_REQUEST_EVENT, onRequest)
  },

  stop() {
    window.removeEventListener(SHELL_COMMAND_REQUEST_EVENT, onRequest)
  }
}

const onRequest = async (event: Event) => {
  const request = (event as CustomEvent<ShellCommandRequest>).detail
  const command = Command.create(request.command, [], request.spawnOptions)

  command.stdout.on('data', data => {
    window.dispatchEvent(new CustomEvent<ShellCommandStream>(
      SHELL_COMMAND_STDOUT_EVENT,
      { detail: { id: request.id, data } }
    ))
  })

  command.stderr.on('data', data => {
    window.dispatchEvent(new CustomEvent<ShellCommandStream>(
      SHELL_COMMAND_STDERR_EVENT,
      { detail: { id: request.id, data } }
    ))
  })

  command.on('close', payload => {
    window.dispatchEvent(new CustomEvent<ShellCommandClose>(
      SHELL_COMMAND_CLOSE_EVENT,
      { detail: { id: request.id, payload } }
    ))
  })

  try {
    const result = await command.execute()
    window.dispatchEvent(new CustomEvent<ShellCommandResponse>(
      SHELL_COMMAND_RESPONSE_EVENT,
      { detail: { id: request.id, result } }
    ))
  } catch (error) {
    window.dispatchEvent(new CustomEvent<ShellCommandResponse>(
      SHELL_COMMAND_RESPONSE_EVENT,
      {
        detail: {
          id: request.id,
          error: error instanceof Error ? error.message : String(error)
        }
      }
    ))
  }
}

Object.freeze(ShellService)

export { ShellService }
