<script lang="ts">
  import { onMount } from 'svelte'
  import { BACKUP_MIME, BackupError, backupFileName, type BackupFormat, countLiveEntries, createBackup, madeBeforeStatus, parseBackup, type BackupFile } from '../domain/backup'
  import { daysAgo } from '../domain/reminder'
  import { canShareFiles, downloadFile, shareFile } from '../pwa/share'
  import { checkForUpdate, reloadToUpdate, updateReady } from '../pwa/update'
  import { persistState, type PersistState } from '../storage/persist'
  import { KEEP_AWAKE, LAST_BACKUP_AT, type Repo } from '../storage/repo'
  import { keepAwake, wakeLockSupported } from '../pwa/wakeLock'
  import { THEME_CHOICES, THEME_LABEL, type ThemeChoice } from '../domain/theme'
  import { setThemeChoice, themeChoice } from './theme'

  let { repo, onImported }: { repo: Repo; onImported: () => Promise<void> } = $props()

  let json = $state('')
  let canShare = $state(false)
  let lastBackupAt = $state<number | undefined>()
  let storage = $state<PersistState | null>(null)
  let message = $state('')
  let error = $state('')
  // Raw: IndexedDB cannot store Svelte's reactive proxies.
  let pending = $state.raw<BackupFile | null>(null)
  let updateStatus = $state('')
  let trashCount = $state(0)
  let picker: HTMLInputElement
  let theme = $state<ThemeChoice>(themeChoice())

  const canKeepAwake = wakeLockSupported()
  let awake = $state(false)

  async function setAwake(on: boolean) {
    awake = on
    await repo.setFlag(KEEP_AWAKE, on)
    await keepAwake().set(on)
  }

  function pickTheme(choice: ThemeChoice) {
    theme = choice
    setThemeChoice(choice)
  }

  // The data is read ahead of time: iOS only opens the share sheet straight from a tap.
  async function prepare() {
    json = JSON.stringify(createBackup(await repo.exportData()))
    canShare = canShareFiles(backupFile('txt'))
    lastBackupAt = await repo.getSetting<number>(LAST_BACKUP_AT)
    trashCount = (await repo.listTrash()).length
  }

  onMount(async () => {
    awake = await repo.getFlag(KEEP_AWAKE)
    await prepare()
    storage = await persistState()
  })

  function backupFile(format: BackupFormat): File {
    return new File([json], backupFileName(new Date(), format), { type: BACKUP_MIME[format] })
  }

  async function backedUp() {
    const now = Date.now()
    await repo.setSetting(LAST_BACKUP_AT, now)
    lastBackupAt = now
    message = 'Backup made.'
  }

  async function send() {
    if (!json) return
    error = message = ''
    try {
      if ((await shareFile(backupFile('txt'))) === 'sent') await backedUp()
    } catch (e) {
      error = `Could not share: ${(e as Error).message}`
    }
  }

  async function save() {
    if (!json) return
    error = message = ''
    downloadFile(backupFile('json'))
    await backedUp()
  }

  async function picked() {
    const chosen = picker.files?.[0]
    picker.value = ''
    if (!chosen) return
    error = message = ''
    pending = null
    try {
      pending = parseBackup(await chosen.text())
    } catch (e) {
      error = e instanceof BackupError ? e.message : `Could not read the file: ${(e as Error).message}`
    }
  }

  async function run(task: (backup: BackupFile) => Promise<string>) {
    if (!pending) return
    error = message = ''
    try {
      message = await task(pending)
      pending = null
      await onImported()
      await prepare()
    } catch (e) {
      error = `Import failed, nothing was changed: ${(e as Error).message}`
    }
  }

  function merge() {
    return run(async (backup) => {
      const stats = await repo.importMerge(backup, madeBeforeStatus(backup))
      return `Imported: ${stats.added} new, ${stats.updated} updated, ${stats.unchanged} already up to date.`
    })
  }

  function replace() {
    if (!confirm('Replace ALL data on this device with the backup? Characters that are not in the backup will be lost.')) return
    return run(async (backup) => {
      await repo.importReplace(backup, madeBeforeStatus(backup))
      return 'All data replaced with the backup.'
    })
  }

  async function check() {
    updateStatus = 'Checking…'
    const checked = await checkForUpdate().catch(() => false)
    if (!checked) updateStatus = 'Cannot check now: offline or not installed from the web.'
    else updateStatus = $updateReady ? '' : 'No new version found.'
  }

  const date = (t: number) => new Date(t).toLocaleString()
</script>

<nav><a href="#/" class="back">‹ All characters</a></nav>

<h1 class="small-caps">Settings</h1>

{#if message}<p class="message" role="status">{message}</p>{/if}
{#if error}<p class="error" role="alert">{error}</p>{/if}

<section>
  <h2 class="small-caps">Backup</h2>
  <p class="hint">
    Last backup: <strong>{lastBackupAt ? daysAgo(lastBackupAt, Date.now()) : 'never'}</strong>.
    Your notes live only on this phone. Send the backup to yourself — e.g. Telegram “Saved Messages” — to keep
    it safe or to move it to another device.
  </p>
  <div class="buttons">
    {#if canShare}<button class="primary" onclick={send} disabled={!json}>Send backup…</button>{/if}
    <button class={canShare ? '' : 'primary'} onclick={save} disabled={!json}>Save backup file</button>
  </div>
</section>

<section>
  <h2 class="small-caps">Import</h2>
  <p class="hint">Open a backup file from another device or an older backup.</p>
  <!-- No accept filter: Android pickers grey out files a messenger saved with an unknown type. -->
  <input bind:this={picker} type="file" onchange={picked} hidden />
  <button onclick={() => picker.click()}>Choose backup file…</button>

  {#if pending}
    <div class="pending">
      <p>
        Backup from <strong>{pending.exportedAt ? date(pending.exportedAt) : 'unknown date'}</strong>
        with <strong>{countLiveEntries(pending)}</strong> characters.
      </p>
      <p class="hint">
        <strong>Merge</strong> keeps everything here and adds what is new; the newer version of each character wins.
      </p>
      <div class="buttons">
        <button class="primary" onclick={merge}>Merge</button>
        <button class="danger" onclick={replace}>Replace all</button>
        <button onclick={() => (pending = null)}>Cancel</button>
      </div>
    </div>
  {/if}
</section>

<section>
  <h2 class="small-caps">Trash</h2>
  <p class="hint">Deleted books and entries can be restored for 30 days.</p>
  <a class="button" href="#/trash">Open Trash{trashCount ? ` (${trashCount})` : ''}</a>
</section>

<section>
  <h2 class="small-caps" id="theme-label">Theme</h2>
  <div class="segments" role="radiogroup" aria-labelledby="theme-label">
    {#each THEME_CHOICES as choice (choice)}
      <label class:on={theme === choice}>
        <input type="radio" name="theme" value={choice} checked={theme === choice} onchange={() => pickTheme(choice)} />
        {THEME_LABEL[choice]}
      </label>
    {/each}
  </div>
  <p class="hint">System follows the phone's day and night setting. Saved on this device only.</p>
</section>

{#if canKeepAwake}
  <section>
    <h2 class="small-caps">Screen</h2>
    <label class="check">
      <input type="checkbox" checked={awake} onchange={(e) => setAwake(e.currentTarget.checked)} />
      Keep screen awake
    </label>
    <p class="hint">The screen stays on while the app is open. Uses more battery. Saved on this device only.</p>
  </section>
{/if}

<section>
  <h2 class="small-caps">Storage</h2>
  <p class="hint">
    {#if storage === 'persisted'}
      Protected: the browser will not erase your data to free space.
    {:else if storage === 'not-persisted'}
      Not protected: the browser may erase data when space is low. Install the app and make backups.
    {:else if storage === 'unsupported'}
      This browser does not report storage protection. Make backups.
    {/if}
  </p>
</section>

<section>
  <h2 class="small-caps">App</h2>
  <p class="hint">Version {__APP_VERSION__}</p>
  {#if $updateReady}
    <button class="primary" onclick={reloadToUpdate}>Reload to update</button>
  {:else}
    <button onclick={check}>Check for updates</button>
  {/if}
  {#if updateStatus}<p class="hint">{updateStatus}</p>{/if}
</section>

<style>
  nav { padding: 0.75rem 0; }
  .back { text-decoration: none; color: var(--accent); display: inline-block; min-height: var(--tap); line-height: var(--tap); }
  h1 { font-size: 1.6rem; margin: 0 0 0.5rem; border-bottom: 2px solid var(--gilt); }
  h2 { font-size: 1.1rem; color: var(--ink-faded); margin: 0 0 0.4rem; }
  section { margin-top: 1.5rem; }
  .hint { color: var(--ink-faded); font-size: 0.95rem; margin: 0 0 0.6rem; }
  .buttons { display: flex; flex-wrap: wrap; gap: 0.5rem; }
  .pending { margin-top: 0.75rem; padding: 0.75rem; border: 1px solid var(--gilt); border-radius: var(--radius); background: var(--paper-deep); }
  .pending p { margin: 0 0 0.5rem; }
  .danger { color: var(--danger); }
  .button {
    display: inline-grid; place-items: center; min-height: var(--tap); padding: 0 1rem; text-decoration: none;
    border: 1px solid var(--rule); border-radius: var(--radius); background: var(--paper-deep);
  }
  .message { padding: 0.5rem 0.75rem; border-left: 3px solid var(--gilt); background: var(--paper-deep); }
  .error { color: var(--danger); }
  .segments { display: grid; grid-template-columns: repeat(3, 1fr); margin-bottom: 0.5rem; border: 1px solid var(--edge); border-radius: var(--radius); overflow: hidden; }
  .segments label {
    position: relative; display: grid; place-items: center; min-height: var(--tap); cursor: pointer;
    color: var(--ink-faded); border-left: 1px solid var(--edge);
  }
  .segments label:first-child { border-left: none; }
  .segments label.on { background: var(--accent); color: var(--accent-ink); font-weight: 600; }
  .segments label:has(input:focus-visible) { outline: 2px solid var(--gilt); outline-offset: -3px; }
  .check { display: flex; align-items: center; gap: 0.5rem; min-height: var(--tap); cursor: pointer; }
  .check input { width: 1.2rem; min-height: 1.2rem; height: 1.2rem; flex: none; }
  .segments input { position: absolute; inset: 0; opacity: 0; width: 100%; height: 100%; min-height: 0; margin: 0; cursor: pointer; }
</style>
