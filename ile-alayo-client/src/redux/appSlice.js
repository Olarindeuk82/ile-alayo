import { createSlice } from "@reduxjs/toolkit";

// The logged-in user is kept in localStorage so it survives a page refresh.
// The login token itself is kept in a cookie (see Login.jsx).
const STORAGE_KEY = "ia_state"

const loadSaved = () => {
    try {
        const saved = JSON.parse(localStorage.getItem(STORAGE_KEY))
        return saved || {}
    } catch {
        return {}
    }
}

export const saveUserState = (state) => {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({
            user: state.user
        }))
    } catch {
        // storage unavailable — ignore
    }
}

const saved = loadSaved()

export const appSlice = createSlice({
    name: "appSlice",
    initialState: {
        user: saved.user || null
    },
    reducers: {
        // Save the user after login, register or any profile change
        setUser: (state, actions) => {
            state.user = actions.payload
        },

        logoutUser: (state) => {
            state.user = null
        }
    }
})

export default appSlice.reducer;
export const { setUser, logoutUser } = appSlice.actions
