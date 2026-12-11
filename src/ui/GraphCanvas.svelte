<script lang="ts" module>
  /** A picked node: it and its neighbours stay bright; its own lines get words, by line id. */
  export interface Highlight {
    id: string
    near: Set<string>
    words: Map<string, string>
  }
</script>

<script lang="ts">
  // A Cytoscape canvas. Cytoscape is loaded on first use, in its own chunk. ADR 017, 018.
  import type { Core, ElementDefinition, LayoutOptions } from 'cytoscape'
  import { onDestroy } from 'svelte'
  import { t } from '../i18n'
  import { graphStyle } from './graphStyle'

  let {
    elements,
    layout,
    label,
    height,
    readableZoom = 0,
    highlight = null,
    onTap,
    onTapEmpty,
  }: {
    elements: ElementDefinition[]
    layout: LayoutOptions
    label: string
    /** CSS height of the canvas. */
    height: string
    /** Below this zoom names get too small on a phone: zoom in on the centre and let the reader pan. 0: never. */
    readableZoom?: number
    highlight?: Highlight | null
    onTap: (id: string) => void
    /** A tap on empty paper. */
    onTapEmpty?: () => void
  } = $props()

  let box = $state<HTMLDivElement>()
  let failed = $state(false)
  /** Bumped when a new Cytoscape instance is ready, so the highlight is applied to it. */
  let drawn = $state(0)
  let cy: Core | undefined

  $effect(() => {
    const target = box
    const els = elements
    const options = layout
    if (!target) return
    let stale = false
    import('cytoscape')
      .then(({ default: cytoscape }) => {
        if (stale) return
        cy?.destroy()
        cy = cytoscape({
          container: target,
          elements: els,
          style: graphStyle(),
          // Keep the given positions; the default grid would overwrite them.
          layout: { name: 'preset' },
          // A whole series is wide: it may zoom out further.
          minZoom: readableZoom ? 0.3 : 0.1,
          maxZoom: 3,
          boxSelectionEnabled: false,
          autoungrabify: true,
          autounselectify: true,
        })
        cy.layout(options).run()
        cy.fit(undefined, 30)
        if (readableZoom && cy.zoom() < readableZoom) {
          cy.zoom(readableZoom)
          cy.center(cy.$('node.centre'))
          // No empty margin on one side while the drawing is cut on the other.
          const box = cy.elements().renderedBoundingBox()
          const room = cy.width() - 30
          if (box.x2 < room) cy.panBy({ x: room - box.x2, y: 0 })
          else if (box.x1 > 30) cy.panBy({ x: 30 - box.x1, y: 0 })
        }
        cy.on('tap', 'node', (event) => onTap(event.target.id()))
        cy.on('tap', (event) => {
          if (event.target === cy) onTapEmpty?.()
        })
        drawn++
      })
      .catch(() => (failed = true))
    return () => {
      stale = true
    }
  })

  $effect(() => {
    const pick = highlight
    if (!drawn || !cy) return
    const c = cy
    c.batch(() => {
      c.elements().removeClass('faded picked near')
      // Only lines that take part in picking lose their word; the local graph keeps its words.
      c.edges('[?pickable]').data('label', '')
      if (!pick) return
      c.nodes().forEach((n) => {
        if (n.id() === pick.id) n.addClass('picked')
        else n.addClass(pick.near.has(n.id()) ? 'near' : 'faded')
      })
      c.edges().forEach((e) => {
        const word = pick.words.get(e.id())
        if (word === undefined) e.addClass('faded')
        else e.data('label', word)
      })
    })
  })

  /** Shows the whole drawing, after the canvas changed size. */
  export function fit(): void {
    cy?.resize()
    cy?.fit(undefined, 30)
  }

  // The theme can change while the graph is open: restyle from the new palette.
  const watcher = new MutationObserver(() => cy?.style(graphStyle()))
  watcher.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })

  // A new canvas size (rotation, full screen) needs a new hit map; the view stays where it was.
  const resized = new ResizeObserver(() => cy?.resize())
  $effect(() => {
    if (!box) return
    resized.observe(box)
    return () => resized.disconnect()
  })

  onDestroy(() => {
    watcher.disconnect()
    resized.disconnect()
    cy?.destroy()
  })
</script>

{#if failed}
  <p class="failed">{$t('graph.failed')}</p>
{:else}
  <div class="canvas" role="img" aria-label={label} style:height bind:this={box}></div>
{/if}

<style>
  .canvas { width: 100%; border: 1px solid var(--rule); border-radius: var(--radius); background: var(--paper); }
  .failed { color: var(--ink-faded); font-style: italic; }
</style>
