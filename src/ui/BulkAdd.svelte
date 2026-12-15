<script lang="ts">
  import { liveQuery } from 'dexie'
  import { createMany, planBulkAdd } from '../domain/bulk'
  import { kindOfTab } from '../domain/homeTabs'
  import { activeKind } from '../domain/kinds'
  import { t } from '../i18n'
  import type { Repo } from '../storage/repo'
  import BottomBar from './BottomBar.svelte'
  import { listTab } from './listFilter'
  import { showToast } from './toast'

  let { repo }: { repo: Repo } = $props()

  const context = liveQuery(() => repo.readingContext())
  const allEntries = liveQuery(() => repo.listLiveEntries())

  let text = $state('')
  let busy = $state(false)

  let entries = $derived(($allEntries ?? []).filter((e) => e.universeId === $context?.universe.id))
  let plan = $derived(planBulkAdd(text, entries))
  let count = $derived(plan.toAdd.length)
  /** New entries get the kind of the list tab this screen was opened from. */
  let kind = $derived(activeKind(kindOfTab($listTab), entries))

  async function add() {
    if (!$context || count === 0 || busy) return
    busy = true
    // Take the plan now: once saved, the live list makes these names "existing".
    const names = plan.toAdd
    const { work, universe } = $context
    const place = await repo.getLastPlace(work.id)
    await repo.addEntries(createMany(names, universe.id, work.id, place, Date.now(), kind, work.activeEditionId))
    location.hash = '#/'
    showToast({ message: $t(`bulk.added.${kind}`, { n: names.length }) })
  }
</script>

<nav><a href="#/" class="back">‹ {$t(`list.all.${kind}`)}</a></nav>

<h1 class="small-caps">{$t(`bulk.title.${kind}`)}</h1>
{#if $context}
  <p class="hint">{$t('bulk.hint', { title: $context.work.title })}</p>
{/if}

<textarea bind:value={text} rows="8" aria-label={$t('bulk.names')} placeholder={$t('bulk.namesHint')}></textarea>

{#if count}
  <section>
    <h2 class="small-caps">{$t('bulk.new', { n: count })}</h2>
    <ul class="new">{#each plan.toAdd as name (name)}<li>{name}</li>{/each}</ul>
  </section>
{/if}
{#if plan.existing.length}
  <section>
    <h2 class="small-caps">{$t('bulk.skipped', { n: plan.existing.length })}</h2>
    <ul class="existing">{#each plan.existing as name (name)}<li>{name}</li>{/each}</ul>
  </section>
{/if}

<BottomBar>
  <button class="primary add" disabled={count === 0 || busy} onclick={add}>
    {count ? $t(`bulk.addCount.${kind}`, { n: count }) : $t(`bulk.add.${kind}`)}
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
