<script module lang="ts">
  // Heights of the bars on screen; the tallest is exposed as --bar-height so
  // the page and the toast leave room for it. A map, not one value, because
  // the next screen's bar may mount before the old one is gone.
  const heights = new Map<symbol, number>()

  function apply() {
    const max = Math.max(0, ...heights.values())
    document.documentElement.style.setProperty('--bar-height', `${max}px`)
  }
</script>

<script lang="ts">
  import type { Snippet } from 'svelte'

  let { children }: { children: Snippet } = $props()

  const key = Symbol('bar')
  let height = $state(0)

  $effect(() => {
    heights.set(key, height)
    apply()
    return () => {
      heights.delete(key)
      apply()
    }
  })
</script>

<div class="bar" bind:offsetHeight={height}>
  <div class="inner">{@render children()}</div>
</div>

<style>
  /* Fixed to the bottom, above the on-screen keyboard (see keyboard.ts). */
  .bar {
    position: fixed;
    left: 0;
    right: 0;
    bottom: var(--keyboard, 0px);
    z-index: 5;
    background: var(--paper);
    border-top: 1px solid var(--rule);
    padding: 0.5rem calc(1rem + env(safe-area-inset-right)) calc(0.5rem + env(safe-area-inset-bottom))
      calc(1rem + env(safe-area-inset-left));
  }
  /* The keyboard covers the home indicator; no safe-area gap above it. */
  :global(html[data-keyboard]) .bar { padding-bottom: 0.5rem; }
  .inner { max-width: 38rem; margin: 0 auto; }
</style>
