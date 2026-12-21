<script lang="ts">
  import { flushSync, onMount } from 'svelte'
  import { createEntry, makeFirstSeen } from '../domain/entry'
  import { displayName, nameScope, type NameScope } from '../domain/names'
  import { capitalize, createRelation, customRoleSuggestions, customWordSuggestions, findDuplicate, isCompleteRole, type Role } from '../domain/relation'
  import { groupOrderFor, kindForNewEntry, relationType, typeChoices } from '../domain/relationTypes'
  import { hasExactMatch, search } from '../domain/search'
  import { CUSTOM_TYPE, type Entry, type Id, type Relation, type Work } from '../domain/types'
  import { t } from '../i18n'
  import { genderedHint } from '../i18n/words'
  import { entryHref } from '../router'
  import type { Repo } from '../storage/repo'
  import BottomBar from './BottomBar.svelte'
  import { searchScroll } from './searchScroll'
  import { showToast } from './toast'

  /** `preset`: a role chosen in advance, e.g. "member-of" from a group's "Add member". */
  let { repo, id, preset }: { repo: Repo; id: Id; preset?: string } = $props()

  let me = $state.raw<Entry | null>(null)
  let missing = $state(false)
  /** Other live entries of the series. */
  let others = $state.raw<Entry[]>([])
  let relations = $state.raw<Relation[]>([])
  /** The work being read, if it belongs to this series. */
  let readingWork = $state.raw<Work | undefined>()
  /** Step 1 result; step 2 starts once it is set. */
  let role = $state.raw<Role | null>(null)
  let customOpen = $state(false)
  let customWord = $state('')
  let customInverse = $state('')
  let query = $state('')
  let busy = false
  let searchBox = $state<HTMLInputElement>()
  let customBox = $state<HTMLInputElement>()
  let resultsEl = $state<HTMLElement>()
  /** Like Home: typing scrolls the header away, the results to the top. */
  const queryInput = searchScroll(() => resultsEl)

  let groups = $derived(me ? groupOrderFor(me.kind).map((group) => ({ group, choices: typeChoices(group) })) : [])

  let scope = $derived<NameScope>(nameScope(readingWork))
  let myName = $derived(me ? displayName(me, scope) : '')
  let suggestions = $derived(customWordSuggestions(relations))
  /** Custom types used before in this series: one tap picks both words. */
  let usedCustom = $derived(customRoleSuggestions(relations))
  let results = $derived(
    query.trim() ? search(others, query) : [...others].sort((a, b) => displayName(a, scope).localeCompare(displayName(b, scope))),
  )
  let canAdd = $derived(query.trim() !== '' && !hasExactMatch(others, query))
  /** "Mother / father" style title of the chosen role. */
  let roleTitle = $derived(role ? capitalize($t.role(role, { gender: 'unknown' })) : '')
  /** Link words describe this entry: "Arya member of…". */
  let isLink = $derived(!!role && relationType(role.type)?.group === 'link')
  /** What a new entry from this picker will be: a place for "lives in", and so on. */
  let newKind = $derived(role ? kindForNewEntry(role.type) : 'character')

  onMount(async () => {
    const e = await repo.getEntry(id)
    if (!e || e.deletedAt) {
      missing = true
      return
    }
    me = e
    others = (await repo.listEntries(e.universeId)).filter((x) => x.id !== e.id)
    relations = await repo.listRelations(e.universeId)
    const reading = (await repo.readingContext())?.work
    readingWork = reading?.universeId === e.universeId ? reading : undefined
    if (preset && relationType(preset)) choose({ type: preset })
  })

  /** Picks the role; the search field opens and focuses in the same tap (iOS keyboard). */
  function choose(next: Role) {
    role = next
    flushSync()
    searchBox?.focus()
  }

  function openCustom() {
    customOpen = true
    flushSync()
    customBox?.focus()
  }

  function submitCustom(event: SubmitEvent) {
    event.preventDefault()
    const next: Role = { type: CUSTOM_TYPE, label: customWord, inverseLabel: customInverse }
    if (isCompleteRole(next)) choose(next)
  }

  /** Back to the card this picker was opened from. */
  function done() {
    if (history.length > 1) history.back()
    else location.replace(entryHref(id))
  }

  /** Saves the relation (unless it exists) and goes back. Callers set `busy` first. */
  async function save(other: Entry) {
    if (!me || !role) return
    const chosen = role
    const duplicate = findDuplicate(relations, me.id, other.id, chosen)
    if (duplicate) {
      showToast({ message: $t('picker.alreadyLinked', { word: $t.role(chosen, other), name: displayName(other, scope) }) })
    } else {
      await repo.saveRelation(createRelation(me.universeId, me.id, other.id, chosen))
    }
    done()
  }

  async function link(other: Entry) {
    if (busy) return
    busy = true
    await save(other)
  }

  async function addAndLink() {
    const name = query.trim()
    if (!me || !role || busy || !name) return
    busy = true
    query = ''
    // Like Home: the work being read and its last place; else the works of this character.
    const workIds = readingWork ? [readingWork.id] : [...me.workIds]
    const firstSeen = readingWork ? makeFirstSeen(readingWork.id, await repo.getLastPlace(readingWork.id)) : undefined
    const entry = await repo.saveEntry(createEntry(newKind, me.universeId, name, Date.now(), workIds, firstSeen, readingWork?.activeEditionId))
    await save(entry)
  }

  function submitSearch(event: SubmitEvent) {
    event.preventDefault()
    if (results[0] && !canAdd) link(results[0])
    else if (canAdd) addAndLink()
  }
</script>

<nav><a href={entryHref(id)} class="back" onclick={(e) => { e.preventDefault(); done() }}>‹ {myName || $t('common.back')}</a></nav>

{#if missing}
  <p class="missing">{$t('card.missing')}</p>
{:else if me && !role}
  <h1 class="small-caps">{$t(me.kind === 'character' ? 'picker.whoIs' : 'picker.howLinked', { name: myName })}</h1>
  {#each groups as { group, choices } (group)}
    <section>
      <h2 class="small-caps">{group === 'link' ? `${$t(`relationGroup.${group}`)} · ${myName}…` : $t(`relationGroup.${group}`)}</h2>
      <ul class="types">
        {#each choices as choice (choice.role)}
          {@const words = $t.words(choice.wordsType)}
          {@const hint = genderedHint(words)}
          <li>
            <button type="button" onclick={() => choose({ type: choice.role })}>
              {capitalize(words.neutral)}{#if hint}<span class="hint">{hint}</span>{/if}
            </button>
          </li>
        {/each}
      </ul>
    </section>
  {/each}

  <section>
    <h2 class="small-caps">{$t('picker.yourOwn')}</h2>
    {#if usedCustom.length > 0}
      <ul class="types used">
        {#each usedCustom as custom (`${custom.label}\n${custom.inverseLabel}`)}
          <li>
            <button type="button" onclick={() => choose(custom)}>
              {capitalize(custom.label ?? '')}{#if custom.inverseLabel}<span class="hint">↔ {custom.inverseLabel}</span>{/if}
            </button>
          </li>
        {/each}
      </ul>
    {/if}
    {#if customOpen}
      <form class="custom" onsubmit={submitCustom}>
        <label>
          <span class="small-caps">{$t('picker.theyAre', { name: myName })}</span>
          <input bind:this={customBox} bind:value={customWord} list="custom-words" placeholder={$t('picker.theyAreHint')} aria-label={$t('relation.theirRole')} />
        </label>
        <label>
          <span class="small-caps">{$t('picker.andIs', { name: myName })}</span>
          <input bind:value={customInverse} list="custom-words" placeholder={$t('picker.andIsHint')} aria-label={$t('picker.nameRole', { name: myName })} />
        </label>
        <button class="primary" type="submit" disabled={!customWord.trim()}>{$t('common.next')}</button>
      </form>
      <datalist id="custom-words">
        {#each suggestions as option (option)}<option value={option}></option>{/each}
      </datalist>
    {:else}
      <button type="button" class="wide" onclick={openCustom}>{$t('picker.customType')}</button>
    {/if}
  </section>
{:else if me && role}
  <div class="chosen">
    {#if isLink}
      <span>{myName} <span class="small-caps">{roleTitle.toLowerCase()}</span>…</span>
    {:else}
      <span><span class="small-caps">{roleTitle}</span> {$t('picker.of', { name: myName })}</span>
    {/if}
    <button type="button" onclick={() => (role = null)}>{$t('picker.change')}</button>
  </div>

  <!-- While searching it is at least a screen tall: the header can scroll out of view. -->
  <div class="results" class:searching={query.trim() !== ''} bind:this={resultsEl}>
  {#if others.length === 0 && !query}
    <p class="empty">{$t('picker.noOthers')}</p>
  {:else if results.length === 0 && query.trim()}
    <p class="empty">{$t('home.noOneByName')}</p>
  {/if}

  <ul class="list">
    {#each results as other (other.id)}
      <li>
        <button type="button" onclick={() => link(other)}>
          {displayName(other, scope)}{#if other.kind !== 'character'}<span class="kind small-caps">{' '}{$t(`kind.word.${other.kind}`)}</span>{/if}
        </button>
      </li>
    {/each}
  </ul>
  </div>

  <BottomBar>
    {#if canAdd}
      <button class="primary add" onclick={addAndLink}>{$t(`add.named.${newKind}`, { name: query.trim() })}</button>
    {/if}
    <form onsubmit={submitSearch}>
      <input
        bind:this={searchBox}
        type="search"
        placeholder="{$t(`find.${newKind}`)}…"
        aria-label={$t(`picker.findOther.${newKind}`)}
        autocomplete="off"
        enterkeyhint="go"
        bind:value={query}
        oninput={queryInput}
      />
    </form>
  </BottomBar>
{/if}

<style>
  nav { padding: 0.75rem 0; }
  .back { text-decoration: none; color: var(--accent); display: inline-block; min-height: var(--tap); line-height: var(--tap); }
  .missing, .empty { color: var(--ink-faded); font-style: italic; }
  .empty { text-align: center; margin-top: 2rem; }
  h1 { font-size: 1.3rem; margin: 0.25rem 0 0.5rem; }
  h2 { font-size: 0.85rem; font-weight: normal; color: var(--ink-faded); margin: 1rem 0 0.4rem; }
  .types { list-style: none; margin: 0; padding: 0; display: flex; flex-wrap: wrap; gap: 0.4rem; }
  .types button { border-radius: 999px; padding: 0.2rem 0.9rem; display: inline-flex; flex-direction: column; justify-content: center; line-height: 1.15; }
  .used { margin-bottom: 0.6rem; }
  .hint { font-size: 0.75rem; color: var(--ink-faded); }
  .custom { display: grid; gap: 0.75rem; }
  .custom label span { display: block; color: var(--ink-faded); margin-bottom: 0.25rem; }
  .wide { width: 100%; }
  .chosen { display: flex; align-items: center; justify-content: space-between; gap: 0.5rem; margin-bottom: 0.5rem; padding-bottom: 0.5rem; border-bottom: 2px solid var(--gilt); font-size: 1.1rem; }
  .chosen .small-caps { font-weight: 600; }
  .chosen button { flex: none; }
  .results.searching { min-height: 100vh; }
  .list { list-style: none; margin: 0; padding: 0; }
  .list li { border-bottom: 1px solid var(--rule); }
  .list button { display: block; width: 100%; text-align: left; border: none; border-radius: 0; background: transparent; padding: 0.7rem 0.25rem; }
  .add { width: 100%; margin-bottom: 0.5rem; }
  .kind { color: var(--ink-faded); font-size: 0.85rem; }
</style>
