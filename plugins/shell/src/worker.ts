import { definePlugin } from '@rokii/api/worker'

export default definePlugin({
  search: term => {
    const command = term.trim()

    if (!command) {
      return [{
        title: 'Type a shell command',
        subtitle: 'The command is executed through the Rokii shell API'
      }]
    }

    return [{
      id: 'shell-command',
      title: command,
      subtitle: 'Select to open a live shell console',
      app: 'shell-console',
      props: { command }
    }]
  }
})
