<script lang="ts">
  import { liveQuery } from 'dexie'
  import { aliases, createCharacter, mainName } from '../domain/entry'
  import { hasExactMatch, search } from '../domain/search'
  import type { Id } from '../domain/types'
  import { entryHref } from '../router'
  import type { Repo } from '../storage/repo'

  let { repo, universeId }: { repo: Repo; universeId: Id } = $props()

  const entries = liveQuery(() => repo.listEntries(universeId))

  let query = $state('')
  let results = $derived(search($entries ?? [], query))
  let canAdd = $derived(query.trim() !== '' && !hasExactMatch($entries ?? [], query))

  async function add() {
    const entry = createCharacter(universeId, query)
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

{#if canAdd}
  <button class="primary add" onclick={add}>Add “{query.trim()}”</button>
{/if}

{#if $entries && $entries.length === 0 && !query}
  <p class="empty">
    Dramatis personae is empty.<br />
    Type the first name you meet in the book.
  </p>
{/if}

<ul class="list">
  {#each results as entry (entry.id)}
    <li>
      <a href={entryHref(entry.id)}>
        <span class="name small-caps">{mainName(entry)}</span>
        {#if aliases(entry).length}<span class="aka">({aliases(entry).join(', ')})</span>{/if}
        {#if entry.summary}<span class="summary">— {entry.summary}</span>{/if}
      </a>
    </li>
  {/each}
</ul>

<style>
  .finder { position: sticky; top: 0; padding: 0.75rem 0; background: var(--paper); z-index: 1; }
  .add { width: 100%; margin-bottom: 0.75rem; }
  .empty { text-align: center; color: var(--ink-faded); font-style: italic; margin-top: 3rem; }
  .list { list-style: none; margin: 0; padding: 0; }
  .list li { border-bottom: 1px solid var(--rule); }
  .list a { display: block; padding: 0.7rem 0.25rem; text-decoration: none; min-height: var(--tap); }
  .name { font-weight: 600; font-size: 1.05rem; }
  .aka { color: var(--ink-faded); margin-left: 0.25rem; }
  .summary { color: var(--ink-faded); font-style: italic; margin-left: 0.25rem; }
</style>
