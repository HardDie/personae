<script lang="ts">
  import { liveQuery } from 'dexie'
  import { createMany, planBulkAdd } from '../domain/bulk'
  import type { Repo } from '../storage/repo'
  import BottomBar from './BottomBar.svelte'
  import { showToast } from './toast'

  let { repo }: { repo: Repo } = $props()

  const context = liveQuery(() => repo.readingContext())
  const allEntries = liveQuery(() => repo.listLiveEntries())

  let text = $state('')
  let busy = $state(false)

  let entries = $derived(($allEntries ?? []).filter((e) => e.universeId === $context?.universe.id))
  let plan = $derived(planBulkAdd(text, entries))
  let count = $derived(plan.toAdd.length)

  async function add() {
    if (!$context || count === 0 || busy) return
    busy = true
    // Take the plan now: once saved, the live list makes these names "existing".
    const names = plan.toAdd
    const { work, universe } = $context
    const place = await repo.getLastPlace(work.id)
    await repo.addEntries(createMany(names, universe.id, work.id, place))
    location.hash = '#/'
    showToast({ message: `Added ${names.length} ${names.length === 1 ? 'character' : 'characters'}` })
  }
</script>

<nav><a href="#/" class="back">‹ All characters</a></nav>

<h1 class="small-caps">Add many characters</h1>
{#if $context}
  <p class="hint">One name per line, e.g. a cast list. They are added to “{$context.work.title}”.</p>
{/if}

<textarea bind:value={text} rows="8" aria-label="Names, one per line" placeholder={'Arya Stark\nBran Stark\nSansa Stark'}></textarea>

{#if count}
  <section>
    <h2 class="small-caps">New ({count})</h2>
    <ul class="new">{#each plan.toAdd as name (name)}<li>{name}</li>{/each}</ul>
  </section>
{/if}
{#if plan.existing.length}
  <section>
    <h2 class="small-caps">Already there, skipped ({plan.existing.length})</h2>
    <ul class="existing">{#each plan.existing as name (name)}<li>{name}</li>{/each}</ul>
  </section>
{/if}

<BottomBar>
  <button class="primary add" disabled={count === 0 || busy} onclick={add}>
    {count ? `Add ${count} ${count === 1 ? 'character' : 'characters'}` : 'Add characters'}
  </button>
</BottomBar>

<style>
  nav { padding: 0.75rem 0; }
  .back { text-decoration: none; color: var(--accent); display: inline-block; min-height: var(--tap); line-height: var(--tap); }
  h1 { font-size: 1.4rem; margin: 0 0 0.25rem; }
  .hint { color: var(--ink-faded); margin: 0 0 0.75rem; }
  h2 { font-size: 0.95rem; font-weight: normal; color: var(--ink-faded); margin: 1rem 0 0.25rem; }
  ul { margin: 0; padding-left: 1.25rem; }
  .existing { color: var(--ink-faded); }
  .add { width: 100%; }
</style>
