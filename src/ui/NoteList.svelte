<script lang="ts">
  // Quick notes, newest first; each text edits in place, cleared text removes it.
  // Shared by the character card and the Notes tab on Home (ADR 024).
  import { newestFirst } from '../domain/notes'
  import type { Id, NoteItem } from '../domain/types'
  import { t } from '../i18n'
  import { autosize } from './autosize'

  let {
    log,
    where,
    onchange,
  }: {
    log: NoteItem[]
    /** The small caption above a note, e.g. "p. 212"; empty hides it. */
    where: (note: NoteItem) => string
    onchange: (id: Id, text: string) => unknown
  } = $props()

  let shown = $derived(newestFirst(log))
</script>

{#if shown.length}
  <ul class="log">
    {#each shown as note (note.id)}
      {@const caption = where(note)}
      <li>
        {#if caption}<span class="where small-caps">{caption}</span>{/if}
        <textarea
          class="note"
          aria-label={$t('card.note')}
          rows="2"
          value={note.text}
          use:autosize={note.text}
          onchange={(e) => onchange(note.id, e.currentTarget.value)}
        ></textarea>
      </li>
    {/each}
  </ul>
{/if}

<style>
  .log { list-style: none; margin: 1.1rem 0 0; padding: 0; border-left: 2px solid var(--gilt); }
  .log li { padding: 0 0 0.5rem 0.75rem; }
  .where { display: block; color: var(--ink-faded); font-size: 0.85rem; }
  .note { border: none; padding: 0; min-height: 0; background: transparent; resize: none; field-sizing: content; }
</style>
