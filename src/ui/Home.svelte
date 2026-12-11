<script lang="ts">
  import { liveQuery } from 'dexie'
  import { onMount } from 'svelte'
  import { listOtherNames, visibleFilter, visibleSort, visibleSortKeys } from '../domain/cardFields'
  import { createEntry, makeFirstSeen } from '../domain/entry'
  import { activeFilterCount, applyFilter } from '../domain/filter'
  import { activeKind, KIND_PLURAL, KIND_TAB, KIND_WORD, kindTabs, ofKind } from '../domain/kinds'
  import { displayName } from '../domain/names'
  import { recentIds } from '../domain/recent'
  import { hasExactMatch, search } from '../domain/search'
  import { SORT_KEYS, SORT_LABEL, sortEntries, type SortKey } from '../domain/sort'
  import { tagSuggestions } from '../domain/suggest'
  import type { CardField, Entry, EntryKind, LifeStatus } from '../domain/types'
  import { activeEdition } from '../domain/work'
  import { entryHref } from '../router'
  import { READING_MODE, type Repo } from '../storage/repo'
  import BottomBar from './BottomBar.svelte'
  import { listFilter, listKind } from './listFilter'

  let { repo }: { repo: Repo } = $props()

  const context = liveQuery(() => repo.readingContext())
  const allEntries = liveQuery(() => repo.listLiveEntries())
  const viewed = liveQuery(() => repo.listViewed())
  const works = liveQuery(() => repo.listWorks())

  let query = $state('')
  let sort = $state<SortKey>('name')
  let filterOpen = $state(activeFilterCount($listFilter) > 0)
  /** Reading mode as saved on this device; null until read, so the full list never flashes. */
  let readingMode = $state<boolean | null>(null)

  onMount(async () => {
    readingMode = await repo.getFlag(READING_MODE)
    sort = await repo.getSort()
  })

  function toggleReadingMode() {
    readingMode = !readingMode
    repo.setFlag(READING_MODE, readingMode)
  }

  let work = $derived($context?.work)
  let edition = $derived(work ? activeEdition(work) : undefined)
  let scope = $derived({ workId: work?.id, editionId: edition?.id })
  // Reading mode needs the book row: its switch lives there.
  let focus = $derived(readingMode !== false && !!work)
  let full = $derived(readingMode === false || !work)
  let seriesWorks = $derived($context?.universeWorks ?? [])
  let isSeries = $derived(seriesWorks.length > 1)
  // The series is the boundary: search covers every character in it.
  let entries = $derived(($allEntries ?? []).filter((e) => e.universeId === $context?.universe.id))
  let byId = $derived(new Map(entries.map((e) => [e.id, e])))
  let tags = $derived(tagSuggestions(entries))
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
  // Tabs by kind; People always, other tabs once they have entries. Search covers every kind.
  let tabs = $derived(kindTabs(entries))
  // Reading mode hides the tabs, so new entries are characters.
  let kind = $derived<EntryKind>(focus ? 'character' : activeKind($listKind, entries))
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
    const workId = $context.work.id
    // First seen: the work being read, at the last page/chapter typed in it.
    const firstSeen = makeFirstSeen(workId, await repo.getLastPlace(workId))
    const entry = createEntry(kind, $context.universe.id, query, Date.now(), [workId], firstSeen)
    await repo.saveEntry(entry)
    query = ''
    location.hash = entryHref(entry.id)
  }

  function submit(event: SubmitEvent) {
    event.preventDefault()
    if (canAdd) add()
    else if (results[0]) location.hash = entryHref(results[0].id)
  }

  function chooseTab(next: EntryKind) {
    listKind.set(next)
  }

  let word = $derived(KIND_WORD[kind])
  let addLabel = $derived(kind === 'character' ? `Add “${query.trim()}”` : `Add ${word} “${query.trim()}”`)

  const STATUS_LABEL: Record<LifeStatus, string> = { alive: 'Alive', dead: 'Dead', unknown: 'Unknown' }
</script>

{#if $works && $works.length === 0}
  <section class="welcome">
    <h1 class="small-caps">Welcome</h1>
    <p>Personae keeps track of the characters in what you read and watch.</p>
    <p>Start with the book or TV show you are reading now.</p>
    <a class="start" href="#/library">Add book or TV show</a>
    <p class="restore">Moving from another device? <a href="#/settings">Restore a backup</a>.</p>
  </section>
{:else}
{#if work}
  <div class="reading-row">
    <a class="reading" href="#/library">
      <span class="label small-caps">Reading now</span>
      <span class="work">
        <strong>{work.title}</strong>{#if edition}<span class="edition">{' · '}{edition.label}</span>{/if}
        {#if isSeries}<span class="series">{' · '}{$context?.universe.name}</span>{/if}
      </span>
      <span class="chevron">›</span>
    </a>
    {#if readingMode !== null}
      <button type="button" class="mode" aria-pressed={readingMode} aria-label="Reading mode" title="Reading mode" onclick={toggleReadingMode}>
        <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
          <path d="M12 6.5C10 5 7 4.5 3 5v13c4-.5 7 0 9 1.5 2-1.5 5-2 9-1.5V5c-4-.5-7 0-9 1.5zM12 6.5v13" />
        </svg>
      </button>
    {/if}
  </div>
{/if}

{#if full && readingMode !== null && tabs.length > 1}
  <div class="tabs" role="tablist" aria-label="Kinds">
    {#each tabs as tab (tab)}
      <button type="button" role="tab" aria-selected={tab === kind} class:on={tab === kind} onclick={() => chooseTab(tab)}>
        {KIND_TAB[tab]}
      </button>
    {/each}
  </div>
{/if}

{#if full && readingMode !== null && entries.length > 0}
  <div class="controls">
    <select aria-label="Sort" value={sortKey} onchange={setSort}>
      {#each sortKeys as key (key)}<option value={key}>{SORT_LABEL[key]}</option>{/each}
    </select>
    <button type="button" class:on={filterCount > 0} aria-expanded={filterOpen} onclick={() => (filterOpen = !filterOpen)}>
      Filter{filterCount ? ` · ${filterCount}` : ''}
    </button>
    <a class="many" href="#/bulk">Add many</a>
  </div>

  {#if filterOpen}
    <div class="filters">
      {#if shows('tags')}
        <select aria-label="Tag" value={filter.tag ?? ''} onchange={(e) => setFilter('tag', e.currentTarget.value)}>
          <option value="">Any tag</option>
          {#each tags as tag (tag)}<option value={tag}>{tag}</option>{/each}
        </select>
      {/if}
      {#if isSeries}
        <select aria-label="Work" value={filter.workId ?? ''} onchange={(e) => setFilter('workId', e.currentTarget.value)}>
          <option value="">Any work</option>
          {#each seriesWorks as w (w.id)}<option value={w.id}>{w.title}</option>{/each}
        </select>
      {/if}
      {#if shows('status') && kind === 'character'}
        <select aria-label="Status" value={filter.status ?? ''} onchange={(e) => setFilter('status', e.currentTarget.value)}>
          <option value="">Any status</option>
          {#each Object.entries(STATUS_LABEL) as [value, label] (value)}<option {value}>{label}</option>{/each}
        </select>
      {/if}
      {#if filterCount}<button type="button" class="clear" onclick={clearFilter}>Clear filter</button>{/if}
    </div>
  {/if}
{/if}

{#if recent.length}
  <section class="recent" aria-label="Recently viewed">
    <h2 class="small-caps">Recent</h2>
    <ul>
      {#each recent as entry (entry.id)}
        <li><a href={entryHref(entry.id)}>{displayName(entry, scope)}</a></li>
      {/each}
    </ul>
  </section>
{/if}

{#if $allEntries && entries.length === 0 && !query && focus}
  <p class="empty">
    Dramatis personae is empty.<br />
    Type the first name you meet in the book below.
  </p>
{:else if $allEntries && entries.length === 0 && !query}
  <p class="empty">
    Dramatis personae is empty.<br />
    Type the first name you meet in the book below,<br />
    or <a href="#/bulk">paste a list of names</a>.
  </p>
{:else if entries.length > 0 && results.length === 0 && (searching || !focus)}
  <p class="empty">
    {searching ? (tabs.length > 1 ? 'Nothing by that name.' : 'No one by that name.') : filterCount ? `No ${KIND_PLURAL[kind]} match the filter.` : `No ${KIND_PLURAL[kind]} yet.`}
  </p>
{/if}

<ul class="list">
  {#each searching || full ? results : [] as entry (entry.id)}
    {@const name = displayName(entry, scope)}
    {@const others = listOtherNames(entry, name, fields)}
    <li>
      <a href={entryHref(entry.id)}>
        <span class="name small-caps">{name}</span>{#if searching && entry.kind !== 'character'}<span class="kind small-caps">{' '}{KIND_WORD[entry.kind]}</span>{/if}{#if shows('status') && entry.kind === 'character' && entry.status === 'dead'}<span class="dead" title="Dead">{' †'}</span>{/if}
        {#if others.length}<span class="aka">({others.join(', ')})</span>{/if}
        {#if shows('summary') && entry.summary}<span class="summary">— {entry.summary}</span>{/if}
      </a>
    </li>
  {/each}
</ul>

<BottomBar>
  {#if canAdd}
    <button class="primary add" onclick={add}>{addLabel}</button>
  {/if}
  <form class="finder" onsubmit={submit}>
    <input
      type="search"
      placeholder="Find or add a {word}…"
      aria-label="Find or add a {word}"
      autocomplete="off"
      enterkeyhint="go"
      bind:value={query}
    />
  </form>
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
  .controls { display: flex; align-items: center; gap: 0.5rem; margin: 0.5rem 0; }
  .controls select { flex: 1; min-width: 0; }
  .controls button { flex: none; }
  .controls button.on { border-color: var(--accent); color: var(--accent); }
  .many { flex: none; color: var(--accent); min-height: var(--tap); line-height: var(--tap); padding: 0 0.25rem; }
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
