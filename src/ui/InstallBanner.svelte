<script lang="ts">
  import { detectPlatform, isStandalone, type InstallPromptEvent } from '../pwa/install'

  const platform = detectPlatform(navigator.userAgent, navigator.maxTouchPoints)
  let visible = $state(!isStandalone() && sessionStorage.getItem('install-banner-hidden') !== '1')
  let prompt = $state<InstallPromptEvent | null>(null)

  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault()
    prompt = event as InstallPromptEvent
  })
  window.addEventListener('appinstalled', () => (visible = false))

  async function install() {
    if (!prompt) return
    await prompt.prompt()
    prompt = null
  }

  function hide() {
    sessionStorage.setItem('install-banner-hidden', '1')
    visible = false
  }
</script>

{#if visible}
  <aside class="banner" role="note">
    <p>
      <strong>Install Personae</strong> so your notes are safe — browsers may erase data of sites that
      are not installed.
      {#if platform === 'ios'}
        Tap <strong>Share</strong> → <strong>Add to Home Screen</strong>.
      {:else if !prompt}
        Use the browser menu → <strong>Install app</strong> / <strong>Add to Home screen</strong>.
      {/if}
    </p>
    <div class="actions">
      {#if prompt}<button class="primary" onclick={install}>Install</button>{/if}
      <button onclick={hide}>Later</button>
    </div>
  </aside>
{/if}

<style>
  .banner { border: 1px solid var(--gilt); border-radius: var(--radius); background: var(--paper-deep); padding: 0.75rem; margin-top: 0.75rem; font-size: 0.9rem; }
  .banner p { margin: 0 0 0.5rem; }
  .actions { display: flex; gap: 0.5rem; justify-content: flex-end; }
</style>
