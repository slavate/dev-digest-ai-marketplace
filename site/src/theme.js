// Follows the system until the user switches. The colours use light-dark(), so `color-scheme` is all there is to set.
const { style } = document.documentElement;

export function restoreTheme() {
  try {
    style.colorScheme = localStorage.getItem('theme') ?? '';
  } catch {
    // storage is blocked, so the choice lasts until the page closes
  }
}

export function switchTheme() {
  const dark = style.colorScheme ? style.colorScheme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  style.colorScheme = dark ? 'light' : 'dark';
  try {
    localStorage.setItem('theme', style.colorScheme);
  } catch {
    // see above
  }
}
