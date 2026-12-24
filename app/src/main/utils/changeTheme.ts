type ThemeMode = 'light' | 'dark'
/**
 * Change current theme
 *
 */
export const changeTheme = (theme: ThemeMode) => {
  const isDark = theme === "dark"
  document.documentElement.classList.toggle("dark", isDark)
  document.body.classList.toggle("dark", isDark)
  document.documentElement.style.colorScheme = isDark ? "dark" : "light"
}
