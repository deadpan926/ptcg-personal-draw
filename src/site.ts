// Public hosts get the app alone. Personal hosts use a self-contained directory.
export const pages = import.meta.env.MODE === 'pages'
export const imageBase = import.meta.env.MODE === 'personal' ? './' : '../'
