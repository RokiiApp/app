import { defineApp, shell } from '@rokii/api/renderer'
import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'

const ShellConsole = ({ command }: { command: string }) => {
  const [lines, setLines] = useState<string[]>([])

  useEffect(() => {
    setLines([])
    const append = (line: string) => setLines(current => [...current, line])

    shell.run(command, {
      onStdout: append,
      onStderr: data => append(`stderr: ${data}`)
    }).then(
      ({ code, signal }) => append(`close code=${code ?? 'none'} signal=${signal ?? 'none'}`),
      error => append(`error: ${error instanceof Error ? error.message : String(error)}`)
    )
  }, [command])

  return (
    <div style={{ padding: '16px', whiteSpace: 'pre-wrap', fontFamily: 'monospace' }}>
      <div>$ {command}</div>
      {lines.map((line, index) => <div key={index}>{line}</div>)}
    </div>
  )
}

export default defineApp<{ command?: string }>((container, { term, props }) => {
  const root = createRoot(container)
  root.render(<ShellConsole command={props.command ?? term} />)
  return () => queueMicrotask(() => root.unmount())
})
