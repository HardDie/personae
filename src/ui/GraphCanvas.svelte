<script lang="ts">
  // A Cytoscape canvas. Cytoscape is loaded on first use, in its own chunk. ADR 017.
  import type { Core, ElementDefinition, LayoutOptions } from 'cytoscape'
  import { onDestroy } from 'svelte'
  import { t } from '../i18n'
  import { graphStyle } from './graphStyle'

  let {
    elements,
    layout,
    label,
    height,
    readableZoom,
    onTap,
  }: {
    elements: ElementDefinition[]
    layout: LayoutOptions
    label: string
    /** CSS height of the canvas. */
    height: string
    /** Below this zoom names get too small on a phone: zoom in on the centre and let the reader pan. */
    readableZoom: number
    onTap: (id: string) => void
  } = $props()

  let box = $state<HTMLDivElement>()
  let failed = $state(false)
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
          minZoom: 0.3,
          maxZoom: 3,
          boxSelectionEnabled: false,
          autoungrabify: true,
          autounselectify: true,
        })
        cy.layout(options).run()
        cy.fit(undefined, 30)
        if (cy.zoom() < readableZoom) {
          cy.zoom(readableZoom)
          cy.center(cy.$('node.centre'))
          // No empty margin on one side while the drawing is cut on the other.
          const box = cy.elements().renderedBoundingBox()
          const room = cy.width() - 30
          if (box.x2 < room) cy.panBy({ x: room - box.x2, y: 0 })
          else if (box.x1 > 30) cy.panBy({ x: 30 - box.x1, y: 0 })
        }
        cy.on('tap', 'node', (event) => onTap(event.target.id()))
      })
      .catch(() => (failed = true))
    return () => {
      stale = true
    }
  })

  // The theme can change while the graph is open: restyle from the new palette.
  const watcher = new MutationObserver(() => cy?.style(graphStyle()))
  watcher.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })

  onDestroy(() => {
    watcher.disconnect()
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
