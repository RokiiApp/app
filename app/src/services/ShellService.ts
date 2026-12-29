import { Command, type TerminatedPayload } from '@tauri-apps/plugin-shell'
import type { CommandOptions, CommandResult } from '@rokii/api/renderer'

/** Runs a shell command through Tauri, streaming its output line by line */
export const runShellCommand = async (
  command: string,
  { cwd, env, onStdout, onStderr }: CommandOptions = {}
): Promise<CommandResult> => {
  let stdout = ''
  let stderr = ''
  // `spawn` streams the output, `execute` would only return it at the end
  const process = Command.create('rokii-shell', ['-c', command], { cwd, env })

  process.stdout.on('data', data => {
    stdout += data
    onStdout?.(data)
  })

  process.stderr.on('data', data => {
    stderr += data
    onStderr?.(data)
  })

  const closed = new Promise<TerminatedPayload>((resolve, reject) => {
    process.on('close', resolve)
    process.on('error', error => reject(new Error(error)))
  })

  await process.spawn()
  const { code, signal } = await closed

  return { code, signal, stdout, stderr }
}
