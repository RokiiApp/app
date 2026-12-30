const en = {
  noTokenFound: 'No token found :(',
  noTokenHint: 'Set your API token in the Todoist plugin settings',
  newTask: 'Todoist: New Task',
  todayTasks: 'Todoist: Today Tasks',
  viewTasks: 'Todoist: View Someday Tasks',
  searching: 'Searching tasks...',
  noTasks: 'No tasks found',
  enterFilter: 'Enter a filter, please.',
  completeHint: 'Press Enter to complete',
  taskCreated: 'Task Created',
  taskCompleted: 'Task Completed!',
  errorInternet: 'No internet connection',
  errorToken: 'Please check the token in the Todoist plugin settings',
  errorRequest: 'Todoist rejected the request'
}

const es: typeof en = {
  noTokenFound: 'No se ha encontrado un token :(',
  noTokenHint: 'Añade tu token de la API en los ajustes del plugin Todoist',
  newTask: 'Todoist: Nueva tarea',
  todayTasks: 'Todoist: Tareas de hoy',
  viewTasks: 'Todoist: Ver tareas de otro día',
  searching: 'Buscando tareas...',
  noTasks: 'No se han encontrado tareas',
  enterFilter: 'Introduce un filtro, por favor.',
  completeHint: 'Pulsa Enter para completar',
  taskCreated: 'Tarea creada',
  taskCompleted: '¡Tarea completada!',
  errorInternet: 'Sin conexión a internet',
  errorToken: 'Revisa el token en los ajustes del plugin Todoist',
  errorRequest: 'Todoist ha rechazado la petición'
}

const fr: typeof en = {
  noTokenFound: 'Aucun token trouvé :(',
  noTokenHint: "Ajoutez votre token d'API dans les réglages du plugin Todoist",
  newTask: 'Todoist : Nouvelle tâche',
  todayTasks: "Todoist : Tâches d'aujourd'hui",
  viewTasks: "Todoist : Voir les tâches d'un autre jour",
  searching: 'Recherche des tâches...',
  noTasks: 'Aucune tâche trouvée',
  enterFilter: 'Saisissez un filtre, s’il vous plaît.',
  completeHint: 'Appuyez sur Entrée pour terminer',
  taskCreated: 'Tâche créée',
  taskCompleted: 'Tâche terminée !',
  errorInternet: 'Pas de connexion internet',
  errorToken: 'Vérifiez le token dans les réglages du plugin Todoist',
  errorRequest: 'Todoist a refusé la requête'
}

// Also available in workers, where `navigator.language` is not
const [language] = new Intl.DateTimeFormat().resolvedOptions().locale.split('-')

export const lang = ({ en, es, fr } as Record<string, typeof en>)[language!] ?? en
