import { apps, defineApp, getWorker, toast } from '@rokii/api/renderer'
import { ListItem, ListLayout, ResultsList } from '@rokii/ui'
import '@rokii/ui/dist/index.css'
import { useEffect, useState, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import icon from '../assets/icon.png'
import { lang } from './lang'
import type { Task } from './todoist'
import type plugin from './worker'

export const worker = () => getWorker<typeof plugin>()

const showError = (error: unknown) =>
  toast.show({ message: error instanceof Error ? error.message : String(error), type: 'error' })

/** Loads tasks again whenever `load` changes, after `delay` milliseconds */
export const useTasks = (load: (() => Promise<Task[]>) | undefined, delay = 0) => {
  const [tasks, setTasks] = useState<Task[]>([])
  const [status, setStatus] = useState('')

  useEffect(() => {
    let cancelled = false
    setTasks([])
    setStatus(load ? lang.searching : lang.enterFilter)
    if (!load) return

    const timer = setTimeout(() => {
      load().then(
        found => {
          if (cancelled) return
          setTasks(found)
          setStatus(lang.noTasks)
          console.log(found)
        },
        error => {
          if (!cancelled) setStatus((error as Error).message)
        }
      )
    }, delay)

    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [load, delay])

  const complete = async (task: Task) => {
    try {
      await worker().completeTask(task.id)
      setTasks(current => current.filter(({ id }) => id !== task.id))
      await toast.show({ message: lang.taskCompleted, type: 'success' })
    } catch (error) {
      await showError(error)
    }
  }

  return { tasks, status, complete }
}

const getTaskHour = ({ due }: Task) => due?.date.includes('T')
  ? `⌛ ${new Date(due.date).toTimeString().slice(0, 5)}`
  : undefined

type TaskListProps = {
  searchText: string
  onSearchTextChange: (text: string) => void
  tasks: Task[]
  /** Shown when there are no tasks */
  status: string
  onComplete: (task: Task) => void
}

export const TaskList = ({ searchText, onSearchTextChange, tasks, status, onComplete }: TaskListProps) => (
  <ListLayout searchText={searchText} onSearchTextChange={onSearchTextChange} onBack={() => void apps.close()}>
    <ResultsList
      items={tasks}
      getItemKey={task => task.id}
      onSelect={onComplete}
      emptyContent={<ListItem title={status} />}
      itemContent={(task, _index, isSelected) => (
        <ListItem
          isSelected={isSelected}
          icon={icon}
          title={task.content}
          subtitle={getTaskHour(task) ?? lang.completeHint}
        />
      )}
    />
  </ListLayout>
)

/** An app whose search bar starts with the `query` it was opened with */
export const defineTaskApp = (render: (query: string) => ReactNode) =>
  defineApp<{ query?: string }>((container, { props }) => {
    const root = createRoot(container)
    root.render(render(props.query ?? ''))
    return () => queueMicrotask(() => root.unmount())
  })
