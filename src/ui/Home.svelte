<script lang="ts">
  import { liveQuery } from 'dexie'
  import { createCharacter, makeFirstSeen } from '../domain/entry'
  import { displayName, otherNames } from '../domain/names'
  import { hasExactMatch, search } from '../domain/search'
  import { activeEdition } from '../domain/work'
  import { entryHref } from '../router'
  import type { Repo } from '../storage/repo'

  let { repo }: { repo: Repo } = $props()

  const context = liveQuery(() => repo.readingContext())
  const allEntries = liveQuery(() => repo.listLiveEntries())

  let query = $state('')
  let onlyThisWork = $state(false)

  let work = $derived($context?.work)
  let edition = $derived(work ? activeEdition(work) : undefined)
  let scope = $derived({ workId: work?.id, editionId: edition?.id })
  let isSeries = $derived(($context?.universeWorks.length ?? 0) > 1)
  // The series is the boundary: search covers every character in it.
  let entries = $derived(($allEntries ?? []).filter((e) => e.universeId === $context?.universe.id))
  let visible = $derived(onlyThisWork && work ? entries.filter((e) => e.workIds.includes(work.id)) : entries)
  let results = $derived(search(visible, query))
  let canAdd = $derived(query.trim() !== '' && !hasExactMatch(entries, query))

  async function add() {
    if (!$context) return
    const workId = $context.work.id
    // First seen: the work being read, at the last page/chapter typed in it.
    const firstSeen = makeFirstSeen(workId, await repo.getLastPlace(workId))
    const entry = createCharacter($context.universe.id, query, Date.now(), [workId], firstSeen)
    await repo.saveEntry(entry)
    query = ''
    location.hash = entryHref(entry.id)
  }

  function submit(event: SubmitEvent) {
    event.preventDefault()
    if (canAdd) add()
    else if (results[0]) location.hash = entryHref(results[0].id)
  }
</script>

{#if work}
  <a class="reading" href="#/library">
    <span class="label small-caps">Reading now</span>
    <span class="work">
      <strong>{work.title}</strong>{#if edition}<span class="edition">{' · '}{edition.label}</span>{/if}
      {#if isSeries}<span class="series">{' · '}{$context?.universe.name}</span>{/if}
    </span>
    <span class="chevron">›</span>
  </a>
{/if}

<form class="finder" onsubmit={submit}>
  <input
    type="search"
    placeholder="Find or add a character…"
    aria-label="Find or add a character"
    autocomplete="off"
    enterkeyhint="go"
    bind:value={query}
  />
</form>

{#if isSeries}
  <label class="filter">
    <input type="checkbox" bind:checked={onlyThisWork} />
    Only characters of “{work?.title}”
  </label>
{/if}

{#if canAdd}
  <button class="primary add" onclick={add}>Add “{query.trim()}”</button>
{/if}

{#if $allEntries && entries.length === 0 && !query}
  <p class="empty">
    Dramatis personae is empty.<br />
    Type the first name you meet in the book.
  </p>
{/if}

<ul class="list">
  {#each results as entry (entry.id)}
    {@const name = displayName(entry, scope)}
    {@const others = otherNames(entry, name)}
    <li>
      <a href={entryHref(entry.id)}>
        <span class="name small-caps">{name}</span>{#if entry.status === 'dead'}<span class="dead" title="Dead">{' †'}</span>{/if}
        {#if others.length}<span class="aka">({others.join(', ')})</span>{/if}
        {#if entry.summary}<span class="summary">— {entry.summary}</span>{/if}
      </a>
    </li>
  {/each}
</ul>

<style>
  .reading { display: flex; align-items: center; gap: 0.5rem; margin-top: 0.75rem; padding: 0.4rem 0; text-decoration: none; min-height: var(--tap); }
  .reading .label { color: var(--ink-faded); font-size: 0.85rem; white-space: nowrap; }
  .reading .work { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .reading .edition, .reading .series { color: var(--ink-faded); }
  .reading .chevron { color: var(--accent); font-size: 1.3rem; }
  .finder { position: sticky; top: 0; padding: 0.5rem 0 0.75rem; background: var(--paper); z-index: 1; }
  .filter { display: flex; align-items: center; gap: 0.5rem; margin: -0.25rem 0 0.75rem; color: var(--ink-faded); font-size: 0.95rem; }
  .filter input { width: 1.2rem; min-height: 1.2rem; height: 1.2rem; }
  .add { width: 100%; margin-bottom: 0.75rem; }
  .empty { text-align: center; color: var(--ink-faded); font-style: italic; margin-top: 3rem; }
  .list { list-style: none; margin: 0; padding: 0; }
  .list li { border-bottom: 1px solid var(--rule); }
  .list a { display: block; padding: 0.7rem 0.25rem; text-decoration: none; min-height: var(--tap); }
  .name { font-weight: 600; font-size: 1.05rem; }
  .dead { color: var(--ink-faded); }
  .aka { color: var(--ink-faded); margin-left: 0.25rem; }
  .summary { color: var(--ink-faded); font-style: italic; margin-left: 0.25rem; }
</style>
