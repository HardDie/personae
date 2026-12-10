<script lang="ts">
  import { onDestroy, onMount } from 'svelte'
  import type { Id, Universe, Work } from '../domain/types'
  import { addEdition, removeEdition, renameEdition, setActiveEdition } from '../domain/work'
  import type { Repo } from '../storage/repo'
  import { showToast } from './toast'

  let { repo, id }: { repo: Repo; id: Id } = $props()

  let work = $state.raw<Work | null>(null)
  let universe = $state.raw<Universe | null>(null)
  let siblings = $state(0)
  let isCurrent = $state(false)
  let missing = $state(false)
  let title = $state('')
  let seriesName = $state('')
  let newEdition = $state('')

  onMount(async () => {
    const w = await repo.getWork(id)
    if (!w || w.deletedAt) {
      missing = true
      return
    }
    work = w
    title = w.title
    universe = (await repo.listUniverses()).find((u) => u.id === w.universeId) ?? null
    seriesName = universe?.name ?? ''
    siblings = (await repo.listWorks()).filter((x) => x.universeId === w.universeId && x.id !== w.id).length
    isCurrent = (await repo.readingContext())?.work.id === w.id
  })

  let timer: ReturnType<typeof setTimeout> | undefined

  /** Saves the work. The typed title goes along, so a quick edit is never lost to a pending autosave. */
  async function store(next: Work) {
    work = await repo.saveWork({ ...next, title: title.trim() || next.title })
  }

  // Title and series name autosave shortly after typing.
  function changed() {
    clearTimeout(timer)
    timer = setTimeout(saveTexts, 400)
  }

  async function saveTexts() {
    clearTimeout(timer)
    timer = undefined
    if (!work) return
    if (title.trim() && title.trim() !== work.title) await store({ ...work, title: title.trim() })
    if (universe && siblings > 0 && seriesName.trim() && seriesName.trim() !== universe.name) {
      universe = await repo.saveUniverse({ ...universe, name: seriesName.trim() })
    }
  }

  onDestroy(() => {
    if (timer) saveTexts()
  })

  async function readNow() {
    if (!work) return
    await repo.setReadingNow(work.id)
    location.hash = '#/'
  }

  async function add(event: SubmitEvent) {
    event.preventDefault()
    if (!work || !newEdition.trim()) return
    await store(addEdition(work, newEdition))
    newEdition = ''
  }

  async function remove() {
    if (!work) return
    const warning = siblings
      ? `Delete “${work.title}”? Characters stay in the series.`
      : `Delete “${work.title}” and ALL its characters?`
    if (!confirm(warning)) return
    const removed = await repo.deleteWork(work.id)
    await repo.ensureLibrary()
    location.hash = '#/library'
    showToast({ message: removed ? `Deleted with ${removed} characters` : 'Deleted' })
  }
</script>

<nav><a href="#/library" class="back">‹ Library</a></nav>

{#if missing}
  <p class="missing">This book or show does not exist.</p>
{:else if work}
  <input class="title" bind:value={title} oninput={changed} aria-label="Title" />

  <div class="type">
    <label class="inline">
      <input type="radio" name="type" checked={work.type === 'book'} onchange={() => work && store({ ...work, type: 'book' })} /> Book
    </label>
    <label class="inline">
      <input type="radio" name="type" checked={work.type === 'show'} onchange={() => work && store({ ...work, type: 'show' })} /> TV show
    </label>
  </div>

  {#if isCurrent}
    <p class="now small-caps">Reading now</p>
  {:else}
    <button class="primary wide" onclick={readNow}>I am reading this now</button>
  {/if}

  {#if siblings > 0}
    <label class="field">
      <span class="small-caps">Series</span>
      <input bind:value={seriesName} oninput={changed} aria-label="Series name" />
    </label>
  {/if}

  <section>
    <h2 class="small-caps">Editions</h2>
    <p class="hint">
      Translations or dubs. A character can have its own name in each; names of the chosen edition are shown first.
    </p>
    <ul>
      {#each work.editions as edition (edition.id)}
        <li>
          <input
            type="radio"
            name="active"
            aria-label="Use {edition.label}"
            checked={edition.id === work.activeEditionId}
            onchange={() => work && store(setActiveEdition(work, edition.id))}
          />
          <input
            class="label"
            value={edition.label}
            aria-label="Edition name"
            onchange={(e) => work && e.currentTarget.value.trim() && store(renameEdition(work, edition.id, e.currentTarget.value))}
          />
          <button aria-label="Remove {edition.label}" onclick={() => work && store(removeEdition(work, edition.id))}>✕</button>
        </li>
      {/each}
    </ul>
    <form class="new-edition" onsubmit={add}>
      <input bind:value={newEdition} placeholder="e.g. Russian, transl. Soshkin" aria-label="New edition" />
      <button type="submit">Add</button>
    </form>
  </section>

  <div class="ornament">❦</div>
  <button class="delete wide" onclick={remove}>Delete {work.type === 'book' ? 'book' : 'TV show'}</button>
{/if}

<style>
  nav { padding: 0.75rem 0; }
  .back { text-decoration: none; color: var(--accent); display: inline-block; min-height: var(--tap); line-height: var(--tap); }
  .missing { color: var(--ink-faded); font-style: italic; }
  .title { font-size: 1.5rem; font-weight: 600; border: none; border-bottom: 2px solid var(--gilt); border-radius: 0; padding-left: 0; background: transparent; }
  .type { margin: 0.5rem 0; }
  .inline { display: inline-flex; align-items: center; gap: 0.4rem; margin-right: 1rem; min-height: var(--tap); }
  input[type='radio'] { width: 1.2rem; min-height: 1.2rem; height: 1.2rem; flex: none; }
  .now { color: var(--accent); margin: 0.5rem 0; }
  .wide { width: 100%; }
  .field { display: block; margin-top: 1rem; }
  .field span, h2 { display: block; color: var(--ink-faded); margin-bottom: 0.25rem; }
  h2 { font-size: 1.1rem; margin: 1.5rem 0 0.25rem; }
  .hint { color: var(--ink-faded); font-size: 0.95rem; margin: 0 0 0.6rem; }
  ul { list-style: none; margin: 0 0 0.5rem; padding: 0; }
  li { display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.4rem; }
  li .label { flex: 1; }
  .new-edition { display: flex; gap: 0.5rem; }
  .delete { color: var(--danger); background: transparent; }
</style>
