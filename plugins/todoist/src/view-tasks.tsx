import { useMemo, useState } from 'react'
import { defineTaskApp, TaskList, useTasks, worker } from './task-list'

/** Time without typing before asking Todoist */
const DEBOUNCE_MS = 400

/** Tasks matching the Todoist filter written in the search bar */
const ViewTasks = ({ query }: { query: string }) => {
  const [filter, setFilter] = useState(query)
  const load = useMemo(
    () => filter.trim() ? () => worker().findTasks(filter.trim()) : undefined,
    [filter]
  )
  const { tasks, status, complete } = useTasks(load, DEBOUNCE_MS)

  return (
    <TaskList
      searchText={filter}
      onSearchTextChange={setFilter}
      tasks={tasks}
      status={status}
      onComplete={complete}
    />
  )
}

export default defineTaskApp(query => <ViewTasks query={query} />)
