import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import 'bootstrap/dist/css/bootstrap.min.css'
import 'bootstrap-icons/font/bootstrap-icons.css'
import 'leaflet/dist/leaflet.css'
import './styles/theme.css'
import './styles/app.css'
import App from './App.jsx'
import { configureStore } from '@reduxjs/toolkit'
import appSlice, { saveUserState } from './redux/appSlice.js'
import { Provider } from 'react-redux'

export const store = configureStore({
  reducer: appSlice
})

// keep the logged-in user saved between refreshes
store.subscribe(() => saveUserState(store.getState()))

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <Provider store={store}>
        <App />
      </Provider>
    </BrowserRouter>
  </StrictMode>,
)
