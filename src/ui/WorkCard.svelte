<script lang="ts">
  import { onDestroy, onMount } from 'svelte'
  import { CARD_FIELDS, toggleCardField } from '../domain/cardFields'
  import { editionFor, renameEdition, seriesEditions, setActiveEdition, tickEdition, untickEdition, withEdition } from '../domain/editions'
  import { READING_STATUSES } from '../domain/readingStatus'
  import type { CardField, Id, Universe, Work } from '../domain/types'
  import {
    parseStoryOrder,
    parseYear,
    setStoryOrder,
    setYear,
    YEAR_MAX,
    YEAR_MIN,
    type ParsedNumber,
  } from '../domain/work'
  import { workHref } from '../router'
  import { t } from '../i18n'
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
  /**
   * Series editions listed here: those in use when the card opened, plus ones
   * added since. An edition unticked here stays listed until the card is left.
   */
  let listedIds = $state.raw<Id[]>([])
  let listed = $derived(universe ? universe.editions.filter((e) => listedIds.includes(e.id)) : [])
  let yearText = $state('')
  let storyText = $state('')
  /** Shown after the field is left with text that is not allowed. */
  let yearBad = $state(false)
  let storyBad = $state(false)

  onMount(async () => {
    const w = await repo.getWork(id)
    if (!w || w.deletedAt) {
      missing = true
      return
    }
    work = w
    title = w.title
    yearText = w.year === undefined ? '' : String(w.year)
    storyText = w.storyOrder === undefined ? '' : String(w.storyOrder)
    universe = (await repo.listUniverses()).find((u) => u.id === w.universeId) ?? null
    seriesName = universe?.name ?? ''
    const all = await repo.listWorks()
    siblings = all.filter((x) => x.universeId === w.universeId && x.id !== w.id).length
    listedIds = universe ? seriesEditions(universe, all).map((e) => e.id) : []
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

  /** Year and story number save as soon as the text is allowed; the error waits until the field is left. */
  function numberTyped(parsed: ParsedNumber, apply: (w: Work, value: number | undefined) => Work, field: keyof Work): boolean {
    if (!parsed.ok) return false
    if (work && work[field] !== parsed.value) update((w) => apply(w, parsed.value))
    return true
  }

  function yearInput() {
    if (numberTyped(parseYear(yearText), setYear, 'year')) yearBad = false
  }

  function storyInput() {
    if (numberTyped(parseStoryOrder(storyText), setStoryOrder, 'storyOrder')) storyBad = false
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
    await universeQueue
    const edition = universe && editionFor(universe, label)
    if (!edition) return
    // A new edition joins the series first, then this book ticks it.
    if (universe && withEdition(universe, edition) !== universe) await updateUniverse((u) => withEdition(u, edition))
    if (!listedIds.includes(edition.id)) listedIds = [...listedIds, edition.id]
    await update((w) => tickEdition(w, edition.id))
  }

  async function remove() {
    if (!work) return
    const warning = $t(siblings ? 'work.confirmDeleteInSeries' : 'work.confirmDelete', { title: work.title })
    if (!confirm(warning)) return
    const removedId = work.id
    const removed = await repo.deleteWork(removedId)
    location.hash = '#/library'
    showToast({
      message: removed ? $t('work.deletedWith', { n: removed }) : $t('work.deleted'),
      actionLabel: $t('common.undo'),
      action: async () => {
        await repo.restoreWork(removedId)
        location.hash = workHref(removedId)
      },
    })
  }
</script>

<nav><a href="#/library" class="back">‹ {$t('library.title')}</a></nav>

{#if missing}
  <p class="missing">{$t('work.missing')}</p>
{:else if work}
  <input class="title" bind:value={title} oninput={changed} aria-label={$t('library.titleField')} />

  <div class="type">
    <label class="inline">
      <input type="radio" name="type" checked={work.type === 'book'} onchange={() => update((w) => ({ ...w, type: 'book' }))} /> {$t('workType.book')}
    </label>
    <label class="inline">
      <input type="radio" name="type" checked={work.type === 'show'} onchange={() => update((w) => ({ ...w, type: 'show' }))} /> {$t('workType.show')}
    </label>
  </div>

  <div class="numbers">
    <label class="field">
      <span class="small-caps">{$t('work.year')}</span>
      <input
        bind:value={yearText}
        oninput={yearInput}
        onchange={() => (yearBad = !parseYear(yearText).ok)}
        inputmode="numeric"
        autocomplete="off"
        placeholder={$t('work.yearHint')}
        aria-invalid={yearBad}
        aria-describedby={yearBad ? 'year-error' : undefined}
      />
    </label>
    {#if siblings > 0}
      <label class="field">
        <span class="small-caps">{$t('work.storyOrder')}</span>
        <input
          bind:value={storyText}
          oninput={storyInput}
          onchange={() => (storyBad = !parseStoryOrder(storyText).ok)}
          inputmode="decimal"
          autocomplete="off"
          placeholder={$t('work.storyOrderPlaceholder')}
          aria-invalid={storyBad}
          aria-describedby={storyBad ? 'story-error' : 'story-hint'}
        />
      </label>
    {/if}
  </div>
  {#if yearBad}<p class="error" id="year-error">{$t('work.yearInvalid', { min: String(YEAR_MIN), max: String(YEAR_MAX) })}</p>{/if}
  {#if siblings > 0}
    {#if storyBad}
      <p class="error" id="story-error">{$t('work.storyOrderInvalid')}</p>
    {:else}
      <p class="hint" id="story-hint">{$t('work.storyOrderHint')}</p>
    {/if}
  {/if}

  <span class="field-label small-caps" aria-hidden="true">{$t('work.status')}</span>
  <div class="status" role="radiogroup" aria-label={$t('work.status')}>
    {#each READING_STATUSES as status (status)}
      <label class:on={work.status === status}>
        <input
          type="radio"
          name="status"
          value={status}
          checked={work.status === status}
          onchange={() => update((w) => ({ ...w, status }))}
        />
        {$t(`readingStatus.${status}`)}
      </label>
    {/each}
  </div>

  {#if isCurrent}
    <p class="now small-caps">{$t('home.readingNow')}</p>
  {:else}
    <button class="primary wide" onclick={readNow}>{$t('work.readNow')}</button>
  {/if}

  {#if siblings > 0}
    <label class="field">
      <span class="small-caps">{$t('work.series')}</span>
      <input bind:value={seriesName} oninput={changed} aria-label={$t('library.seriesName')} />
    </label>
  {/if}

  <section>
    <h2 class="small-caps">{$t('work.editions')}</h2>
    <p class="hint">{$t(siblings > 0 ? 'work.editionsHintSeries' : 'work.editionsHint')}</p>
    <ul>
      {#each listed as edition (edition.id)}
        {@const has = work.editionIds.includes(edition.id)}
        <li>
          <input
            type="checkbox"
            aria-label={$t('work.hasEdition', { label: edition.label })}
            checked={has}
            onchange={(e) => {
              const on = e.currentTarget.checked
              update((w) => (on ? tickEdition(w, edition.id) : untickEdition(w, edition.id)))
            }}
          />
          <input
            class="label"
            value={edition.label}
            aria-label={$t('work.editionName')}
            onchange={(e) => {
              const label = e.currentTarget.value.trim()
              if (label) updateUniverse((u) => renameEdition(u, edition.id, label))
            }}
          />
          <input
            type="radio"
            name="active"
            aria-label={$t('work.useEdition', { label: edition.label })}
            checked={edition.id === work.activeEditionId}
            onchange={() => update((w) => setActiveEdition(w, edition.id))}
          />
        </li>
      {/each}
    </ul>
    <form class="new-edition" onsubmit={add}>
      <input bind:value={newEdition} placeholder={$t('work.newEditionHint')} aria-label={$t('work.newEdition')} />
      <button type="submit">{$t('common.add')}</button>
    </form>
  </section>

  {#if universe}
    <section>
      <h2 class="small-caps">{$t('work.cardFields')}</h2>
      <p class="hint">{$t(siblings > 0 ? 'work.cardFieldsHintSeries' : 'work.cardFieldsHint')}</p>
      <div class="fields">
        {#each CARD_FIELDS as field (field)}
          <label class="check">
            <input
              type="checkbox"
              checked={universe.cardFields.includes(field)}
              onchange={(e) => toggleField(field, e.currentTarget.checked)}
            />
            {$t(`field.${field}`)}
          </label>
        {/each}
      </div>
      <button class="all" onclick={enableAllFields} disabled={universe.cardFields.length === CARD_FIELDS.length}>
        {$t('work.enableAll')}
      </button>
    </section>
  {/if}

  <div class="ornament">❦</div>
  <button class="delete wide" onclick={remove}>{$t(`work.delete.${work.type}`)}</button>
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
  .numbers { display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem; }
  .numbers .field { margin-top: 0.25rem; }
  .error { color: var(--danger); font-size: 0.95rem; margin: 0.25rem 0 0.5rem; }
  .field { display: block; margin-top: 1rem; }
  .field span, h2 { display: block; color: var(--ink-faded); margin-bottom: 0.25rem; }
  h2 { font-size: 1.1rem; margin: 1.5rem 0 0.25rem; }
  .hint { color: var(--ink-faded); font-size: 0.95rem; margin: 0 0 0.6rem; }
  ul { list-style: none; margin: 0 0 0.5rem; padding: 0; }
  li { display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.4rem; }
  li .label { flex: 1; min-width: 0; }
  li input[type='checkbox'] { width: 1.2rem; min-height: 1.2rem; height: 1.2rem; flex: none; }
  .new-edition { display: flex; gap: 0.5rem; }
  .fields { display: grid; grid-template-columns: 1fr 1fr; column-gap: 0.75rem; }
  .check { display: flex; align-items: center; gap: 0.5rem; min-height: var(--tap); }
  .check input { width: 1.2rem; min-height: 1.2rem; height: 1.2rem; flex: none; }
  .all { margin-top: 0.25rem; }
  .delete { color: var(--danger); background: transparent; }
</style>
