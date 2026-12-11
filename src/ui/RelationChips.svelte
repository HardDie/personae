<script lang="ts">
  import { liveQuery } from 'dexie'
  import { onDestroy } from 'svelte'
  import { displayName, type NameScope } from '../domain/names'
  import {
    capitalize,
    customWordSuggestions,
    isCompleteRole,
    otherEnd,
    relationsOf,
    roleOf,
    sameRole,
    relationScope,
    splitMembers,
    MEMBER_ROLE,
    withRole,
    type RelationView,
    type Role,
  } from '../domain/relation'
  import { hasKinship } from '../domain/familyTree'
  import { groupOrderFor, relationType, typeChoices } from '../domain/relationTypes'
  import { CUSTOM_TYPE, type EntryKind, type Id, type Relation, type Work } from '../domain/types'
  import { t } from '../i18n'
  import { entryHref, graphHref, relateHref, treeHref } from '../router'
  import type { Repo } from '../storage/repo'
  import { showToast } from './toast'

  let {
    repo,
    entryId,
    kind,
    universeId,
    works,
    scope,
  }: { repo: Repo; entryId: Id; kind: EntryKind; universeId: Id; works: Work[]; scope: NameScope } = $props()

  const relations = liveQuery(() => repo.listRelations(universeId))
  const entries = liveQuery(() => repo.listEntries(universeId))

  const nameOf = (e: Parameters<typeof displayName>[0]) => displayName(e, scope)
  let order = $derived(groupOrderFor(kind))
  let views = $derived(relationsOf(entryId, $relations ?? [], $entries ?? [], nameOf, $t.role, order))
  /** A group card lists its members apart from other relations. */
  let isGroup = $derived(kind === 'group')
  let parts = $derived(isGroup ? splitMembers(views) : { members: [], rest: views })
  /** The family tree is offered only to characters with family. */
  let showTree = $derived(kind === 'character' && hasKinship(entryId, $relations ?? [], $entries ?? []))
  let suggestions = $derived(customWordSuggestions($relations ?? []))
  let isSeries = $derived(works.length > 1)
  let typeGroups = $derived(order.map((group) => ({ group, choices: typeChoices(group) })))

  /** The relation open in the editor, as last saved. */
  let editing = $state.raw<Relation | null>(null)
  let otherName = $state('')
  let roleType = $state('')
  let word = $state('')
  let inverseWord = $state('')
  let note = $state('')
  let fromWorkId = $state<Id | ''>('')
  let untilWorkId = $state<Id | ''>('')

  function open(view: RelationView) {
    flush()
    const role = roleOf(view.relation, entryId)
    editing = view.relation
    otherName = nameOf(view.other)
    roleType = role.type
    word = role.label ?? ''
    inverseWord = role.inverseLabel ?? ''
    note = view.relation.note
    fromWorkId = view.relation.fromWorkId ?? ''
    untilWorkId = view.relation.untilWorkId ?? ''
  }

  /** The editor's fields applied to a relation. The role re-orients the record only when it changed. */
  function compose(r: Relation): Relation {
    const role: Role = { type: roleType, label: word, inverseLabel: inverseWord }
    const changedRole = isCompleteRole(role) && !sameRole(role, roleOf(r, entryId))
    const base = changedRole ? withRole(r, entryId, otherEnd(r, entryId), role) : r
    const { fromWorkId: _f, untilWorkId: _u, ...rest } = base
    return {
      ...rest,
      note: note.trim(),
      ...(fromWorkId && { fromWorkId }),
      ...(untilWorkId && { untilWorkId }),
    }
  }

  // Saves run one after another, so quick changes never overwrite each other.
  let queue: Promise<void> = Promise.resolve()
  let timer: ReturnType<typeof setTimeout> | undefined

  function save(): Promise<void> {
    clearTimeout(timer)
    timer = undefined
    const target = editing
    if (!target) return queue
    // Fields are read now, not later: the editor may close or switch first.
    const next = compose(target)
    queue = queue.then(async () => {
      const saved = await repo.saveRelation(next)
      if (editing?.id === saved.id) editing = saved
    })
    return queue
  }

  /** Text fields save shortly after typing; selects save at once. */
  function typed() {
    clearTimeout(timer)
    timer = setTimeout(save, 400)
  }

  function flush() {
    if (timer) save()
  }

  function close() {
    flush()
    editing = null
  }

  async function remove() {
    if (!editing) return
    const removedId = editing.id
    const label = `${capitalize(roleWordOf(editing))} · ${otherName}`
    clearTimeout(timer)
    timer = undefined
    editing = null
    await queue
    await repo.deleteRelation(removedId)
    showToast({
      message: $t('relation.removed', { label }),
      actionLabel: $t('common.undo'),
      action: () => repo.restoreRelation(removedId),
    })
  }

  function roleWordOf(r: Relation): string {
    return views.find((v) => v.relation.id === r.id)?.word ?? $t('relation.fallback')
  }

  onDestroy(flush)
</script>

{#snippet chipList(list: RelationView[], members: boolean)}
  <ul class="chips">
    {#each list as view (view.relation.id)}
      {@const name = nameOf(view.other)}
      {@const scopeText = isSeries ? $t.scope(relationScope(view.relation, works)) : ''}
      {@const extra = [view.relation.note, scopeText].filter(Boolean).join(' · ')}
      <li class:open={editing?.id === view.relation.id}>
        <a href={entryHref(view.other.id)}>
          {#if !members}<span class="word small-caps">{capitalize(view.word)}</span>{/if}
          <span class="name">{name}</span>
          {#if extra}<span class="extra">{extra}</span>{/if}
        </a>
        <button
          type="button"
          aria-label={members ? $t('relation.editMember', { name }) : $t('relation.edit', { word: capitalize(view.word), name })}
          aria-expanded={editing?.id === view.relation.id}
          onclick={() => (editing?.id === view.relation.id ? close() : open(view))}>✎</button
        >
      </li>
    {/each}
  </ul>
  {#if editing && list.some((v) => v.relation.id === editing?.id)}{@render editor()}{/if}
{/snippet}

{#snippet editor()}
  <div class="editor">
    <label>
      <span class="small-caps">{$t('relation.otherIs', { name: otherName })}</span>
      <select bind:value={roleType} onchange={save} aria-label={$t('relation.type')}>
        {#each typeGroups as { group, choices } (group)}
          <optgroup label={$t(`relationGroup.${group}`)}>
            {#each choices as choice (choice.role)}<option value={choice.role}>{capitalize($t.words(choice.wordsType).neutral)}</option>{/each}
          </optgroup>
        {/each}
        <option value={CUSTOM_TYPE}>{$t('relation.custom')}</option>
        {#if roleType !== CUSTOM_TYPE && !relationType(roleType)}
          <option value={roleType}>{$t('relation.newerApp')}</option>
        {/if}
      </select>
    </label>
    {#if roleType === CUSTOM_TYPE}
      <div class="pair">
        <label>
          <span class="small-caps">{$t('relation.word')}</span>
          <input bind:value={word} oninput={typed} list="relation-words" aria-label={$t('relation.theirRole')} placeholder={$t('relation.wordHint')} />
        </label>
        <label>
          <span class="small-caps">{$t('relation.reverse')}</span>
          <input bind:value={inverseWord} oninput={typed} list="relation-words" aria-label={$t('relation.myRole')} placeholder={$t('relation.optional')} />
        </label>
      </div>
      <datalist id="relation-words">
        {#each suggestions as option (option)}<option value={option}></option>{/each}
      </datalist>
    {/if}
    <label>
      <span class="small-caps">{$t('relation.note')}</span>
      <input bind:value={note} oninput={typed} aria-label={$t('relation.noteLabel')} placeholder={$t('relation.noteHint')} />
    </label>
    {#if isSeries}
      <div class="pair">
        <label>
          <span class="small-caps">{$t('relation.from')}</span>
          <select bind:value={fromWorkId} onchange={save} aria-label={$t('relation.fromWork')}>
            <option value="">—</option>
            {#each works as work (work.id)}<option value={work.id}>{work.title}</option>{/each}
          </select>
        </label>
        <label>
          <span class="small-caps">{$t('relation.until')}</span>
          <select bind:value={untilWorkId} onchange={save} aria-label={$t('relation.untilWork')}>
            <option value="">—</option>
            {#each works as work (work.id)}<option value={work.id}>{work.title}</option>{/each}
          </select>
        </label>
      </div>
    {/if}
    <div class="actions">
      <button type="button" class="delete" onclick={remove}>{$t('relation.remove')}</button>
      <button type="button" class="primary" onclick={close}>{$t('common.done')}</button>
    </div>
  </div>
{/snippet}

{#if isGroup}
  <section class="members" aria-label={$t('relation.members')}>
    <h2 class="small-caps">{$t('relation.members')}{parts.members.length ? ` (${$t.number(parts.members.length)})` : ''}</h2>
    {#if parts.members.length}{@render chipList(parts.members, true)}{/if}
    <a class="add-member" href={relateHref(entryId, MEMBER_ROLE)}>{$t('relation.addMember')}</a>
  </section>
{/if}

{#snippet graphLinks()}
  <span class="views">
    <a href={graphHref(entryId)}>{$t('relation.graph')}</a>
    {#if showTree}<a href={treeHref(entryId)}>{$t('relation.tree')}</a>{/if}
  </span>
{/snippet}

{#if parts.rest.length}
  <section class="relations" aria-label={$t('relation.relations')}>
    <div class="head">
      <h2 class="small-caps">{$t('relation.relations')}</h2>
      {@render graphLinks()}
    </div>
    {@render chipList(parts.rest, false)}
  </section>
{:else if views.length}
  <div class="head">{@render graphLinks()}</div>
{/if}

<style>
  .relations, .members { margin-top: 1.1rem; }
  .head { display: flex; align-items: baseline; justify-content: space-between; gap: 0.75rem; }
  .views { display: flex; gap: 1rem; margin-left: auto; }
  .views a { display: inline-block; min-height: var(--tap); line-height: var(--tap); color: var(--accent); font-size: 0.95rem; }
  .add-member { display: inline-block; margin-top: 0.25rem; min-height: var(--tap); line-height: var(--tap); color: var(--accent); }
  h2 { font-size: 1rem; font-weight: normal; color: var(--ink-faded); margin: 0 0 0.35rem; }
  .chips { list-style: none; margin: 0; padding: 0; display: flex; flex-wrap: wrap; gap: 0.4rem; }
  .chips li { display: flex; align-items: stretch; border: 1px solid var(--rule); border-radius: 999px; background: var(--paper-deep); max-width: 100%; }
  .chips li.open { border-color: var(--gilt); }
  .chips a { display: flex; flex-wrap: wrap; align-items: baseline; column-gap: 0.35rem; padding: 0.35rem 0 0.35rem 0.75rem; min-height: 2.5rem; text-decoration: none; min-width: 0; }
  .word { color: var(--ink-faded); font-size: 0.9rem; }
  .name { font-weight: 600; }
  .extra { color: var(--ink-faded); font-size: 0.8rem; font-style: italic; }
  .chips button { min-height: 2.5rem; padding: 0 0.7rem; border: none; background: transparent; color: var(--ink-faded); border-radius: 999px; }
  .editor { margin-top: 0.6rem; padding: 0.75rem; border: 1px solid var(--gilt); border-radius: var(--radius); display: grid; gap: 0.6rem; }
  .editor label span { display: block; color: var(--ink-faded); margin-bottom: 0.2rem; }
  .pair { display: grid; grid-template-columns: 1fr 1fr; gap: 0.5rem; }
  .actions { display: flex; justify-content: space-between; gap: 0.5rem; }
  .delete { color: var(--danger); background: transparent; }
</style>
