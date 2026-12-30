/** Todoist, through its official SDK. Used by the worker only. */
import { TodoistApi, TodoistRequestError, type CustomFetch, type Task } from '@todoist/sdk'
import { lang } from './lang'

export type { Task }

/** The fetch of Bun, instead of the one the SDK brings for Node */
const bunFetch: CustomFetch = async (url, options = {}) => {
  const { timeout, ...init } = options
  const response = await fetch(url, {
    ...init,
    signal: init.signal ?? (timeout ? AbortSignal.timeout(timeout) : undefined)
  })

  return {
    ok: response.ok,
    status: response.status,
    statusText: response.statusText,
    headers: Object.fromEntries(response.headers),
    text: () => response.text(),
    json: () => response.json()
  }
}

/** An error with a message for the user */
const toUserError = (error: unknown) => {
  if (!(error instanceof TodoistRequestError)) return error as Error
  if (error.isAuthenticationError()) return new Error(lang.errorToken)
  // Without a status, Todoist was not reached
  if (!error.httpStatusCode) return new Error(lang.errorInternet)
  return new Error(`${lang.errorRequest} (${error.httpStatusCode})`)
}

const withApi = async <T>(token: string, use: (api: TodoistApi) => Promise<T>) => {
  try {
    return await use(new TodoistApi(token, { customFetch: bunFetch }))
  } catch (error) {
    throw toUserError(error)
  }
}

/** Tasks matching a Todoist filter query, from every page */
export const getTasks = (token: string, query: string) => withApi(token, async api => {
  const tasks: Task[] = []
  let cursor: string | null = null

  do {
    const page: Awaited<ReturnType<TodoistApi['getTasksByFilter']>> =
      await api.getTasksByFilter({ query, cursor, limit: 200 })
    tasks.push(...page.results)
    cursor = page.nextCursor
  } while (cursor)

  return tasks
})

/** Creates a task, understanding natural language: dates, labels, projects... */
export const quickAdd = (token: string, text: string) =>
  withApi(token, async api => { await api.quickAddTask({ text }) })

export const closeTask = (token: string, taskId: string) =>
  withApi(token, async api => { await api.closeTask(taskId) })
