<script lang="ts">
  import { flushSync, onDestroy, onMount } from 'svelte'
  import { aliases, mainName, makeFirstSeen, parseAliases, withNames } from '../domain/entry'
  import { fieldsForKind, KINDS } from '../domain/kinds'
  import { scopedName, setScopedName } from '../domain/names'
  import { addNote, editNote, newestFirst } from '../domain/notes'
  import { raceSuggestions, tagSuggestions } from '../domain/suggest'
  import { addTag, removeTag } from '../domain/tags'
  import type { CardField, Entry, EntryKind, Gender, Id, LifeStatus, NoteItem, Work } from '../domain/types'
  import { activeEdition } from '../domain/work'
  import { normalizeWorkNotes } from '../domain/workNotes'
  import { t } from '../i18n'
  import { entryHref, mergeHref, relateHref, workHref } from '../router'
  import type { Repo } from '../storage/repo'
  import { autosize } from './autosize'
  import BottomBar from './BottomBar.svelte'
  import RelationChips from './RelationChips.svelte'
  import { showToast } from './toast'

  let { repo, id }: { repo: Repo; id: Id } = $props()

  let entry = $state<Entry | null>(null)
  let missing = $state(false)
  let kind = $state<EntryKind>('character')
  /** The small kind chooser under the name is open. */
  let kindOpen = $state(false)
  let name = $state('')
  let aliasText = $state('')
  let summary = $state('')
  let appearance = $state('')
  let notes = $state('')
  let gender = $state<Gender>('unknown')
  let status = $state<LifeStatus>('unknown')
  let race = $state('')
  let age = $state('')
  let occupation = $state('')
  let whereabouts = $state('')
  let tags = $state<string[]>([])
  let tagInput = $state('')
  let log = $state.raw<NoteItem[]>([])
  let noteText = $state('')
  let notePlace = $state('')
  /** The quick-note box in the bottom bar is open. */
  let composing = $state(false)
  let noteBox = $state<HTMLTextAreaElement>()
  let firstSeenWorkId = $state<Id | ''>('')
  let firstSeenPlace = $state('')
  /** Works of the character's series, in the series order. */
  let works = $state.raw<Work[]>([])
  let workIds = $state<Id[]>([])
  /** A note per work, as typed; hidden but kept while the work is unchecked. */
  let workNotes = $state<Record<Id, string>>({})
  /** The work being read, if it belongs to this character's series. */
  let readingWork = $state.raw<Work | undefined>()
  let tagOptions = $state.raw<string[]>([])
  let raceOptions = $state.raw<string[]>([])
  /** Optional fields the series shows. Hidden fields keep their data. */
  let fields = $state.raw<CardField[]>([])
  /** Places, groups, items and terms skip the character-only fields. */
  let kindFields = $derived(fieldsForKind(fields, kind))
  const shows = (field: CardField) => kindFields.includes(field)
  /** Names per edition, keyed "workId/editionId". */
  let editionNames = $state<Record<string, string>>({})

  const key = (workId: Id, editionId: Id) => `${workId}/${editionId}`
  // Editions of the works the character appears in.
  let editionSlots = $derived(
    works
      .filter((w) => workIds.includes(w.id))
      .flatMap((w) => w.editions.map((e) => ({ work: w, edition: e, key: key(w.id, e.id) }))),
  )
  let isSeries = $derived(works.length > 1)
  /** Card fields are set on a work's screen; any work of the series will do. */
  let settingsWork = $derived(readingWork ?? works[0])
  let shownLog = $derived(newestFirst(log))
  /** Names of other characters follow the edition being read. */
  let nameScope = $derived(readingWork ? { workId: readingWork.id, editionId: activeEdition(readingWork)?.id } : {})

  onMount(async () => {
    const e = await repo.getEntry(id)
    if (!e || e.deletedAt) {
      missing = true
      return
    }
    entry = e
    repo.markViewed(e.id)
    kind = e.kind
    name = mainName(e)
    aliasText = aliases(e).join(', ')
    summary = e.summary
    appearance = e.appearance
    notes = e.notes
    gender = e.gender
    status = e.status
    race = e.race
    age = e.age
    occupation = e.occupation
    whereabouts = e.location
    tags = [...e.tags]
    log = e.log
    firstSeenWorkId = e.firstSeen?.workId ?? ''
    firstSeenPlace = e.firstSeen?.place ?? ''
    workIds = [...e.workIds]
    workNotes = { ...e.workNotes }
    works = (await repo.listWorks()).filter((w) => w.universeId === e.universeId)
    fields = (await repo.listUniverses()).find((u) => u.id === e.universeId)?.cardFields ?? []
    for (const w of works) {
      for (const ed of w.editions) editionNames[key(w.id, ed.id)] = scopedName(e, w.id, ed.id) ?? ''
    }
    const reading = (await repo.readingContext())?.work
    readingWork = reading?.universeId === e.universeId ? reading : undefined
    if (readingWork) notePlace = await repo.getLastPlace(readingWork.id)
    const series = await repo.listEntries(e.universeId)
    tagOptions = tagSuggestions(series)
    raceOptions = raceSuggestions(series)
  })

  function chooseKind(next: EntryKind) {
    kindOpen = false
    if (next === kind) return
    kind = next
    save()
  }

  function toggleWork(workId: Id, on: boolean) {
    workIds = on ? [...workIds, workId] : workIds.filter((x) => x !== workId)
    changed()
  }

  function commitTag() {
    tags = addTag(tags, tagInput.replace(/,/g, ''))
    tagInput = ''
    changed()
  }

  function tagKey(event: KeyboardEvent) {
    if (event.key === 'Enter' || event.key === ',') {
      event.preventDefault()
      commitTag()
    }
  }

  function dropTag(tag: string) {
    tags = removeTag(tags, tag)
    changed()
  }

  function firstSeenPlaceInput() {
    // Typing a place picks a work, so the marker is not lost.
    if (!firstSeenWorkId) firstSeenWorkId = (readingWork ?? works[0])?.id ?? ''
    changed()
  }

  function openComposer() {
    composing = true
    // Render and focus in the same tap, or iOS does not show the keyboard.
    flushSync()
    noteBox?.focus()
  }

  async function addQuickNote(event: SubmitEvent) {
    event.preventDefault()
    if (!noteText.trim()) return
    log = addNote(log, noteText, notePlace, readingWork?.id)
    noteText = ''
    composing = false
    if (readingWork) await repo.setLastPlace(readingWork.id, notePlace)
    await save()
  }

  function changeNote(noteId: Id, text: string) {
    log = editNote(log, noteId, text)
    save()
  }

  function placeLabel(note: NoteItem): string {
    const work = isSeries ? works.find((w) => w.id === note.workId)?.title : undefined
    return [work, note.place].filter(Boolean).join(' · ')
  }

  // Autosave: no Save button, write shortly after the last keystroke.
  let timer: ReturnType<typeof setTimeout> | undefined
  function changed() {
    clearTimeout(timer)
    timer = setTimeout(save, 400)
  }

  async function save() {
    clearTimeout(timer)
    timer = undefined
    if (!entry) return
    const main = name.trim() || mainName(entry)
    let names = withNames(entry, main, parseAliases(aliasText))
    for (const slot of editionSlots) names = setScopedName(names, slot.work.id, slot.edition.id, editionNames[slot.key] ?? '')
    const { firstSeen: _, ...rest } = $state.snapshot(entry)
    const firstSeen = makeFirstSeen(firstSeenWorkId || undefined, firstSeenPlace)
    entry = await repo.saveEntry({
      ...rest,
      kind,
      names,
      workIds: $state.snapshot(workIds),
      workNotes: normalizeWorkNotes($state.snapshot(workNotes)),
      summary: summary.trim(),
      appearance,
      notes,
      gender,
      status,
      race: race.trim(),
      age: age.trim(),
      occupation: occupation.trim(),
      location: whereabouts.trim(),
      tags: $state.snapshot(tags),
      log,
      ...(firstSeen && { firstSeen }),
    })
  }

  onDestroy(() => {
    if (timer) save()
  })

  async function remove() {
    if (!entry) return
    const { id: removedId } = entry
    const removedName = mainName(entry)
    clearTimeout(timer)
    timer = undefined
    await repo.deleteEntry(removedId)
    location.hash = '#/'
    showToast({
      message: $t('card.deleted', { name: removedName }),
      actionLabel: $t('common.undo'),
      action: async () => {
        await repo.restoreEntry(removedId)
        location.hash = entryHref(removedId)
      },
    })
  }
</script>

<nav><a href="#/" class="back">‹ {$t(`list.all.${kind}`)}</a></nav>

{#if missing}
  <p class="missing">{$t('card.missing')}</p>
{:else if entry}
  <article>
    <div class="title-row">
      <input class="title small-caps" bind:value={name} oninput={changed} aria-label={$t('card.name')} />
      <button
        type="button"
        class="kind small-caps"
        aria-label={$t('card.kindIs', { kind: $t(`kind.word.${kind}`) })}
        aria-expanded={kindOpen}
        onclick={() => (kindOpen = !kindOpen)}>{$t(`kind.word.${kind}`)}</button
      >
    </div>
    {#if kindOpen}
      <div class="kinds" role="radiogroup" aria-label={$t('card.kind')}>
        {#each KINDS as k (k)}
          <button type="button" role="radio" aria-checked={k === kind} class:on={k === kind} onclick={() => chooseKind(k)}>
            {$t(`kind.word.${k}`)}
          </button>
        {/each}
      </div>
    {/if}

    {#if shows('aliases')}
      <label>
        <span class="small-caps">{$t('field.aliases')}</span>
        <input bind:value={aliasText} oninput={changed} placeholder={$t('card.aliasesHint')} />
      </label>
    {/if}

    {#each editionSlots as slot (slot.key)}
      <label>
        <span class="small-caps">{$t('card.nameIn', { work: slot.work.title, edition: slot.edition.label })}</span>
        <input bind:value={editionNames[slot.key]} oninput={changed} placeholder={name} />
      </label>
    {/each}

    {#if shows('summary')}
      <label>
        <span class="small-caps">{$t('field.summary')}</span>
        <input bind:value={summary} oninput={changed} placeholder={$t(`card.summaryHint.${kind}`)} />
      </label>
    {/if}

    {#if shownLog.length}
      <ul class="log">
        {#each shownLog as note (note.id)}
          {@const where = placeLabel(note)}
          <li>
            {#if where}<span class="where small-caps">{where}</span>{/if}
            <textarea
              class="note"
              aria-label={$t('card.note')}
              rows="2"
              value={note.text}
              use:autosize={note.text}
              onchange={(e) => changeNote(note.id, e.currentTarget.value)}
            ></textarea>
          </li>
        {/each}
      </ul>
    {/if}

    <RelationChips {repo} entryId={entry.id} {kind} universeId={entry.universeId} {works} scope={nameScope} />

    {#if shows('status') || shows('gender') || shows('race') || shows('age')}
      <div class="grid">
        {#if shows('status')}
          <label>
            <span class="small-caps">{$t('field.status')}</span>
            <select bind:value={status} onchange={changed}>
              <option value="unknown">{$t('lifeStatus.unknown')}</option>
              <option value="alive">{$t('lifeStatus.alive')}</option>
              <option value="dead">{$t('lifeStatus.dead')}</option>
            </select>
          </label>
        {/if}
        {#if shows('gender')}
          <label>
            <span class="small-caps">{$t('field.gender')}</span>
            <select bind:value={gender} onchange={changed}>
              <option value="unknown">{$t('gender.unknown')}</option>
              <option value="female">{$t('gender.female')}</option>
              <option value="male">{$t('gender.male')}</option>
            </select>
          </label>
        {/if}
        {#if shows('race')}
          <label>
            <span class="small-caps">{$t('field.race')}</span>
            <input bind:value={race} oninput={changed} list="race-options" placeholder={$t('card.raceHint')} />
          </label>
        {/if}
        {#if shows('age')}
          <label>
            <span class="small-caps">{$t('field.age')}</span>
            <input bind:value={age} oninput={changed} placeholder={$t('card.ageHint')} />
          </label>
        {/if}
      </div>
    {/if}
    <datalist id="race-options">
      {#each raceOptions as option (option)}<option value={option}></option>{/each}
    </datalist>

    {#if shows('occupation')}
      <label>
        <span class="small-caps">{$t('field.occupation')}</span>
        <input bind:value={occupation} oninput={changed} placeholder={$t('card.occupationHint')} />
      </label>
    {/if}

    {#if shows('location')}
      <label>
        <span class="small-caps">{$t('field.location')}</span>
        <input bind:value={whereabouts} oninput={changed} placeholder={$t('card.locationHint')} />
      </label>
    {/if}

    {#if shows('tags')}
      <div class="field">
        <label for="tag-input" class="small-caps">{$t('field.tags')}</label>
        {#if tags.length}
          <ul class="tags">
            {#each tags as tag (tag)}
              <li>
                {tag}<button type="button" aria-label={$t('card.removeTag', { tag })} onclick={() => dropTag(tag)}>×</button>
              </li>
            {/each}
          </ul>
        {/if}
        <input
          id="tag-input"
          bind:value={tagInput}
          onkeydown={tagKey}
          onblur={() => tagInput.trim() && commitTag()}
          list="tag-options"
          enterkeyhint="done"
          placeholder={$t('card.tagHint')}
        />
        <datalist id="tag-options">
          {#each tagOptions.filter((o) => !tags.includes(o)) as option (option)}<option value={option}></option>{/each}
        </datalist>
      </div>
    {/if}

    {#if shows('firstSeen')}
      <div class="field">
        <span class="small-caps caption">{$t('field.firstSeen')}</span>
        <div class="quick-row">
          {#if isSeries}
            <select bind:value={firstSeenWorkId} onchange={changed} aria-label={$t('card.firstSeenIn')}>
              <option value="">—</option>
              {#each works as work (work.id)}<option value={work.id}>{work.title}</option>{/each}
            </select>
          {/if}
          <input bind:value={firstSeenPlace} oninput={firstSeenPlaceInput} aria-label={$t('card.firstSeenAt')} placeholder={$t('card.firstSeenHint')} />
        </div>
      </div>
    {/if}

    {#if shows('appearance')}
      <label>
        <span class="small-caps">{$t('field.appearance')}</span>
        <textarea bind:value={appearance} oninput={changed} placeholder={$t('card.appearanceHint')}></textarea>
      </label>
    {/if}

    <label>
      <span class="small-caps">{$t('card.notes')}</span>
      <textarea bind:value={notes} oninput={changed} rows="6" placeholder={$t('card.notesHint')}></textarea>
    </label>

    <!-- One book: no list and no notes per book; notes made before stay hidden. ADR 021. -->
    {#if isSeries}
      <fieldset class="appears">
        <legend class="small-caps">{$t('card.appearsIn')}</legend>
        {#each works as work (work.id)}
          <label class="check">
            <input type="checkbox" checked={workIds.includes(work.id)} onchange={(e) => toggleWork(work.id, e.currentTarget.checked)} />
            <span>{work.title}{#if work.id === readingWork?.id}{' '}<span class="now">· {$t('library.readingNow')}</span>{/if}</span>
          </label>
          {#if workIds.includes(work.id)}
            <textarea
              class="work-note"
              rows="1"
              bind:value={workNotes[work.id]}
              use:autosize={workNotes[work.id]}
              oninput={changed}
              aria-label={$t('card.workNote', { title: work.title })}
              placeholder={$t('card.workNoteHint')}
            ></textarea>
          {/if}
        {/each}
      </fieldset>
    {/if}

    {#if settingsWork}
      <a class="more" href={workHref(settingsWork.id)}>{$t('card.moreFields')}</a>
    {/if}

    <div class="ornament">❦</div>

    <a class="button merge" href={mergeHref(entry.id)}>{$t('card.mergeInto')}</a>
    <button class="delete" onclick={remove}>{$t(`card.delete.${kind}`)}</button>
  </article>

  <BottomBar>
    {#if composing}
      <form class="quick" onsubmit={addQuickNote}>
        <textarea bind:this={noteBox} bind:value={noteText} rows="2" aria-label={$t('card.quickNote')} placeholder={$t('card.quickNoteHint')}></textarea>
        <div class="quick-row">
          <input bind:value={notePlace} aria-label={$t('card.pageOrChapter')} placeholder={$t('card.pageHint')} />
          <button type="button" aria-label={$t('common.close')} onclick={() => (composing = false)}>×</button>
          <button class="primary" type="submit" disabled={!noteText.trim()}>{$t('card.saveNote')}</button>
        </div>
      </form>
    {:else}
      <div class="actions">
        <a class="button" href={relateHref(entry.id)}>{$t('card.relate')}</a>
        <button class="primary" onclick={openComposer}>{$t('card.addNote')}</button>
      </div>
    {/if}
  </BottomBar>
{/if}

<style>
  nav { padding: 0.75rem 0; }
  .back { text-decoration: none; color: var(--accent); display: inline-block; min-height: var(--tap); line-height: var(--tap); }
  .missing { color: var(--ink-faded); font-style: italic; }
  .title-row { display: flex; align-items: flex-end; gap: 0.25rem; border-bottom: 2px solid var(--gilt); }
  .title-row .title { flex: 1; min-width: 0; border-bottom: none; }
  .kind {
    flex: none; min-height: var(--tap); padding: 0 0.25rem 0 0.5rem; border: none; background: transparent;
    color: var(--ink-faded); font-size: 0.85rem;
  }
  .kinds { display: flex; flex-wrap: wrap; gap: 0.4rem; margin-top: 0.6rem; }
  .kinds button { border-radius: 999px; padding: 0.2rem 0.9rem; min-height: 2.5rem; font-variant: small-caps; }
  .kinds button.on { border-color: var(--gilt); color: var(--ink); font-weight: 600; }
  .title { font-size: 1.6rem; font-weight: 600; border: none; border-bottom: 2px solid var(--gilt); border-radius: 0; padding-left: 0; background: transparent; }
  label { display: block; margin-top: 1.1rem; }
  label span, .caption, .field > label { display: block; color: var(--ink-faded); margin-bottom: 0.25rem; }
  .field { margin-top: 1.1rem; }
  .field > label { margin-top: 0; }
  .quick-row { display: flex; gap: 0.5rem; margin-top: 0.5rem; }
  .quick-row input { flex: 1; min-width: 0; }
  .quick-row select { flex: 1; min-width: 0; }
  .quick-row button { flex: none; }
  .quick textarea { min-height: 3rem; }
  .actions { display: grid; grid-template-columns: 1fr 2fr; gap: 0.5rem; }
  .button {
    display: grid; place-items: center; min-height: var(--tap); text-decoration: none;
    border: 1px solid var(--rule); border-radius: var(--radius); background: var(--paper-deep);
  }
  .log { list-style: none; margin: 1.1rem 0 0; padding: 0; border-left: 2px solid var(--gilt); }
  .log li { padding: 0 0 0.5rem 0.75rem; }
  .where { display: block; color: var(--ink-faded); font-size: 0.85rem; }
  .note { border: none; padding: 0; min-height: 0; background: transparent; resize: none; field-sizing: content; }
  .grid { display: grid; grid-template-columns: 1fr 1fr; column-gap: 0.75rem; }
  .tags { list-style: none; margin: 0 0 0.5rem; padding: 0; display: flex; flex-wrap: wrap; gap: 0.4rem; }
  .tags li { display: flex; align-items: center; gap: 0.1rem; padding-left: 0.6rem; border: 1px solid var(--rule); border-radius: 999px; background: var(--paper-deep); }
  .tags button { min-height: 2.5rem; min-width: 2.5rem; padding: 0 0.6rem; border: none; background: transparent; color: var(--ink-faded); }
  fieldset { border: none; padding: 0; margin: 1.1rem 0 0; }
  legend { color: var(--ink-faded); padding: 0; margin-bottom: 0.25rem; }
  .check { display: flex; align-items: center; gap: 0.5rem; margin: 0; min-height: var(--tap); }
  .check input { width: 1.2rem; min-height: 1.2rem; height: 1.2rem; flex: none; }
  /* Not the faded block caption of `label span`. */
  .check span { display: inline; color: inherit; margin: 0; }
  .check .now { color: var(--ink-faded); font-size: 0.85rem; }
  .work-note {
    display: block; width: calc(100% - 1.7rem); margin: -0.25rem 0 0.4rem 1.7rem; min-height: 2.5rem;
    padding: 0.35rem 0.5rem; font-size: 0.95rem; resize: none; field-sizing: content;
  }
  .more { display: inline-block; margin-top: 1.1rem; min-height: var(--tap); line-height: var(--tap); color: var(--accent); }
  .merge { margin-bottom: 0.5rem; background: transparent; }
  .delete { width: 100%; color: var(--danger); background: transparent; }
</style>
