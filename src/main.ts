import { mount } from 'svelte'
import './app.css'
import { lang } from './i18n'
import { startUpdateChecks } from './pwa/update'
import App from './ui/App.svelte'
import { trackKeyboard } from './ui/keyboard'
import { followSystemTheme } from './ui/theme'

startUpdateChecks()
trackKeyboard()
followSystemTheme()
lang.subscribe((l) => (document.documentElement.lang = l))

export default mount(App, { target: document.getElementById('app')! })
