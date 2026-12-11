import { mount } from 'svelte'
import './app.css'
import { startUpdateChecks } from './pwa/update'
import App from './ui/App.svelte'
import { trackKeyboard } from './ui/keyboard'
import { followSystemTheme } from './ui/theme'

startUpdateChecks()
trackKeyboard()
followSystemTheme()

export default mount(App, { target: document.getElementById('app')! })
