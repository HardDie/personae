<script lang="ts">
  import { onDestroy, onMount } from 'svelte'
  import { CARD_FIELD_LABEL, CARD_FIELDS, toggleCardField } from '../domain/cardFields'
  import { READING_STATUS_LABEL, READING_STATUSES } from '../domain/readingStatus'
  import type { CardField, Id, Universe, Work } from '../domain/types'
  import { addEdition, removeEdition, renameEdition, setActiveEdition } from '../domain/work'
  import { workHref } from '../router'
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

  /**
   * Applies a change to the latest work and saves it. Changes run one after
   * another, so quick taps never overwrite each other. The typed title goes
   * along, so a pending title autosave is never lost either.
   */
  let queue: Promise<void> = Promise.resolve()
  function update(change: (w: Work) => Work): Promise<void> {
    queue = queue.then(async () => {
      if (!work) return
      const next = change(work)
      work = await repo.saveWork({ ...next, title: title.trim() || next.title })
    })
    return queue
  }

  /** Universe changes queue up too: series name and card fields share the record. */
  let universeQueue: Promise<void> = Promise.resolve()
  function updateUniverse(change: (u: Universe) => Universe): Promise<void> {
    universeQueue = universeQueue.then(async () => {
      if (!universe) return
      universe = await repo.saveUniverse(change(universe))
    })
    return universeQueue
  }

  function toggleField(field: CardField, on: boolean) {
    updateUniverse((u) => ({ ...u, cardFields: toggleCardField(u.cardFields, field, on) }))
  }

  function enableAllFields() {
    updateUniverse((u) => ({ ...u, cardFields: [...CARD_FIELDS] }))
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
    if (title.trim() && title.trim() !== work.title) await update((w) => w)
    const name = seriesName.trim()
    if (universe && siblings > 0 && name && name !== universe.name) await updateUniverse((u) => ({ ...u, name }))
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
    const label = newEdition.trim()
    if (!label) return
    newEdition = '' // clear first: the reader may already be typing the next one
    await update((w) => addEdition(w, label))
  }

  async function remove() {
    if (!work) return
    const warning = siblings
      ? `Delete “${work.title}”? Characters stay in the series.`
      : `Delete “${work.title}” and ALL its characters?`
    if (!confirm(warning)) return
    const removedId = work.id
    const removed = await repo.deleteWork(removedId)
    location.hash = '#/library'
    showToast({
      message: removed ? `Deleted with ${removed} characters` : 'Deleted',
      actionLabel: 'Undo',
      action: async () => {
        await repo.restoreWork(removedId)
        location.hash = workHref(removedId)
      },
    })
  }
</script>

<nav><a href="#/library" class="back">‹ Library</a></nav>

{#if missing}
  <p class="missing">This book or show does not exist.</p>
{:else if work}
  <input class="title" bind:value={title} oninput={changed} aria-label="Title" />

  <div class="type">
    <label class="inline">
      <input type="radio" name="type" checked={work.type === 'book'} onchange={() => update((w) => ({ ...w, type: 'book' }))} /> Book
    </label>
    <label class="inline">
      <input type="radio" name="type" checked={work.type === 'show'} onchange={() => update((w) => ({ ...w, type: 'show' }))} /> TV show
    </label>
  </div>

  <span class="field-label small-caps" aria-hidden="true">Status</span>
  <div class="status" role="radiogroup" aria-label="Status">
    {#each READING_STATUSES as status (status)}
      <label class:on={work.status === status}>
        <input
          type="radio"
          name="status"
          value={status}
          checked={work.status === status}
          onchange={() => update((w) => ({ ...w, status }))}
        />
        {READING_STATUS_LABEL[status]}
      </label>
    {/each}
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
            onchange={() => update((w) => setActiveEdition(w, edition.id))}
          />
          <input
            class="label"
            value={edition.label}
            aria-label="Edition name"
            onchange={(e) => {
              const label = e.currentTarget.value.trim()
              if (label) update((w) => renameEdition(w, edition.id, label))
            }}
          />
          <button aria-label="Remove {edition.label}" onclick={() => update((w) => removeEdition(w, edition.id))}>✕</button>
        </li>
      {/each}
    </ul>
    <form class="new-edition" onsubmit={add}>
      <input bind:value={newEdition} placeholder="e.g. Russian, transl. Soshkin" aria-label="New edition" />
      <button type="submit">Add</button>
    </form>
  </section>

  {#if universe}
    <section>
      <h2 class="small-caps">Card fields</h2>
      <p class="hint">
        Name, notes, quick notes and relations are always on the card. Turn on the rest as needed{siblings > 0
          ? '; this applies to every book and show in the series'
          : ''}. Hidden fields keep what was typed.
      </p>
      <div class="fields">
        {#each CARD_FIELDS as field (field)}
          <label class="check">
            <input
              type="checkbox"
              checked={universe.cardFields.includes(field)}
              onchange={(e) => toggleField(field, e.currentTarget.checked)}
            />
            {CARD_FIELD_LABEL[field]}
          </label>
        {/each}
      </div>
      <button class="all" onclick={enableAllFields} disabled={universe.cardFields.length === CARD_FIELDS.length}>
        Enable all
      </button>
    </section>
  {/if}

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
  .field-label { display: block; color: var(--ink-faded); margin-top: 0.5rem; }
  .status { display: grid; grid-template-columns: repeat(4, 1fr); margin: 0.25rem 0 0.75rem; border: 1px solid var(--rule); border-radius: var(--radius); overflow: hidden; }
  .status label {
    position: relative; display: grid; place-items: center; min-height: var(--tap); padding: 0 0.25rem; cursor: pointer;
    color: var(--ink-faded); border-left: 1px solid var(--rule); font-size: 0.95rem;
  }
  .status label:first-child { border-left: none; }
  .status label.on { background: var(--accent); color: var(--accent-ink); font-weight: 600; }
  .status label:has(input:focus-visible) { outline: 2px solid var(--gilt); outline-offset: -3px; }
  .status input { position: absolute; inset: 0; opacity: 0; width: 100%; height: 100%; min-height: 0; margin: 0; cursor: pointer; }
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
  .fields { display: grid; grid-template-columns: 1fr 1fr; column-gap: 0.75rem; }
  .check { display: flex; align-items: center; gap: 0.5rem; min-height: var(--tap); }
  .check input { width: 1.2rem; min-height: 1.2rem; height: 1.2rem; flex: none; }
  .all { margin-top: 0.25rem; }
  .delete { color: var(--danger); background: transparent; }
</style>
