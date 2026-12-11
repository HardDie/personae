<script lang="ts">
  import { onMount } from 'svelte'
  import {
    JOINABLE_FIELDS,
    mergeConflicts,
    type MergeChoice,
    type MergeChoices,
    type MergeField,
  } from '../domain/combine'
  import { displayName, type NameScope } from '../domain/names'
  import { search } from '../domain/search'
  import type { Entry, Gender, Id, LifeStatus, Work } from '../domain/types'
  import { activeEdition } from '../domain/work'
  import { t } from '../i18n'
  import { entryHref } from '../router'
  import type { Repo } from '../storage/repo'
  import BottomBar from './BottomBar.svelte'
  import { showToast } from './toast'

  /** `id`: the duplicate; it is folded into the entry picked here. */
  let { repo, id }: { repo: Repo; id: Id } = $props()

  let me = $state.raw<Entry | null>(null)
  let missing = $state(false)
  let others = $state.raw<Entry[]>([])
  let readingWork = $state.raw<Work | undefined>()
  let query = $state('')
  /** Step 2: the survivor, once picked, when fields conflict. */
  let keep = $state.raw<Entry | null>(null)
  let conflicts = $state.raw<MergeField[]>([])
  let choices = $state<MergeChoices>({})
  let busy = false

  let scope = $derived<NameScope>(readingWork ? { workId: readingWork.id, editionId: activeEdition(readingWork)?.id } : {})
  let myName = $derived(me ? displayName(me, scope) : '')
  let keepName = $derived(keep ? displayName(keep, scope) : '')
  let results = $derived(
    query.trim() ? search(others, query) : [...others].sort((a, b) => displayName(a, scope).localeCompare(displayName(b, scope))),
  )

  onMount(async () => {
    const e = await repo.getEntry(id)
    if (!e || e.deletedAt) {
      missing = true
      return
    }
    me = e
    others = (await repo.listEntries(e.universeId)).filter((x) => x.id !== e.id)
    const reading = (await repo.readingContext())?.work
    readingWork = reading?.universeId === e.universeId ? reading : undefined
  })

  function back() {
    if (keep) {
      keep = null
      return
    }
    if (history.length > 1) history.back()
    else location.replace(entryHref(id))
  }

  function pick(other: Entry) {
    if (!me) return
    const found = mergeConflicts(other, me)
    if (found.length === 0) {
      merge(other, {})
      return
    }
    keep = other
    conflicts = found
    choices = Object.fromEntries(found.map((f) => [f, 'keep']))
  }

  async function merge(target: Entry, chosen: MergeChoices) {
    if (!me || busy) return
    busy = true
    const dropId = me.id
    const undo = await repo.mergeEntries(target.id, dropId, chosen)
    location.replace(entryHref(target.id))
    showToast({
      message: $t('merge.done', { name: displayName(target, scope) }),
      actionLabel: $t('common.undo'),
      action: async () => {
        await repo.undoMerge(undo)
        location.hash = entryHref(dropId)
      },
    })
  }

  function submitSearch(event: SubmitEvent) {
    event.preventDefault()
    if (results[0]) pick(results[0])
  }

  /** A value as the card shows it. */
  function shown(entry: Entry, field: MergeField): string {
    if (field === 'gender') return $t(`gender.${entry.gender as Gender}`)
    if (field === 'status') return $t(`lifeStatus.${entry.status as LifeStatus}`)
    return String(entry[field] ?? '').trim()
  }

  function options(field: MergeField): { value: MergeChoice; text: string; who: string }[] {
    if (!keep || !me) return []
    const list: { value: MergeChoice; text: string; who: string }[] = [
      { value: 'keep', text: shown(keep, field), who: keepName },
      { value: 'drop', text: shown(me, field), who: myName },
    ]
    if (JOINABLE_FIELDS.includes(field)) list.push({ value: 'both', text: '', who: $t('merge.both') })
    return list
  }
</script>

<nav>
  <a href={entryHref(id)} class="back" onclick={(e) => { e.preventDefault(); back() }}>‹ {keep ? $t('merge.pickAnother') : myName || $t('common.back')}</a>
</nav>

{#if missing}
  <p class="missing">{$t('card.missing')}</p>
{:else if me && !keep}
  <h1 class="small-caps">{$t('merge.title', { name: myName })}</h1>
  <p class="hint">{$t('merge.hint', { name: myName })}</p>

  {#if others.length === 0}
    <p class="empty">{$t('merge.noOthers')}</p>
  {:else if results.length === 0}
    <p class="empty">{$t('home.nothingByName')}</p>
  {/if}

  <ul class="list">
    {#each results as other (other.id)}
      <li>
        <button type="button" onclick={() => pick(other)}>
          {displayName(other, scope)}{#if other.kind !== 'character'}<span class="kind small-caps">{' '}{$t(`kind.word.${other.kind}`)}</span>{/if}
        </button>
      </li>
    {/each}
  </ul>

  <BottomBar>
    <form onsubmit={submitSearch}>
      <input type="search" placeholder="{$t('merge.find')}…" aria-label={$t('merge.find')} autocomplete="off" enterkeyhint="go" bind:value={query} />
    </form>
  </BottomBar>
{:else if me && keep}
  <h1 class="small-caps">{$t('merge.into', { name: keepName })}</h1>
  <p class="hint">{$t('merge.conflictHint')}</p>

  {#each conflicts as field (field)}
    <fieldset>
      <legend class="small-caps">{$t(`mergeField.${field}`)}</legend>
      {#each options(field) as option (option.value)}
        <label class="choice" class:on={choices[field] === option.value}>
          <input type="radio" name={field} value={option.value} bind:group={choices[field]} />
          <span class="text">
            <span class="who small-caps">{option.who}</span>
            {#if option.text}<span class="value">{option.text}</span>{/if}
          </span>
        </label>
      {/each}
    </fieldset>
  {/each}

  <div class="buttons">
    <button class="primary" onclick={() => keep && merge(keep, $state.snapshot(choices))}>{$t('merge.merge')}</button>
    <button onclick={back}>{$t('common.back')}</button>
  </div>
{/if}

<style>
  nav { padding: 0.75rem 0; }
  .back { text-decoration: none; color: var(--accent); display: inline-block; min-height: var(--tap); line-height: var(--tap); }
  .missing, .empty { color: var(--ink-faded); font-style: italic; }
  .empty { text-align: center; margin-top: 2rem; }
  h1 { font-size: 1.3rem; margin: 0.25rem 0 0.25rem; overflow-wrap: anywhere; }
  .hint { color: var(--ink-faded); font-size: 0.95rem; margin: 0 0 0.75rem; }
  .list { list-style: none; margin: 0; padding: 0; }
  .list li { border-bottom: 1px solid var(--rule); }
  .list button { display: block; width: 100%; text-align: left; border: none; border-radius: 0; background: transparent; padding: 0.7rem 0.25rem; }
  .kind { color: var(--ink-faded); font-size: 0.85rem; }
  fieldset { border: none; padding: 0; margin: 1rem 0 0; }
  legend { color: var(--ink-faded); padding: 0; margin-bottom: 0.3rem; }
  .choice {
    display: flex; align-items: flex-start; gap: 0.6rem; margin-bottom: 0.4rem; padding: 0.5rem 0.75rem;
    border: 1px solid var(--rule); border-radius: var(--radius); cursor: pointer;
  }
  .choice.on { border-color: var(--gilt); background: var(--paper-deep); }
  .choice input { width: 1.2rem; height: 1.2rem; min-height: 1.2rem; flex: none; margin-top: 0.2rem; }
  .text { min-width: 0; }
  .who { display: block; color: var(--ink-faded); font-size: 0.85rem; }
  .value { white-space: pre-wrap; overflow-wrap: anywhere; display: -webkit-box; -webkit-line-clamp: 6; line-clamp: 6; -webkit-box-orient: vertical; overflow: hidden; }
  .buttons { display: flex; gap: 0.5rem; margin-top: 1.25rem; }
  .buttons button { flex: 1; }
</style>
