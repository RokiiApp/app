import { definePlugin } from '@rokii/api/worker'

export default definePlugin({
  search: term => {
    const command = term.trim()

    if (!command) return []

    return [{
      id: 'shell-command',
      title: `Execute "${command}" in shell`,
      subtitle: 'Select to open a live shell console',
      autocomplete: term,
      fallback: true,
      open: { app: 'shell-console', props: { command } }
    }]
  }
})
