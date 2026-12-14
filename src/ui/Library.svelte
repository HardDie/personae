<script lang="ts">
  import { liveQuery } from 'dexie'
  import { groupLibrary, WORK_ORDERS } from '../domain/library'
  import { countByStatus, filterGroups, statusChips, statusOnAdd } from '../domain/readingStatus'
  import type { Id, Universe, WorkOrder, WorkType } from '../domain/types'
  import { activeEdition, inheritEdition } from '../domain/editions'
  import { createUniverse, createWork } from '../domain/work'
  import { t } from '../i18n'
  import { workHref } from '../router'
  import type { Repo } from '../storage/repo'
  import { libraryStatus } from './listFilter'

  let { repo }: { repo: Repo } = $props()

  const data = liveQuery(async () => ({
    universes: await repo.listUniverses(),
    works: await repo.listWorks(),
    context: await repo.readingContext(),
  }))

  let groups = $derived($data ? groupLibrary($data.universes, $data.works) : [])
  let currentId = $derived($data?.context?.work.id)
  let chips = $derived($data ? statusChips($data.works, $libraryStatus) : [])
  let counts = $derived(countByStatus($data?.works ?? []))
  // With no chips (one book) the choice does not apply.
  let shown = $derived(chips.length ? filterGroups(groups, $libraryStatus) : groups)

  /** The series switch: list its works by release year or in story order. */
  async function setOrder(universe: Universe, workOrder: WorkOrder) {
    if (universe.workOrder !== workOrder) await repo.saveUniverse({ ...universe, workOrder })
  }

  /** Tapping a line: read it now and go to its characters. */
  async function readNow(id: Id) {
    await repo.setReadingNow(id)
    location.hash = '#/'
  }

  // Add form
  const SEPARATE = ''
  let adding = $state(false)
  let title = $state('')
  let type = $state<WorkType>('book')
  let target = $state<Id>(SEPARATE)
  let seriesName = $state('')
  /** Until the reader types a series name, it follows the first work's title. */
  let seriesEdited = $state(false)
  let readingNow = $state(true)

  let targetGroup = $derived(groups.find((g) => g.universe.id === target))
  // A one-work universe becomes a series now: ask for the series name.
  let needsSeriesName = $derived(!!targetGroup && !targetGroup.isSeries)

  function openForm() {
    adding = true
    title = ''
    type = 'book'
    // A new book starts its own set of characters; joining a series is a choice.
    target = SEPARATE
    seriesName = ''
    seriesEdited = false
    readingNow = true
  }

  // An empty library has nothing else to do: the form opens by itself, once.
  let autoOpened = false
  $effect(() => {
    if (!autoOpened && $data && $data.works.length === 0) {
      autoOpened = true
      openForm()
    }
  })

  $effect(() => {
    if (needsSeriesName && targetGroup && !seriesEdited) seriesName = targetGroup.works[0].title
  })

  async function add(event: SubmitEvent) {
    event.preventDefault()
    if (!title.trim()) return
    let universeId = target
    if (target === SEPARATE) {
      const universe = createUniverse(title)
      await repo.saveUniverse(universe)
      universeId = universe.id
    } else if (needsSeriesName && targetGroup && seriesName.trim()) {
      await repo.saveUniverse({ ...targetGroup.universe, name: seriesName.trim() })
    }
    const first = groups.length === 0
    // A new book in a series starts with the edition the reader used last there.
    const fresh = createWork(universeId, title, type, Date.now(), statusOnAdd(readingNow))
    const work = target === SEPARATE ? fresh : inheritEdition(fresh, $data?.works ?? [])
    await repo.saveWork(work)
    if (readingNow) await repo.setReadingNow(work.id)
    adding = false
    // The first book: straight to its characters.
    if (first) location.hash = '#/'
  }
</script>

<nav><a href="#/" class="back">‹ {$t('library.back')}</a></nav>

<h1 class="small-caps">{$t('library.title')}</h1>

{#if $data && groups.length === 0}
  <p class="intro">{$t('library.intro')}</p>
{/if}

{#if chips.length}
  <div class="chips" role="group" aria-label={$t('library.show')}>
    {#each chips as chip (chip)}
      <button type="button" aria-pressed={chip === $libraryStatus} class:on={chip === $libraryStatus} onclick={() => libraryStatus.set(chip)}>
        {chip === 'all' ? $t('library.all') : $t(`readingStatus.${chip}`)}
        <span class="count">{$t.number(chip === 'all' ? $data?.works.length ?? 0 : counts[chip])}</span>
      </button>
    {/each}
  </div>
{/if}

{#each shown as group (group.universe.id)}
  <section class:series={group.isSeries}>
    {#if group.isSeries}
      <div class="series-head">
        <h2 class="small-caps">{group.title}</h2>
        <div class="order" role="group" aria-label={$t('library.order', { series: group.title })}>
          {#each WORK_ORDERS as order (order)}
            <button
              type="button"
              aria-pressed={group.universe.workOrder === order}
              class:on={group.universe.workOrder === order}
              onclick={() => setOrder(group.universe, order)}
            >
              {$t(`workOrder.${order}`)}
            </button>
          {/each}
        </div>
      </div>
    {/if}
    <ul>
      {#each group.works as work (work.id)}
        {@const edition = activeEdition(work, group.universe)}
        <li>
          <button type="button" class="line" onclick={() => readNow(work.id)}>
            <span class="title">{work.title}</span>
            {#if work.id === currentId}<span class="now small-caps">{$t('library.readingNow')}</span>{/if}
            <span class="meta">
              {$t(`workType.${work.type}`)}{#if work.year !== undefined}{' · '}{work.year}{/if}{#if edition}{' · '}{edition.label}{/if}{' · '}{$t(`readingStatus.${work.status}`)}
            </span>
          </button>
          <a class="edit" href={workHref(work.id)} aria-label={$t('library.edit', { title: work.title })}>✎</a>
        </li>
      {/each}
    </ul>
  </section>
{/each}

{#if adding}
  <form class="add-form" onsubmit={add}>
    <label>
      <span class="small-caps">{$t('library.titleField')}</span>
      <input bind:value={title} placeholder={$t('library.titleHint')} required />
    </label>

    <fieldset>
      <legend class="small-caps">{$t('library.type')}</legend>
      <label class="inline"><input type="radio" bind:group={type} value="book" /> {$t('workType.book')}</label>
      <label class="inline"><input type="radio" bind:group={type} value="show" /> {$t('workType.show')}</label>
    </fieldset>

    {#if groups.length > 0}
    <label>
      <span class="small-caps">{$t('library.shares')}</span>
      <select bind:value={target}>
        <option value={SEPARATE}>{$t('library.sharesNothing')}</option>
        {#each groups as group (group.universe.id)}
          <option value={group.universe.id}>{group.title}</option>
        {/each}
      </select>
    </label>
    {/if}

    {#if needsSeriesName}
      <label>
        <span class="small-caps">{$t('library.seriesName')}</span>
        <input bind:value={seriesName} oninput={() => (seriesEdited = true)} placeholder={$t('library.seriesHint')} />
      </label>
    {/if}

    <label class="inline"><input type="checkbox" bind:checked={readingNow} /> {$t('library.readingItNow')}</label>

    <div class="buttons">
      <button class="primary" type="submit">{$t('common.add')}</button>
      <button type="button" onclick={() => (adding = false)}>{$t('common.cancel')}</button>
    </div>
  </form>
{:else}
  <button class="primary add" onclick={openForm}>{$t('home.welcome.add')}</button>
{/if}

<style>
  nav { padding: 0.75rem 0; }
  .back { text-decoration: none; color: var(--accent); display: inline-block; min-height: var(--tap); line-height: var(--tap); }
  h1 { font-size: 1.6rem; margin: 0 0 0.5rem; border-bottom: 2px solid var(--gilt); }
  h2 { font-size: 1.05rem; color: var(--ink-faded); margin: 0; }
  .series-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.25rem 0.75rem; margin: 1rem 0 0.25rem; }
  .order { display: flex; border: 1px solid var(--rule); border-radius: var(--radius); overflow: hidden; }
  .order button {
    min-height: var(--tap); padding: 0 0.7rem; border: none; border-radius: 0; background: transparent;
    color: var(--ink-faded); font-size: 0.9rem;
  }
  .order button + button { border-left: 1px solid var(--rule); }
  .order button.on { background: var(--accent); color: var(--accent-ink); font-weight: 600; }
  ul { list-style: none; margin: 0; padding: 0; }
  section.series ul { border-left: 2px solid var(--gilt); padding-left: 0.75rem; }
  li { display: flex; align-items: stretch; border-bottom: 1px solid var(--rule); }
  .line {
    flex: 1; min-width: 0; display: flex; flex-wrap: wrap; align-items: baseline; gap: 0 0.5rem; padding: 0.7rem 0.25rem;
    min-height: var(--tap); border: none; border-radius: 0; background: transparent; text-align: left; font: inherit; color: inherit;
  }
  .edit {
    flex: none; display: grid; place-items: center; min-width: var(--tap); min-height: var(--tap);
    text-decoration: none; color: var(--ink-faded); font-size: 1.1rem;
  }
  .title { font-weight: 600; }
  .now { color: var(--accent); font-size: 0.85rem; }
  .meta { flex-basis: 100%; color: var(--ink-faded); font-size: 0.9rem; }
  .chips { display: flex; flex-wrap: wrap; gap: 0.4rem; margin: 0.5rem 0 0.75rem; }
  .chips button { padding: 0 0.7rem; border-radius: 999px; background: transparent; color: var(--ink-faded); }
  .chips button.on { border-color: var(--accent); color: var(--accent); font-weight: 600; }
  .count { margin-left: 0.2rem; }
  .intro { color: var(--ink-faded); font-style: italic; }
  .add { width: 100%; margin-top: 1.25rem; }
  .add-form { margin-top: 1.25rem; padding: 0.75rem; border: 1px solid var(--gilt); border-radius: var(--radius); background: var(--paper-deep); }
  .add-form label { display: block; margin-bottom: 0.75rem; }
  .add-form label > span { display: block; color: var(--ink-faded); margin-bottom: 0.25rem; }
  fieldset { border: none; padding: 0; margin: 0 0 0.75rem; }
  legend { color: var(--ink-faded); padding: 0; margin-bottom: 0.25rem; }
  .inline { display: inline-flex !important; align-items: center; gap: 0.4rem; margin-right: 1rem; min-height: var(--tap); }
  .inline input { width: 1.2rem; min-height: 1.2rem; height: 1.2rem; }
  select { width: 100%; min-height: var(--tap); padding: 0 0.5rem; border: 1px solid var(--edge); border-radius: var(--radius); background: var(--paper); font: inherit; color: inherit; }
  .buttons { display: flex; gap: 0.5rem; }
</style>
