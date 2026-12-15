<script lang="ts">
  import { liveQuery } from 'dexie'
  import { onMount, tick } from 'svelte'
  import { listOtherNames, visibleFilter, visibleSort, visibleSortKeys } from '../domain/cardFields'
  import { createEntry, makeFirstSeen } from '../domain/entry'
  import { activeFilterCount, applyFilter } from '../domain/filter'
  import { activeTab, homeTabs, kindOfTab, NOTES_TAB, type HomeTab } from '../domain/homeTabs'
  import { ofKind } from '../domain/kinds'
  import { displayName, nameScope } from '../domain/names'
  import { addNote, editNote } from '../domain/notes'
  import { recentIds } from '../domain/recent'
  import { hasExactMatch, search } from '../domain/search'
  import { SORT_KEYS, sortEntries, type SortKey } from '../domain/sort'
  import { tagSuggestions } from '../domain/suggest'
  import type { CardField, Entry, Id, LifeStatus } from '../domain/types'
  import { activeEdition } from '../domain/editions'
  import { t } from '../i18n'
  import { entryHref, universeGraphHref } from '../router'
  import type { Repo } from '../storage/repo'
  import { enterFullscreen, exitFullscreen, fullscreenButtonShown, fullscreenSupported, isFullscreen, onFullscreenChange } from '../pwa/fullscreen'
  import BottomBar from './BottomBar.svelte'
  import { listFilter, listTab } from './listFilter'
  import NoteComposer from './NoteComposer.svelte'
  import NoteList from './NoteList.svelte'
  import { readingMode } from './readingMode'

  let { repo }: { repo: Repo } = $props()

  const context = liveQuery(() => repo.readingContext())
  const allEntries = liveQuery(() => repo.listLiveEntries())
  const viewed = liveQuery(() => repo.listViewed())
  const works = liveQuery(() => repo.listWorks())

  let query = $state('')
  let sort = $state<SortKey>('name')
  let filterOpen = $state(activeFilterCount($listFilter) > 0)

  onMount(async () => {
    sort = await repo.getSort()
  })

  // Fullscreen hides the phone's bars while reading; it needs a tap to start.
  const canFullscreen = fullscreenSupported()
  let inFullscreen = $state(isFullscreen())
  let showFullscreen = $derived(fullscreenButtonShown($readingMode, canFullscreen, inFullscreen))
  onMount(() => onFullscreenChange(() => (inFullscreen = isFullscreen())))

  function toggleReadingMode() {
    const on = !$readingMode
    readingMode.set(on)
    // Inside the tap, before any await: the browser asks for a user gesture.
    if (on) enterFullscreen()
    else exitFullscreen()
  }

  let work = $derived($context?.work)
  let edition = $derived(work ? activeEdition(work, $context?.universe) : undefined)
  let scope = $derived(nameScope(work))
  // Reading mode needs the book row: its switch lives there.
  let focus = $derived($readingMode && !!work)
  let full = $derived(!focus)
  let seriesWorks = $derived($context?.universeWorks ?? [])
  let isSeries = $derived(seriesWorks.length > 1)
  // The series is the boundary: search covers every character in it.
  let entries = $derived(($allEntries ?? []).filter((e) => e.universeId === $context?.universe.id))
  let byId = $derived(new Map(entries.map((e) => [e.id, e])))
  let tags = $derived(tagSuggestions(entries))
  const relations = liveQuery(async () => {
    const universeId = (await repo.readingContext())?.universe.id
    return universeId ? repo.listRelations(universeId) : []
  })
  // The series graph is offered once two live entries are related.
  let related = $derived(($relations ?? []).some((r) => r.fromId !== r.toId && byId.has(r.fromId) && byId.has(r.toId)))
  // Hidden card fields do not show, filter or sort.
  let fields = $derived($context?.universe.cardFields ?? [])
  let shows = $derived((field: CardField) => fields.includes(field))
  let sortKeys = $derived(visibleSortKeys(SORT_KEYS, fields))
  let sortKey = $derived(visibleSort(sort, fields))
  let filter = $derived(visibleFilter($listFilter, fields))
  // A filter part on a field that got hidden is dropped, not kept for later.
  $effect(() => {
    if ($context && activeFilterCount(filter) !== activeFilterCount($listFilter)) listFilter.set(filter)
  })
  let filterCount = $derived(activeFilterCount(filter))
  // People and Notes always, other kinds once they have entries; reading mode keeps
  // only People and Notes (ADR 024). Search covers every kind.
  let tabs = $derived(homeTabs(entries, focus))
  let tab = $derived(activeTab($listTab, entries, focus))
  let onNotes = $derived(tab === NOTES_TAB)
  let kind = $derived(kindOfTab(tab))
  // Search finds places and terms too; then "no one" would be wrong.
  let otherKinds = $derived(entries.some((e) => e.kind !== 'character'))
  let searching = $derived(query.trim() !== '')
  // A filter cannot be seen in reading mode, so it does not apply there.
  let filtered = $derived(applyFilter(searching ? entries : ofKind(entries, kind), focus ? {} : filter))
  let nameOf = $derived((e: Entry) => displayName(e, scope))
  let results = $derived(
    searching
      ? search(filtered, query)
      : sortEntries(filtered, sortKey, { nameOf, viewed: $viewed ?? [], workOrder: seriesWorks.map((w) => w.id) }),
  )
  let recent = $derived(
    query.trim() ? [] : recentIds($viewed ?? [], new Set(byId.keys())).map((id) => byId.get(id)!),
  )
  let canAdd = $derived(query.trim() !== '' && !hasExactMatch(entries, query))

  function setSort(event: Event) {
    sort = (event.currentTarget as HTMLSelectElement).value as SortKey
    repo.setSort(sort)
  }

  function setFilter(part: 'tag' | 'workId' | 'status', value: string) {
    listFilter.update((f) => ({ ...f, [part]: value || undefined }))
  }

  function clearFilter() {
    listFilter.set({})
  }

  async function add() {
    if (!$context) return
    const { id: workId, activeEditionId } = $context.work
    // First seen: the work being read, at the last page/chapter typed in it.
    const firstSeen = makeFirstSeen(workId, await repo.getLastPlace(workId))
    const entry = createEntry(kind, $context.universe.id, query, Date.now(), [workId], firstSeen, activeEditionId)
    await repo.saveEntry(entry)
    query = ''
    location.hash = entryHref(entry.id)
  }

  function submit(event: SubmitEvent) {
    event.preventDefault()
    if (canAdd) add()
    else if (results[0]) location.hash = entryHref(results[0].id)
  }

  // Results are listed from the top; the keyboard leaves little room. Typing
  // scrolls the results to the top of the screen, the header above them out
  // of view; clearing the field returns to where the reader was in the list.
  let scrollBeforeSearch: number | null = null
  let resultsEl: HTMLElement | undefined = $state()

  async function queryInput(event: Event) {
    const typed = (event.currentTarget as HTMLInputElement).value.trim() !== ''
    if (typed && scrollBeforeSearch === null) scrollBeforeSearch = window.scrollY
    if (!typed) {
      const back = scrollBeforeSearch ?? 0
      scrollBeforeSearch = null
      await tick()
      if (Math.abs(window.scrollY - back) > 1) window.scrollTo(0, back)
      return
    }
    await tick()
    if (!resultsEl) return
    const target = Math.max(0, Math.round(resultsEl.getBoundingClientRect().top + window.scrollY))
    // Scroll only when needed: on iOS each scroll under the open keyboard
    // moves the visual viewport, and the bar must follow it (keyboard.ts).
    if (Math.abs(window.scrollY - target) > 1) window.scrollTo(0, target)
  }

  function chooseTab(next: HomeTab) {
    listTab.set(next)
  }

  // Notes of the book read now. The last page/chapter is shared with character notes.
  let notePlace = $state('')
  let workId = $derived(work?.id)
  $effect(() => {
    const id = workId
    if (id) repo.getLastPlace(id).then((place) => workId === id && (notePlace = place))
  })

  async function addBookNote(text: string, place: string) {
    if (!work) return
    const id = work.id
    await repo.changeWorkLog(id, (log) => addNote(log, text, place))
    await repo.setLastPlace(id, place)
  }

  function changeBookNote(noteId: Id, text: string) {
    if (work) repo.changeWorkLog(work.id, (log) => editNote(log, noteId, text))
  }

  let addLabel = $derived($t(`add.named.${kind}`, { name: query.trim() }))
  let findLabel = $derived($t(`find.${kind}`))

  const LIFE_STATUSES: LifeStatus[] = ['alive', 'dead', 'unknown']
</script>

{#if $works && $works.length === 0}
  <section class="welcome">
    <h1 class="small-caps">{$t('home.welcome.title')}</h1>
    <p>{$t('home.welcome.about')}</p>
    <p>{$t('home.welcome.start')}</p>
    <a class="start" href="#/library">{$t('home.welcome.add')}</a>
    <p class="restore">{$t('home.welcome.moving')} <a href="#/settings">{$t('home.welcome.restore')}</a>.</p>
  </section>
{:else}
{#if work}
  <div class="reading-row">
    {#snippet title()}
      <span class="work">
        <strong>{work.title}</strong>{#if edition}<span class="edition">{' · '}{edition.label}</span>{/if}
        {#if isSeries}<span class="series">{' · '}{$context?.universe.name}</span>{/if}
      </span>
    {/snippet}
    {#if focus}
      <!-- Reading mode keeps the reader on this book: the title is not a way to the Library. -->
      <h1 class="reading">{@render title()}</h1>
    {:else}
      <a class="reading" href="#/library">
        <span class="label small-caps">{$t('home.readingNow')}</span>
        {@render title()}
        <span class="chevron">›</span>
      </a>
    {/if}
    <button type="button" class="mode" aria-pressed={$readingMode} aria-label={$t('home.readingMode')} title={$t('home.readingMode')} onclick={toggleReadingMode}>
      <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
        <path d="M12 6.5C10 5 7 4.5 3 5v13c4-.5 7 0 9 1.5 2-1.5 5-2 9-1.5V5c-4-.5-7 0-9 1.5zM12 6.5v13" />
      </svg>
    </button>
    {#if showFullscreen}
      <button type="button" class="mode" aria-label={$t('home.fullscreen')} title={$t('home.fullscreen')} onclick={enterFullscreen}>
        <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
          <path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" stroke-linecap="round" />
        </svg>
      </button>
    {/if}
  </div>
{/if}

{#if work}
  <div class="tabs" role="tablist" aria-label={$t('home.tabs')}>
    {#each tabs as each (each)}
      <button type="button" role="tab" aria-selected={each === tab} class:on={each === tab} onclick={() => chooseTab(each)}>
        {each === NOTES_TAB ? $t('home.tab.notes') : $t(`kind.tab.${each}`)}
      </button>
    {/each}
  </div>
{/if}

{#if onNotes && work}
  <NoteList log={work.log} where={(note) => note.place ?? ''} onchange={changeBookNote} />
  {#if !work.log.length}
    <p class="empty">
      {$t('home.notes.none')}<br />
      {$t('home.notes.about')}
    </p>
  {/if}
{:else}
{#if full && entries.length > 0}
  <div class="controls">
    <select aria-label={$t('home.sort')} value={sortKey} onchange={setSort}>
      {#each sortKeys as key (key)}<option value={key}>{$t(`sort.${key}`)}</option>{/each}
    </select>
    <button type="button" class:on={filterCount > 0} aria-expanded={filterOpen} onclick={() => (filterOpen = !filterOpen)}>
      {$t('home.filter')}{filterCount ? ` · ${$t.number(filterCount)}` : ''}
    </button>
  </div>
  <!-- A row of their own: beside the sort, long Russian sort words clipped at 390 px. -->
  <div class="links">
    <a class="many" href="#/bulk">{$t('home.addMany')}</a>
    {#if related && $context}<a class="many" href={universeGraphHref($context.universe.id)}>{$t('series.graph.link')}</a>{/if}
  </div>

  {#if filterOpen}
    <div class="filters">
      {#if shows('tags')}
        <select aria-label={$t('filter.tag')} value={filter.tag ?? ''} onchange={(e) => setFilter('tag', e.currentTarget.value)}>
          <option value="">{$t('filter.anyTag')}</option>
          {#each tags as tag (tag)}<option value={tag}>{tag}</option>{/each}
        </select>
      {/if}
      {#if isSeries}
        <select aria-label={$t('filter.work')} value={filter.workId ?? ''} onchange={(e) => setFilter('workId', e.currentTarget.value)}>
          <option value="">{$t('filter.anyWork')}</option>
          {#each seriesWorks as w (w.id)}<option value={w.id}>{w.title}</option>{/each}
        </select>
      {/if}
      {#if shows('status') && kind === 'character'}
        <select aria-label={$t('filter.status')} value={filter.status ?? ''} onchange={(e) => setFilter('status', e.currentTarget.value)}>
          <option value="">{$t('filter.anyStatus')}</option>
          {#each LIFE_STATUSES as value (value)}<option {value}>{$t(`lifeStatus.${value}`)}</option>{/each}
        </select>
      {/if}
      {#if filterCount}<button type="button" class="clear" onclick={clearFilter}>{$t('filter.clear')}</button>{/if}
    </div>
  {/if}
{/if}

{#if recent.length}
  <section class="recent" aria-label={$t('home.recentlyViewed')}>
    <h2 class="small-caps">{$t('home.recent')}</h2>
    <ul>
      {#each recent as entry (entry.id)}
        <li><a href={entryHref(entry.id)}>{displayName(entry, scope)}</a></li>
      {/each}
    </ul>
  </section>
{/if}

<!-- While searching it is at least a screen tall: the header can scroll out of view. -->
<div class="results" class:searching bind:this={resultsEl}>
{#if $allEntries && entries.length === 0 && !query && focus}
  <p class="empty">
    {$t('home.empty.title')}<br />
    {$t('home.empty.typeFirst')}
  </p>
{:else if $allEntries && entries.length === 0 && !query}
  <p class="empty">
    {$t('home.empty.title')}<br />
    {$t('home.empty.typeFirstOr')}<br />
    {$t('home.empty.or')} <a href="#/bulk">{$t('home.empty.paste')}</a>.
  </p>
{:else if entries.length > 0 && results.length === 0}
  <p class="empty">
    {searching ? $t(otherKinds ? 'home.nothingByName' : 'home.noOneByName') : filterCount && !focus ? $t(`home.noMatch.${kind}`) : $t(`home.none.${kind}`)}
  </p>
{/if}

<ul class="list">
  {#each results as entry (entry.id)}
    {@const name = displayName(entry, scope)}
    {@const others = listOtherNames(entry, name, fields)}
    <li>
      <a href={entryHref(entry.id)}>
        <span class="name small-caps">{name}</span>{#if searching && entry.kind !== 'character'}<span class="kind small-caps">{' '}{$t(`kind.word.${entry.kind}`)}</span>{/if}{#if shows('status') && entry.kind === 'character' && entry.status === 'dead'}<span class="dead" title={$t('lifeStatus.dead')}>{' †'}</span>{/if}
        {#if others.length}<span class="aka">({others.join(', ')})</span>{/if}
        {#if shows('summary') && entry.summary}<span class="summary">— {entry.summary}</span>{/if}
      </a>
    </li>
  {/each}
</ul>
</div>
{/if}

<BottomBar>
  {#if onNotes}
    <NoteComposer bind:place={notePlace} onsave={addBookNote} />
  {:else}
  {#if canAdd}
    <button class="primary add" onclick={add}>{addLabel}</button>
  {/if}
  <form class="finder" onsubmit={submit}>
    <input
      type="search"
      placeholder="{findLabel}…"
      aria-label={findLabel}
      autocomplete="off"
      enterkeyhint="go"
      bind:value={query}
      oninput={queryInput}
    />
  </form>
  {/if}
</BottomBar>
{/if}

<style>
  .welcome { text-align: center; margin-top: 2.5rem; }
  .welcome h1 { font-size: 1.6rem; margin: 0 0 1rem; }
  .welcome p { color: var(--ink-faded); margin: 0 0 0.75rem; }
  .welcome .start {
    display: block; margin: 1.5rem 0; min-height: var(--tap); line-height: var(--tap); text-decoration: none;
    border-radius: var(--radius); background: var(--accent); color: var(--accent-ink);
  }
  .welcome .restore a { color: var(--accent); }
  .reading-row { display: flex; align-items: center; gap: 0.25rem; margin-top: 0.75rem; }
  .reading { flex: 1; min-width: 0; display: flex; align-items: center; gap: 0.5rem; padding: 0.4rem 0; text-decoration: none; min-height: var(--tap); }
  .mode {
    flex: none; display: grid; place-items: center; width: var(--tap); padding: 0;
    border-color: transparent; background: transparent; color: var(--ink-faded);
  }
  .mode svg { fill: none; stroke: currentColor; stroke-width: 1.6; stroke-linejoin: round; }
  .mode[aria-pressed='true'] { color: var(--accent); border-color: var(--gilt); background: var(--paper-deep); }
  .reading .label { color: var(--ink-faded); font-size: 0.85rem; white-space: nowrap; }
  h1.reading { margin: 0; font-size: 1.15rem; font-weight: normal; }
  .reading .work { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .reading .edition, .reading .series { color: var(--ink-faded); }
  .reading .chevron { color: var(--accent); font-size: 1.3rem; }
  .tabs { display: flex; gap: 0.25rem; margin: 0.25rem 0 0.25rem; overflow-x: auto; border-bottom: 1px solid var(--rule); }
  .tabs button {
    flex: none; border: none; border-bottom: 2px solid transparent; border-radius: 0; background: transparent;
    padding: 0 0.6rem; color: var(--ink-faded); font-variant: small-caps; letter-spacing: 0.03em;
  }
  .tabs button.on { color: var(--ink); border-bottom-color: var(--gilt); font-weight: 600; }
  .kind { color: var(--ink-faded); font-size: 0.85rem; margin-left: 0.15rem; }
  .controls { display: flex; align-items: center; gap: 0.5rem; margin: 0.5rem 0 0; }
  .controls select { flex: 1; min-width: 0; }
  .controls button { flex: none; }
  .controls button.on { border-color: var(--accent); color: var(--accent); }
  .links { display: flex; justify-content: flex-end; gap: 1rem; margin-bottom: 0.25rem; }
  .many { color: var(--accent); min-height: var(--tap); line-height: var(--tap); padding: 0 0.25rem; }
  .filters { display: grid; gap: 0.5rem; margin-bottom: 0.75rem; }
  .clear { color: var(--accent); background: transparent; }
  .recent { margin: 0.75rem 0; }
  .recent h2 { font-size: 0.85rem; font-weight: normal; color: var(--ink-faded); margin: 0 0 0.25rem; }
  .recent ul { list-style: none; margin: 0; padding: 0 0 0.25rem; display: flex; gap: 0.4rem; overflow-x: auto; }
  .recent a {
    display: block; white-space: nowrap; text-decoration: none; padding: 0.35rem 0.75rem; min-height: 2.5rem;
    border: 1px solid var(--rule); border-radius: 999px; background: var(--paper-deep);
  }
  .add { width: 100%; margin-bottom: 0.5rem; }
  .results.searching { min-height: 100vh; }
  .empty { text-align: center; color: var(--ink-faded); font-style: italic; margin-top: 3rem; }
  .empty a { color: var(--accent); }
  .list { list-style: none; margin: 0; padding: 0; }
  .list li { border-bottom: 1px solid var(--rule); }
  .list a { display: block; padding: 0.7rem 0.25rem; text-decoration: none; min-height: var(--tap); }
  .name { font-weight: 600; font-size: 1.05rem; }
  .dead { color: var(--ink-faded); }
  .aka { color: var(--ink-faded); margin-left: 0.25rem; }
  .summary { color: var(--ink-faded); font-style: italic; margin-left: 0.25rem; }
</style>
