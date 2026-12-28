export const THEME_STORAGE_KEY = 'paper-crane-theme'

// Runs in <head>, before the browser paints, so the page never flashes the
// wrong theme. It must pick the same theme as ThemeProvider: the device's on
// the landing page, and elsewhere the saved one, or the device's without one.
export const themeScript = `(function () {
  var saved = null
  try {
    if (location.pathname !== '/') saved = localStorage.getItem('${THEME_STORAGE_KEY}')
  } catch (error) {}
  var dark = saved
    ? saved !== 'light'
    : matchMedia('(prefers-color-scheme: dark)').matches
  var root = document.documentElement
  root.classList.toggle('dark', dark)
  root.style.colorScheme = dark ? 'dark' : 'light'
})()`
