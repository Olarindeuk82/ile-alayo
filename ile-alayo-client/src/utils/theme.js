// Light / dark mode.
// The choice is saved in the browser (localStorage) so it stays after a refresh.
// first visit: follow the phone or computer setting

const THEME_KEY = "ia_theme"

// Returns "light" or "dark"
export const getStartingTheme = () => {
    try {
        const saved = localStorage.getItem(THEME_KEY)
        if (saved == "light" || saved == "dark") {
            return saved
        }
    } catch {
        // storage not available - ignore
    }

    // Nothing saved yet: use the device setting
    if (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) {
        return "dark"
    }
    return "light"
}

// Puts the theme on the page and saves it.
// Bootstrap reads data-bs-theme, theme.css colours read it too
export const applyTheme = (theme) => {
    document.documentElement.setAttribute("data-bs-theme", theme)
    try {
        localStorage.setItem(THEME_KEY, theme)
    } catch {
        // storage not available - ignore
    }
}
