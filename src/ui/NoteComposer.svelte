<script lang="ts">
  // The "Add note" button and the quick-note box it opens; lives in a bottom bar.
  // Shared by the character card and the Notes tab on Home (ADR 024).
  import { flushSync, type Snippet } from 'svelte'
  import { t } from '../i18n'

  let {
    place = $bindable(''),
    onsave,
    before,
  }: {
    /** Page or chapter; the parent fills in the last one typed in this work. */
    place?: string
    onsave: (text: string, place: string) => unknown
    /** Buttons left of "Add note", e.g. Relate on the card. */
    before?: Snippet
  } = $props()

  let open = $state(false)
  let text = $state('')
  let box = $state<HTMLTextAreaElement>()

  function start() {
    open = true
    // Render and focus in the same tap, or iOS does not show the keyboard.
    flushSync()
    box?.focus()
  }

  async function submit(event: SubmitEvent) {
    event.preventDefault()
    if (!text.trim()) return
    const typed = text
    text = ''
    open = false
    await onsave(typed, place)
  }
</script>

{#if open}
  <form class="quick" onsubmit={submit}>
    <textarea bind:this={box} bind:value={text} rows="2" aria-label={$t('card.quickNote')} placeholder={$t('card.quickNoteHint')}></textarea>
    <div class="quick-row">
      <input bind:value={place} aria-label={$t('card.pageOrChapter')} placeholder={$t('card.pageHint')} />
      <button type="button" aria-label={$t('common.close')} onclick={() => (open = false)}>×</button>
      <button class="primary" type="submit" disabled={!text.trim()}>{$t('card.saveNote')}</button>
    </div>
  </form>
{:else}
  <div class="actions" class:pair={before}>
    {@render before?.()}
    <button class="primary" onclick={start}>{$t('card.addNote')}</button>
  </div>
{/if}

<style>
  .quick-row { display: flex; gap: 0.5rem; margin-top: 0.5rem; }
  .quick-row input { flex: 1; min-width: 0; }
  .quick-row button { flex: none; }
  .quick textarea { min-height: 3rem; }
  .actions { display: grid; gap: 0.5rem; }
  .actions.pair { grid-template-columns: 1fr 2fr; }
</style>
