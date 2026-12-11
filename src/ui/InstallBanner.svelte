<script lang="ts">
  import { t } from '../i18n'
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
      <strong>{$t('install.title')}</strong> {$t('install.why')}
      {#if platform === 'ios'}
        {$t('install.iosTap')} <strong>{$t('install.iosShare')}</strong> → <strong>{$t('install.iosAdd')}</strong>.
      {:else if !prompt}
        {$t('install.menu')} → <strong>{$t('install.menuInstall')}</strong> / <strong>{$t('install.menuAdd')}</strong>.
      {/if}
    </p>
    <div class="actions">
      {#if prompt}<button class="primary" onclick={install}>{$t('install.install')}</button>{/if}
      <button onclick={hide}>{$t('install.later')}</button>
    </div>
  </aside>
{/if}

<style>
  .banner { border: 1px solid var(--gilt); border-radius: var(--radius); background: var(--paper-deep); padding: 0.75rem; margin-top: 0.75rem; font-size: 0.9rem; }
  .banner p { margin: 0 0 0.5rem; }
  .actions { display: flex; gap: 0.5rem; justify-content: flex-end; }
</style>
