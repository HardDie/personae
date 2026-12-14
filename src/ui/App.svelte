<script lang="ts">
  import { shouldAskOnLaunch } from '../domain/readingStatus'
  import { snapshotFileName, type Snapshot } from '../domain/snapshot'
  import { downloadFile } from '../pwa/share'
  import type { Work } from '../domain/types'
  import { updateReady, reloadToUpdate } from '../pwa/update'
  import { parseHash } from '../router'
  import { t } from '../i18n'
  import { db } from '../storage/db'
  import { requestPersistence } from '../storage/persist'
  import { createRepo, KEEP_AWAKE } from '../storage/repo'
  import { keepAwake, wakeLockSupported } from '../pwa/wakeLock'
  import BackupReminder from './BackupReminder.svelte'
  import BulkAdd from './BulkAdd.svelte'
  import EntryCard from './EntryCard.svelte'
  import GraphScreen from './GraphScreen.svelte'
  import Home from './Home.svelte'
  import InstallBanner from './InstallBanner.svelte'
  import Library from './Library.svelte'
  import RelationPicker from './RelationPicker.svelte'
  import SeriesGraph from './SeriesGraph.svelte'
  import Settings from './Settings.svelte'
  import MergePicker from './MergePicker.svelte'
  import ReadingPicker from './ReadingPicker.svelte'
  import { readingMode } from './readingMode'
  import { keepAwakeChoice } from './awake'
  import { toast } from './toast'
  import Trash from './Trash.svelte'
  import WorkCard from './WorkCard.svelte'

  const repo = createRepo(db)
  let ready = $state(false)
  let error = $state('')
  /** The copy from before an upgrade, offered when the database fails to open. */
  let rescue = $state.raw<Snapshot | undefined>()
  let route = $state(parseHash(location.hash))
  /** Works offered by the launch picker; null when it is not shown. */
  let launchPick = $state.raw<Work[] | null>(null)

  window.addEventListener('hashchange', () => {
    route = parseHash(location.hash)
    launchPick = null // any navigation answers the question
  })

  /**
   * A fresh launch into Home asks which Reading work it is, if there are two or
   * more. Deep links and resume from background never ask.
   */
  async function askOnLaunch() {
    if (route.name !== 'home') return
    const choices = await repo.launchChoices()
    if (shouldAskOnLaunch(choices)) launchPick = choices
  }

  let launched = false

  async function loadUniverse() {
    try {
      // Opens through the repo: an older database is copied before its upgrade.
      await repo.open(__APP_VERSION__)
      if (!launched) {
        launched = true
        await askOnLaunch()
        keepAwakeChoice.set(await repo.getFlag(KEEP_AWAKE))
      }
      ready = true
    } catch (e) {
      error = $t('app.storageError', { error: String((e as Error)?.message ?? e) })
      rescue = await repo.latestSnapshot().catch(() => undefined)
    }
  }

  // The screen stays on only while reading, and only when the reader asked for it.
  const canKeepAwake = wakeLockSupported()
  $effect(() => {
    const on = $keepAwakeChoice && $readingMode
    if (canKeepAwake) void keepAwake().set(on)
  })

  loadUniverse()
  requestPersistence().catch(() => {})
</script>

<div class="page">
  <header>
    <a href="#/" class="brand"><img src="favicon.svg" alt="" width="28" height="28" /> <span class="small-caps">Personae</span></a>
    <!-- Reading mode keeps the reader on the book: no way out to Settings. -->
    {#if !$readingMode}<a href="#/settings" class="settings-link" aria-label={$t('settings.title')}>⚙</a>{/if}
  </header>

  {#if $updateReady}
    <aside class="update">
      <span>{$t('app.updateReady')}</span>
      <button class="primary" onclick={reloadToUpdate}>{$t('app.reload')}</button>
    </aside>
  {/if}

  <InstallBanner />
  <!-- Only once open: an early read would open the database before its copy is taken. -->
  {#if ready && route.name === 'home' && !launchPick}<BackupReminder {repo} />{/if}

  <main>
    {#if error}
      <p class="error">{error}</p>
      {#if rescue}
        {@const copy = rescue}
        <p>{$t(`app.snapshotHint.${copy.reason}`, { date: $t.dateTime(copy.takenAt) })}</p>
        <button class="primary" onclick={() => downloadFile(new File([copy.text], snapshotFileName(copy), { type: 'application/json' }))}>
          {$t('snapshot.save')}
        </button>
      {/if}
    {:else if ready}
      {#if route.name === 'entry'}
        {#key route.id}<EntryCard {repo} id={route.id} />{/key}
      {:else if route.name === 'relate'}
        {#key route.id + (route.role ?? '')}<RelationPicker {repo} id={route.id} preset={route.role} />{/key}
      {:else if route.name === 'work'}
        {#key route.id}<WorkCard {repo} id={route.id} />{/key}
      {:else if route.name === 'graph' || route.name === 'tree'}
        {#key route.name + route.id}<GraphScreen {repo} id={route.id} mode={route.name} />{/key}
      {:else if route.name === 'universe'}
        <!-- Full screen is a step in history, not a new screen: the graph stays drawn. -->
        {#key route.id}<SeriesGraph {repo} id={route.id} full={route.full} />{/key}
      {:else if route.name === 'merge'}
        {#key route.id}<MergePicker {repo} id={route.id} />{/key}
      {:else if route.name === 'trash'}
        <Trash {repo} />
      {:else if route.name === 'bulk'}
        <BulkAdd {repo} />
      {:else if route.name === 'library'}
        <Library {repo} />
      {:else if route.name === 'settings'}
        <Settings {repo} onImported={loadUniverse} shared={route.shared ?? false} />
      {:else if launchPick}
        <ReadingPicker {repo} choices={launchPick} onPicked={() => (launchPick = null)} />
      {:else}
        <Home {repo} />
      {/if}
    {/if}
  </main>

  <footer>v{__APP_VERSION__}</footer>
</div>

{#if $toast}
  <div class="toast" role="status">
    <span>{$toast.message}</span>
    {#if $toast.action}
      <button onclick={() => { $toast?.action?.(); toast.set(null) }}>{$toast.actionLabel}</button>
    {/if}
  </div>
{/if}

<style>
  .page { max-width: 40rem; margin: 0 auto; padding: 0 1rem calc(4rem + var(--bar-height, 0px)); }
  header { display: flex; align-items: center; justify-content: space-between; padding-top: 0.75rem; border-bottom: 1px solid var(--rule); padding-bottom: 0.5rem; }
  .brand { display: flex; align-items: center; gap: 0.5rem; min-height: var(--tap); text-decoration: none; font-size: 1.3rem; font-weight: 600; }
  .brand img { border-radius: 4px; }
  .settings-link { text-decoration: none; font-size: 1.4rem; color: var(--ink-faded); min-width: var(--tap); min-height: var(--tap); display: grid; place-items: center; }
  .update { display: flex; align-items: center; justify-content: space-between; gap: 0.5rem; margin-top: 0.75rem; padding: 0.5rem 0.75rem; border: 1px solid var(--accent); border-radius: var(--radius); }
  .error { color: var(--danger); }
  footer { margin-top: 3rem; text-align: center; color: var(--ink-faded); font-size: 0.75rem; }
  .toast {
    position: fixed; left: 1rem; right: 1rem; margin: 0 auto; width: fit-content;
    /* Above a bottom bar and the keyboard, if any. */
    bottom: calc(var(--keyboard, 0px) + max(var(--bar-height, 0px) + 0.5rem, 1rem + env(safe-area-inset-bottom)));
    z-index: 6;
    display: flex; align-items: center; gap: 1rem;
    padding: 0.5rem 0.5rem 0.5rem 1rem; border-radius: var(--radius);
    background: var(--ink); color: var(--paper); max-width: 30rem;
  }
  .toast button { background: transparent; color: var(--paper); border-color: var(--ink-faded); }
</style>
