<script lang="ts">
  import { onMount } from 'svelte'
  import { mainName } from '../domain/entry'
  import { KIND_WORD } from '../domain/kinds'
  import { daysLeft, seriesCount, seriesName, TRASH_DAYS, type TrashItem } from '../domain/trash'
  import type { Universe } from '../domain/types'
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

  const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`
  const left = (item: TrashItem) => `${plural(daysLeft(item.deletedAt, now), 'day', 'days')} left`

  function nameOf(item: TrashItem): string {
    return item.type === 'work' ? item.work.title : mainName(item.entry)
  }

  function details(item: TrashItem): string {
    const parts: string[] = []
    if (item.type === 'work') {
      parts.push(item.work.type === 'book' ? 'Book' : 'TV show')
      if (item.entryCount) parts.push(`with ${plural(item.entryCount, 'entry', 'entries')}`)
    } else if (item.entry.kind !== 'character') {
      parts.push(KIND_WORD[item.entry.kind])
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
      showToast({ message: count ? `“${name}” restored with ${plural(count, 'entry', 'entries')}` : `“${name}” restored` })
    } else {
      await repo.restoreEntry(item.entry.id)
      showToast({ message: `“${name}” restored` })
    }
    await load()
  }
</script>

<nav><a href="#/settings" class="back">‹ Settings</a></nav>

<h1 class="small-caps">Trash</h1>
<p class="hint">Deleted books and entries stay here for {TRASH_DAYS} days.</p>

{#if items && items.length === 0}
  <p class="empty">Trash is empty.</p>
{/if}

<ul>
  {#each items ?? [] as item (item.type + (item.type === 'work' ? item.work.id : item.entry.id))}
    <li>
      <div class="line">
        <span class="name">{nameOf(item)}</span>
        <span class="meta">{details(item)}</span>
      </div>
      <button type="button" aria-label="Restore {nameOf(item)}" onclick={() => restore(item)}>Restore</button>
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
