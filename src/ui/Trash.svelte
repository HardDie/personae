<script lang="ts">
  import { onMount } from 'svelte'
  import { mainName } from '../domain/entry'
  import { daysLeft, seriesCount, seriesName, TRASH_DAYS, type TrashItem } from '../domain/trash'
  import type { Universe } from '../domain/types'
  import { t } from '../i18n'
  import type { Repo } from '../storage/repo'
  import { showToast } from './toast'

  let { repo }: { repo: Repo } = $props()

  let items = $state.raw<TrashItem[] | null>(null)
  let universes = $state.raw<Universe[]>([])
  let now = $state(Date.now())

  let named = $derived(items ? seriesCount(universes, items) > 1 : false)

  async function load() {
    now = Date.now()
    items = await repo.listTrash(now)
    universes = await repo.listUniverses()
  }

  onMount(load)

  const left = (item: TrashItem) => $t('trash.daysLeft', { n: daysLeft(item.deletedAt, now) })

  function nameOf(item: TrashItem): string {
    return item.type === 'work' ? item.work.title : mainName(item.entry)
  }

  function details(item: TrashItem): string {
    const parts: string[] = []
    if (item.type === 'work') {
      parts.push($t(`workType.${item.work.type}`))
      if (item.entryCount) parts.push($t('trash.withEntries', { n: item.entryCount }))
    } else if (item.entry.kind !== 'character') {
      parts.push($t(`kind.word.${item.entry.kind}`))
    }
    const series = named ? seriesName(item) : undefined
    if (series) parts.push(series)
    parts.push(left(item))
    return parts.join(' · ')
  }

  async function restore(item: TrashItem) {
    const name = nameOf(item)
    if (item.type === 'work') {
      const count = await repo.restoreWork(item.work.id)
      showToast({ message: count ? $t('trash.restoredWith', { name, n: count }) : $t('trash.restored', { name }) })
    } else {
      await repo.restoreEntry(item.entry.id)
      showToast({ message: $t('trash.restored', { name }) })
    }
    await load()
  }
</script>

<nav><a href="#/settings" class="back">‹ {$t('settings.title')}</a></nav>

<h1 class="small-caps">{$t('trash.title')}</h1>
<p class="hint">{$t('trash.hint', { n: TRASH_DAYS })}</p>

{#if items && items.length === 0}
  <p class="empty">{$t('trash.empty')}</p>
{/if}

<ul>
  {#each items ?? [] as item (item.type + (item.type === 'work' ? item.work.id : item.entry.id))}
    <li>
      <div class="line">
        <span class="name">{nameOf(item)}</span>
        <span class="meta">{details(item)}</span>
      </div>
      <button type="button" aria-label={$t('trash.restoreName', { name: nameOf(item) })} onclick={() => restore(item)}>{$t('trash.restore')}</button>
    </li>
  {/each}
</ul>

<style>
  nav { padding: 0.75rem 0; }
  .back { text-decoration: none; color: var(--accent); display: inline-block; min-height: var(--tap); line-height: var(--tap); }
  h1 { font-size: 1.6rem; margin: 0 0 0.5rem; border-bottom: 2px solid var(--gilt); }
  .hint { color: var(--ink-faded); font-size: 0.95rem; margin: 0 0 0.6rem; }
  .empty { color: var(--ink-faded); font-style: italic; text-align: center; margin-top: 2rem; }
  ul { list-style: none; margin: 0; padding: 0; }
  li { display: flex; align-items: center; gap: 0.5rem; border-bottom: 1px solid var(--rule); padding: 0.5rem 0; }
  .line { flex: 1; min-width: 0; }
  .name { display: block; font-weight: 600; overflow-wrap: anywhere; }
  .meta { display: block; color: var(--ink-faded); font-size: 0.9rem; }
  button { flex: none; }
</style>
