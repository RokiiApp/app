import { useMemo, useState } from 'react'
import { defineTaskApp, TaskList, useTasks, worker } from './task-list'

const loadTodayTasks = () => worker().getTodayTasks()

/** Today tasks, filtered by their name while typing */
const TodayTasks = ({ query }: { query: string }) => {
  const [search, setSearch] = useState(query)
  const { tasks, status, complete } = useTasks(loadTodayTasks)

  const matching = useMemo(
    () => tasks.filter(task => task.content.toLowerCase().includes(search.toLowerCase())),
    [tasks, search]
  )

  return (
    <TaskList
      searchText={search}
      onSearchTextChange={setSearch}
      tasks={matching}
      status={status}
      onComplete={complete}
    />
  )
}

export default defineTaskApp(query => <TodayTasks query={query} />)
