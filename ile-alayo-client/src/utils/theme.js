// Light / dark mode.
// The choice is saved in the browser (localStorage) so it stays after a refresh.
// The first time someone visits, we follow their phone or computer setting.

const THEME_KEY = "ia_theme"

// Returns "light" or "dark"
export const getStartingTheme = () => {
    try {
        const saved = localStorage.getItem(THEME_KEY)
        if (saved == "light" || saved == "dark") {
            return saved
        }
    } catch {
        // storage unavailable — ignore
    }

    // Nothing saved yet: use the device setting
    if (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) {
        return "dark"
    }
    return "light"
}

// Puts the theme on the page and saves it.
// Bootstrap reads data-bs-theme, and our own colours in theme.css read it too.
export const applyTheme = (theme) => {
    document.documentElement.setAttribute("data-bs-theme", theme)
    try {
        localStorage.setItem(THEME_KEY, theme)
    } catch {
        // storage unavailable — ignore
    }
}
