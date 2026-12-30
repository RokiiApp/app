import { definePlugin, launcher, settings, toast } from '@rokii/api/worker'
import { lang } from './lang'
import type { Settings } from './settings'
import { closeTask, getTasks, quickAdd } from './todoist'

const getSettings = () => settings.get<Settings>()

/** What follows `tds <command> ` in the search term */
const getArguments = (term: string, command: string) => {
  const prefix = `tds ${command} `
  return term.toLowerCase().startsWith(prefix.toLowerCase()) ? term.slice(prefix.length).trim() : ''
}

const createTask = async (text: string) => {
  try {
    await quickAdd(getSettings().token, text)
    await launcher.clearSearchBar()
    await toast.show({ message: lang.taskCreated, type: 'success' })
  } catch (error) {
    await toast.show({ message: (error as Error).message, type: 'error' })
  }
}

export default definePlugin({
  search: term => {
    const { token, newTaskCommand, todayTaskCommand, xDayTaskCommand } = getSettings()

    if (!token) {
      return [{ id: 'no-token', title: lang.noTokenFound, subtitle: lang.noTokenHint, keywords: ['tds'] }]
    }

    const launcherItem = (id: string, title: string, command: string) => ({
      id,
      title,
      keywords: [`tds ${command}`],
      autocomplete: `tds ${command} `
    })

    const today = getArguments(term, todayTaskCommand)
    const view = getArguments(term, xDayTaskCommand)
    const text = getArguments(term, newTaskCommand)

    return [
      {
        ...launcherItem('today', lang.todayTasks, todayTaskCommand),
        subtitle: today,
        open: { app: 'today-tasks', props: { query: today } }
      },
      {
        ...launcherItem('view', lang.viewTasks, xDayTaskCommand),
        subtitle: view,
        open: { app: 'view-tasks', props: { query: view } }
      },
      {
        ...launcherItem('new', lang.newTask, newTaskCommand),
        subtitle: text,
        // Without a text there is nothing to create yet. Stays open to show the result.
        onSelect: text ? () => createTask(text) : undefined,
        keepOpen: true
      }
    ]
  },

  methods: {
    getTodayTasks: () => {
      const { token, showOverdue } = getSettings()
      return getTasks(token, showOverdue ? '(today | overdue)' : 'today')
    },
    findTasks: (query: string) => getTasks(getSettings().token, query),
    completeTask: (taskId: string) => closeTask(getSettings().token, taskId)
  }
})
