<script lang="ts">
  import { onDestroy, onMount } from 'svelte'
  import { aliases, mainName, parseAliases, withNames } from '../domain/entry'
  import { scopedName, setScopedName } from '../domain/names'
  import type { Entry, Id, Work } from '../domain/types'
  import { entryHref } from '../router'
  import type { Repo } from '../storage/repo'
  import { showToast } from './toast'

  let { repo, id }: { repo: Repo; id: Id } = $props()

  let entry = $state<Entry | null>(null)
  let missing = $state(false)
  let name = $state('')
  let aliasText = $state('')
  let summary = $state('')
  let appearance = $state('')
  let notes = $state('')
  /** Works of the character's series, oldest first. */
  let works = $state.raw<Work[]>([])
  let workIds = $state<Id[]>([])
  /** Names per edition, keyed "workId/editionId". */
  let editionNames = $state<Record<string, string>>({})

  const key = (workId: Id, editionId: Id) => `${workId}/${editionId}`
  // Editions of the works the character appears in.
  let editionSlots = $derived(
    works
      .filter((w) => workIds.includes(w.id))
      .flatMap((w) => w.editions.map((e) => ({ work: w, edition: e, key: key(w.id, e.id) }))),
  )

  onMount(async () => {
    const e = await repo.getEntry(id)
    if (!e || e.deletedAt) {
      missing = true
      return
    }
    entry = e
    name = mainName(e)
    aliasText = aliases(e).join(', ')
    summary = e.summary
    appearance = e.appearance
    notes = e.notes
    workIds = [...e.workIds]
    works = (await repo.listWorks()).filter((w) => w.universeId === e.universeId)
    for (const w of works) {
      for (const ed of w.editions) editionNames[key(w.id, ed.id)] = scopedName(e, w.id, ed.id) ?? ''
    }
  })

  function toggleWork(workId: Id, on: boolean) {
    workIds = on ? [...workIds, workId] : workIds.filter((x) => x !== workId)
    changed()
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
    entry = await repo.saveEntry({
      ...$state.snapshot(entry),
      names,
      workIds: $state.snapshot(workIds),
      summary: summary.trim(),
      appearance,
      notes,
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
      message: `“${removedName}” deleted`,
      actionLabel: 'Undo',
      action: async () => {
        await repo.restoreEntry(removedId)
        location.hash = entryHref(removedId)
      },
    })
  }
</script>

<nav><a href="#/" class="back">‹ All characters</a></nav>

{#if missing}
  <p class="missing">This character does not exist.</p>
{:else if entry}
  <article>
    <input class="title small-caps" bind:value={name} oninput={changed} aria-label="Name" />

    <label>
      <span class="small-caps">Also known as</span>
      <input bind:value={aliasText} oninput={changed} placeholder="Nicknames, titles — comma separated" />
    </label>

    {#each editionSlots as slot (slot.key)}
      <label>
        <span class="small-caps">Name in {slot.work.title} · {slot.edition.label}</span>
        <input bind:value={editionNames[slot.key]} oninput={changed} placeholder={name} />
      </label>
    {/each}

    <label>
      <span class="small-caps">Who is it</span>
      <input bind:value={summary} oninput={changed} placeholder="One line: e.g. the innkeeper's daughter" />
    </label>

    <label>
      <span class="small-caps">Appearance</span>
      <textarea bind:value={appearance} oninput={changed} placeholder="Tall, red hair, scar over the left eye…"></textarea>
    </label>

    <label>
      <span class="small-caps">Notes</span>
      <textarea bind:value={notes} oninput={changed} rows="6" placeholder="What you learned, with page numbers if you like"></textarea>
    </label>

    {#if works.length > 1}
      <fieldset>
        <legend class="small-caps">Appears in</legend>
        {#each works as work (work.id)}
          <label class="check">
            <input type="checkbox" checked={workIds.includes(work.id)} onchange={(e) => toggleWork(work.id, e.currentTarget.checked)} />
            {work.title}
          </label>
        {/each}
      </fieldset>
    {/if}

    <div class="ornament">❦</div>

    <button class="delete" onclick={remove}>Delete character</button>
  </article>
{/if}

<style>
  nav { padding: 0.75rem 0; }
  .back { text-decoration: none; color: var(--accent); display: inline-block; min-height: var(--tap); line-height: var(--tap); }
  .missing { color: var(--ink-faded); font-style: italic; }
  .title { font-size: 1.6rem; font-weight: 600; border: none; border-bottom: 2px solid var(--gilt); border-radius: 0; padding-left: 0; background: transparent; }
  label { display: block; margin-top: 1.1rem; }
  label span { display: block; color: var(--ink-faded); margin-bottom: 0.25rem; }
  fieldset { border: none; padding: 0; margin: 1.1rem 0 0; }
  legend { color: var(--ink-faded); padding: 0; margin-bottom: 0.25rem; }
  .check { display: flex; align-items: center; gap: 0.5rem; margin: 0; min-height: var(--tap); }
  .check input { width: 1.2rem; min-height: 1.2rem; height: 1.2rem; flex: none; }
  .delete { width: 100%; color: var(--danger); background: transparent; }
</style>
