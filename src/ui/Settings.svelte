<script lang="ts">
  import { onMount, tick } from 'svelte'
  import { BACKUP_MIME, BackupError, backupFileName, type BackupFormat, countLiveEntries, createBackup, madeBeforeStatus, parseBackup, type BackupFile } from '../domain/backup'
  import { daysSince } from '../domain/reminder'
  import { snapshotFileName, snapshotShown, type Snapshot } from '../domain/snapshot'
  import { TRASH_DAYS } from '../domain/trash'
  import { t } from '../i18n'
  import { detectPlatform, isStandalone } from '../pwa/install'
  import { canShareFiles, downloadFile, shareFile } from '../pwa/share'
  import { takeSharedFile } from '../pwa/shareTarget'
  import { checkForUpdate, reloadToUpdate, updateReady } from '../pwa/update'
  import { persistState, type PersistState } from '../storage/persist'
  import { KEEP_AWAKE, LAST_BACKUP_AT, type Repo } from '../storage/repo'
  import { wakeLockBrokenOnIos, wakeLockSupported } from '../pwa/wakeLock'
  import { keepAwakeChoice } from './awake'
  import { THEME_CHOICES, type ThemeChoice } from '../domain/theme'
  import { LANGUAGE_CHOICES, type LanguageChoice } from '../domain/language'
  import { languageChoice, setLanguageChoice } from './language'
  import { setThemeChoice, themeChoice } from './theme'

  let {
    repo,
    onImported,
    shared = false,
  }: {
    repo: Repo
    onImported: () => Promise<void>
    /** Opened by the Android share target: a shared file waits to be imported. */
    shared?: boolean
  } = $props()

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
  /** The latest copy and its parsed file; unset once 30 days old (the copy is kept). */
  let snapshot = $state.raw<Snapshot | undefined>()
  let snapshotFile = $state.raw<BackupFile | undefined>()
  let picker: HTMLInputElement
  let pendingBox = $state<HTMLDivElement>()
  /** iOS cannot share a file to a web app: the file goes through Files. */
  const ios = detectPlatform(navigator.userAgent, navigator.maxTouchPoints) === 'ios'
  let theme = $state<ThemeChoice>(themeChoice())
  let language = $state<LanguageChoice>(languageChoice())

  const canKeepAwake = wakeLockSupported()
  /** Old iOS grants the lock to an installed app but lets the screen sleep. */
  const awakeBroken = wakeLockBrokenOnIos(navigator.userAgent, isStandalone())
  let awake = $state(false)

  async function setAwake(on: boolean) {
    awake = on
    await repo.setFlag(KEEP_AWAKE, on)
    keepAwakeChoice.set(on)
  }

  function pickLanguage(choice: LanguageChoice) {
    language = choice
    setLanguageChoice(choice)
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
    const copy = await repo.latestSnapshot()
    snapshot = copy && snapshotShown(copy, Date.now()) ? copy : undefined
    try {
      snapshotFile = snapshot && parseBackup(snapshot.text)
    } catch {
      snapshotFile = undefined
    }
  }

  onMount(async () => {
    awake = await repo.getFlag(KEEP_AWAKE)
    await prepare()
    if (shared) await openShared()
    storage = await persistState()
  })

  /** Takes the file the share target kept and offers it like a picked one. Nothing imports without a tap. */
  async function openShared() {
    // A reload must not look for the file again.
    history.replaceState(null, '', '#/settings')
    const file = 'caches' in window ? await takeSharedFile(caches, new URL(import.meta.env.BASE_URL, location.href).href) : undefined
    if (!file) {
      error = $t('settings.sharedMissing')
      return
    }
    await read(file)
    await tick()
    pendingBox?.scrollIntoView({ block: 'center' })
  }

  function backupFile(format: BackupFormat): File {
    return new File([json], backupFileName(new Date(), format), { type: BACKUP_MIME[format] })
  }

  async function backedUp() {
    const now = Date.now()
    await repo.setSetting(LAST_BACKUP_AT, now)
    lastBackupAt = now
    message = $t('settings.backupMade')
  }

  async function send() {
    if (!json) return
    error = message = ''
    try {
      if ((await shareFile(backupFile('txt'))) === 'sent') await backedUp()
    } catch (e) {
      error = $t('settings.shareFailed', { error: (e as Error).message })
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
    if (chosen) await read(chosen)
  }

  async function read(chosen: File) {
    error = message = ''
    pending = null
    try {
      pending = parseBackup(await chosen.text())
    } catch (e) {
      error = e instanceof BackupError ? $t(`backupError.${e.problem}`, { field: e.field }) : $t('settings.readFailed', { error: (e as Error).message })
    }
  }

  async function run(task: (backup: BackupFile) => Promise<string>, backup = pending) {
    if (!backup) return
    error = message = ''
    try {
      message = await task(backup)
      pending = null
      await onImported()
      await prepare()
    } catch (e) {
      error = $t('settings.importFailed', { error: (e as Error).message })
    }
  }

  function merge() {
    return run(async (backup) => {
      const stats = await repo.importMerge(backup, madeBeforeStatus(backup))
      return $t('settings.imported', { added: stats.added, updated: stats.updated, unchanged: stats.unchanged })
    })
  }

  function replace() {
    if (!confirm($t('settings.confirmReplace'))) return
    return run(async (backup) => {
      // The data now on the device becomes the latest copy, so a wrong file can be undone.
      await repo.importReplace(backup, madeBeforeStatus(backup), { appVersion: __APP_VERSION__ })
      return $t('settings.replaced')
    })
  }

  function saveSnapshot() {
    if (!snapshot) return
    downloadFile(new File([snapshot.text], snapshotFileName(snapshot), { type: BACKUP_MIME.json }))
  }

  function restoreSnapshot() {
    if (!snapshotFile || !confirm($t('snapshot.confirm'))) return
    return run(async (backup) => {
      await repo.importReplace(backup, madeBeforeStatus(backup))
      return $t('snapshot.restored')
    }, snapshotFile)
  }

  async function check() {
    updateStatus = $t('settings.checking')
    const checked = await checkForUpdate().catch(() => false)
    if (!checked) updateStatus = $t('settings.cannotCheck')
    else updateStatus = $updateReady ? '' : $t('settings.noUpdate')
  }

</script>

<nav><a href="#/" class="back">‹ {$t('list.all.character')}</a></nav>

<h1 class="small-caps">{$t('settings.title')}</h1>

{#if message}<p class="message" role="status">{message}</p>{/if}
{#if error}<p class="error" role="alert">{error}</p>{/if}

<section>
  <h2 class="small-caps">{$t('settings.backup')}</h2>
  <p class="hint">
    {$t('settings.lastBackup')} <strong>{lastBackupAt ? $t.daysAgo(daysSince(lastBackupAt, Date.now())) : $t('settings.never')}</strong>.
    {$t('settings.backupHint')}
  </p>
  <div class="buttons">
    {#if canShare}<button class="primary" onclick={send} disabled={!json}>{$t('settings.send')}</button>{/if}
    <button class={canShare ? '' : 'primary'} onclick={save} disabled={!json}>{$t('settings.save')}</button>
  </div>
</section>

<section>
  <h2 class="small-caps">{$t('settings.import')}</h2>
  <p class="hint">{$t('settings.importHint')}</p>
  {#if ios}<p class="hint">{$t('settings.importHintIos')}</p>{/if}
  <!-- No accept filter: Android pickers grey out files a messenger saved with an unknown type. -->
  <input bind:this={picker} type="file" onchange={picked} hidden />
  <button onclick={() => picker.click()}>{$t('settings.choose')}</button>

  {#if pending}
    <div class="pending" bind:this={pendingBox}>
      <p>
        {$t('settings.pendingFrom')} <strong>{pending.exportedAt ? $t.dateTime(pending.exportedAt) : $t('settings.unknownDate')}</strong>
        {$t('settings.pendingWith')} <strong>{$t.number(countLiveEntries(pending))}</strong> {$t('settings.pendingCharacters', { n: countLiveEntries(pending) })}.
      </p>
      <p class="hint">
        <strong>{$t('settings.merge')}</strong> {$t('settings.mergeHint')}
      </p>
      <div class="buttons">
        <button class="primary" onclick={merge}>{$t('settings.merge')}</button>
        <button class="danger" onclick={replace}>{$t('settings.replaceAll')}</button>
        <button onclick={() => (pending = null)}>{$t('common.cancel')}</button>
      </div>
    </div>
  {/if}
</section>

{#if snapshot && snapshotFile}
  <section>
    <h2 class="small-caps">{$t(`snapshot.title.${snapshot.reason}`)}</h2>
    <p class="hint">
      {$t(`snapshot.hint.${snapshot.reason}`, { date: $t.dateTime(snapshot.takenAt), version: snapshot.appVersion, n: countLiveEntries(snapshotFile) })}
    </p>
    <div class="buttons">
      <button onclick={saveSnapshot}>{$t('snapshot.save')}</button>
      <button class="danger" onclick={restoreSnapshot}>{$t('snapshot.restore')}</button>
    </div>
  </section>
{/if}

<section>
  <h2 class="small-caps">{$t('trash.title')}</h2>
  <p class="hint">{$t('settings.trashHint', { n: TRASH_DAYS })}</p>
  <a class="button" href="#/trash">{$t('settings.openTrash')}{trashCount ? ` (${$t.number(trashCount)})` : ''}</a>
</section>

<section>
  <h2 class="small-caps" id="language-label">{$t('settings.language')}</h2>
  <div class="segments" role="radiogroup" aria-labelledby="language-label">
    {#each LANGUAGE_CHOICES as choice (choice)}
      <label class:on={language === choice} lang={choice === 'system' ? undefined : choice}>
        <input type="radio" name="language" value={choice} checked={language === choice} onchange={() => pickLanguage(choice)} />
        {$t(`language.${choice}`)}
      </label>
    {/each}
  </div>
  <p class="hint">{$t('settings.languageHint')}</p>
</section>

<section>
  <h2 class="small-caps" id="theme-label">{$t('settings.theme')}</h2>
  <div class="segments" role="radiogroup" aria-labelledby="theme-label">
    {#each THEME_CHOICES as choice (choice)}
      <label class:on={theme === choice}>
        <input type="radio" name="theme" value={choice} checked={theme === choice} onchange={() => pickTheme(choice)} />
        {$t(`theme.${choice}`)}
      </label>
    {/each}
  </div>
  <p class="hint">{$t('settings.themeHint')}</p>
</section>

{#if canKeepAwake}
  <section>
    <h2 class="small-caps">{$t('settings.screen')}</h2>
    <label class="check">
      <input type="checkbox" checked={awake} onchange={(e) => setAwake(e.currentTarget.checked)} />
      {$t('settings.keepAwake')}
    </label>
    <p class="hint">{$t('settings.keepAwakeHint')}</p>
    {#if awakeBroken}<p class="hint">{$t('settings.keepAwakeOldIos')}</p>{/if}
  </section>
{/if}

<section>
  <h2 class="small-caps">{$t('settings.storage')}</h2>
  <p class="hint">
    {#if storage === 'persisted'}
      {$t('settings.persisted')}
    {:else if storage === 'not-persisted'}
      {$t('settings.notPersisted')}
    {:else if storage === 'unsupported'}
      {$t('settings.persistUnsupported')}
    {/if}
  </p>
</section>

<section>
  <h2 class="small-caps">{$t('settings.app')}</h2>
  <p class="hint">{$t('settings.version', { version: __APP_VERSION__ })}</p>
  {#if $updateReady}
    <button class="primary" onclick={reloadToUpdate}>{$t('settings.reloadToUpdate')}</button>
  {:else}
    <button onclick={check}>{$t('settings.checkUpdates')}</button>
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
