import { mount } from 'svelte'
import './app.css'
import { startUpdateChecks } from './pwa/update'
import App from './ui/App.svelte'
import { trackKeyboard } from './ui/keyboard'

startUpdateChecks()
trackKeyboard()

export default mount(App, { target: document.getElementById('app')! })
