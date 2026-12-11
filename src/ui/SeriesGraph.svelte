<script lang="ts">
  // The graph of a whole series, or of the book read now in it. ADR 018.
  import type { ElementDefinition, LayoutOptions } from 'cytoscape'
  import { onMount, tick } from 'svelte'
  import { hasNeighbours, localGraph } from '../domain/graph'
  import { KINDS } from '../domain/kinds'
  import { displayName, type NameScope } from '../domain/names'
  import { GROUP_ORDER } from '../domain/relationTypes'
  import type { Entry, Id, Relation, Universe, Work } from '../domain/types'
  import { kindsIn, linesOf, neighbourhood, toggled, universeGraph } from '../domain/universeGraph'
  import { groupsIn } from '../domain/graph'
  import { activeEdition } from '../domain/work'
  import { t } from '../i18n'
  import { entryHref, graphHref, universeGraphHref } from '../router'
  import type { Repo } from '../storage/repo'
  import GraphCanvas, { type Highlight } from './GraphCanvas.svelte'
  import { LINE_STYLE } from './graphStyle'
  import { graphView } from './graphView'

  let { repo, id, full }: { repo: Repo; id: Id; full: boolean } = $props()

  let universe = $state.raw<Universe | null>(null)
  let missing = $state(false)
  /** The book read now, when it belongs to this series. */
  let reading = $state.raw<Work | null>(null)
  let workCount = $state(0)
  let entries = $state.raw<Entry[]>([])
  let relations = $state.raw<Relation[]>([])
  let scope = $state.raw<NameScope>({})
  let picked = $state<Id | null>(null)
  let filterOpen = $state(false)
  let canvas = $state<ReturnType<typeof GraphCanvas>>()

  const nameOf = (e: Entry) => displayName(e, scope)

  onMount(async () => {
    const u = (await repo.listUniverses()).find((x) => x.id === id && !x.deletedAt)
    if (!u) {
      missing = true
      return
    }
    const context = await repo.readingContext()
    if (context?.universe.id === id) {
      reading = context.work
      workCount = context.universeWorks.length
      scope = { workId: context.work.id, editionId: activeEdition(context.work)?.id }
    } else {
      workCount = (await repo.listWorks()).filter((w) => w.universeId === id && !w.deletedAt).length
    }
    entries = await repo.listEntries(id)
    relations = await repo.listRelations(id)
    universe = u
  })

  /** The switch shows only when there is a book read now and another book besides it. */
  let canPickWork = $derived(!!reading && workCount > 1)
  let workId = $derived(canPickWork && $graphView.scope === 'work' ? reading!.id : undefined)
  let hidden = $derived($graphView.hiddenKinds.length + $graphView.hiddenGroups.length)

  // Chips list what the scope has, whatever is hidden now.
  let inScope = $derived(universeGraph(entries, relations, nameOf, { workId }))
  let kindChips = $derived(kindsIn(inScope.nodes.map((n) => n.entry), KINDS))
  let groupChips = $derived(groupsIn(inScope.edges, GROUP_ORDER))
  let graph = $derived(
    universeGraph(entries, relations, nameOf, { workId, hiddenKinds: $graphView.hiddenKinds, hiddenGroups: $graphView.hiddenGroups }),
  )
  let legend = $derived(groupsIn(graph.edges, GROUP_ORDER))
  let byId = $derived(new Map(entries.map((e) => [e.id, e])))
  let showsDead = $derived(universe?.cardFields.includes('status') ?? false)

  function nodeLabel(e: Entry): string {
    return showsDead && e.kind === 'character' && e.status === 'dead' ? `${nameOf(e)} †` : nameOf(e)
  }

  let elements = $derived.by<ElementDefinition[]>(() => [
    ...graph.nodes.map((n, i) => {
      const weight = Math.min(n.degree, 6)
      // A sunflower spiral by name: the same start, so the same picture, every time.
      const r = 40 * Math.sqrt(i + 0.5)
      return {
        data: { id: n.entry.id, label: nodeLabel(n.entry), kind: n.entry.kind, size: 16 + 4 * weight, font: 12 + 1.5 * weight },
        position: { x: r * Math.cos(i * 2.39996), y: r * Math.sin(i * 2.39996) },
        classes: 'u',
      }
    }),
    ...graph.edges.map((e) => ({
      data: { id: e.relation.id, source: e.relation.fromId, target: e.relation.toId, group: e.group, label: '', pickable: true },
      classes: 'u',
    })),
  ])

  const layout: LayoutOptions = {
    name: 'cose',
    animate: false,
    fit: false,
    randomize: false,
    nodeDimensionsIncludeLabels: true,
    idealEdgeLength: () => 70,
    nodeRepulsion: () => 12000,
    componentSpacing: 50,
    gravity: 1.5,
    // Cools twice as fast as the default 0.99: half the time at 200 entries, the same look.
    coolingFactor: 0.95,
  }

  let highlight = $derived.by<Highlight | null>(() => {
    if (!picked || !graph.nodes.some((n) => n.entry.id === picked)) return null
    const words = new Map(linesOf(graph, picked).map((l) => [l.relation.id, $t.role(l.role, byId.get(l.farId)!)]))
    return { id: picked, near: neighbourhood(graph, picked), words }
  })
  let pickedEntry = $derived(highlight ? byId.get(highlight.id) : undefined)
  // The local graph needs a relation, whatever the filter hides here.
  let hasOwnGraph = $derived(pickedEntry ? hasNeighbours(localGraph(pickedEntry.id, relations, entries, nameOf)) : false)

  /** Entering full screen pushes a history step, so Back leaves it. */
  let entered = false

  function enterFull() {
    entered = true
    location.hash = universeGraphHref(id, true)
  }

  function exitFull() {
    if (entered) history.back()
    else location.replace(universeGraphHref(id))
  }

  $effect(() => {
    const on = full
    if (!on) entered = false
    document.documentElement.classList.toggle('graph-full', on)
    // The canvas changed size: show the whole drawing again once the page has settled.
    void tick().then(() => requestAnimationFrame(() => canvas?.fit()))
    return () => document.documentElement.classList.remove('graph-full')
  })

  function onKey(event: KeyboardEvent) {
    if (full && event.key === 'Escape') exitFull()
  }

  function back() {
    if (history.length > 1) history.back()
    else location.replace('#/')
  }

  function setScope(value: 'work' | 'series') {
    graphView.update((v) => ({ ...v, scope: value }))
  }
</script>

<svelte:window onkeydown={onKey} />

{#if !full}
  <nav><a href="#/" class="back" onclick={(e) => { e.preventDefault(); back() }}>‹ {$t('library.back')}</a></nav>
{/if}

{#if missing}
  <p class="missing">{$t('series.graph.missing')}</p>
{:else if universe}
  {#if !full}
    <h1 class="small-caps">{$t('series.graph.title', { name: universe.name })}</h1>

    <div class="toolbar">
      {#if canPickWork && reading}
        <div class="switch" role="group" aria-label={$t('series.graph.show')}>
          <button type="button" aria-pressed={$graphView.scope === 'work'} onclick={() => setScope('work')}>
            {$t(`series.graph.scope.work.${reading.type}`)}
          </button>
          <button type="button" aria-pressed={$graphView.scope === 'series'} onclick={() => setScope('series')}>
            {$t('series.graph.scope.series')}
          </button>
        </div>
      {/if}
      <button type="button" class="filter" class:on={hidden > 0} aria-expanded={filterOpen} onclick={() => (filterOpen = !filterOpen)}>
        {$t('home.filter')}{hidden ? ` · ${$t.number(hidden)}` : ''}
      </button>
    </div>

    {#if filterOpen}
      <div class="filters">
        {#if groupChips.length}
          <div class="chips" role="group" aria-label={$t('graph.legend')}>
            {#each groupChips as group (group)}
              <button
                type="button"
                aria-pressed={!$graphView.hiddenGroups.includes(group)}
                onclick={() => graphView.update((v) => ({ ...v, hiddenGroups: toggled(v.hiddenGroups, group) }))}
              >
                <span class="line" style:border-top-color="var(--rel-{group})" style:border-top-style={LINE_STYLE[group]}></span>{$t(`relationGroup.${group}`)}
              </button>
            {/each}
          </div>
        {/if}
        {#if kindChips.length > 1 || $graphView.hiddenKinds.length}
          <div class="chips" role="group" aria-label={$t('series.graph.kinds')}>
            {#each kindChips as kind (kind)}
              <button
                type="button"
                aria-pressed={!$graphView.hiddenKinds.includes(kind)}
                onclick={() => graphView.update((v) => ({ ...v, hiddenKinds: toggled(v.hiddenKinds, kind) }))}
              >
                {$t(`kind.tab.${kind}`)}
              </button>
            {/each}
          </div>
        {/if}
        {#if hidden}
          <button type="button" class="clear" onclick={() => graphView.update((v) => ({ ...v, hiddenKinds: [], hiddenGroups: [] }))}>
            {$t('filter.clear')}
          </button>
        {/if}
      </div>
    {/if}
  {/if}

  {#if inScope.nodes.length === 0}
    <p class="missing">{$t('series.graph.empty')}</p>
  {:else if graph.nodes.length === 0}
    <p class="missing">{$t('series.graph.noMatch')}</p>
  {:else}
    <div class="stage" class:full>
      <GraphCanvas
        bind:this={canvas}
        {elements}
        {layout}
        {highlight}
        height={full ? '100dvh' : 'max(18rem, calc(100dvh - 15rem))'}
        label={$t('series.graph.label', { name: universe.name })}
        onTap={(nodeId) => (picked = nodeId)}
        onTapEmpty={() => (picked = null)}
      />
      <div class="tools">
        <button type="button" aria-label={$t('series.graph.fitLabel')} title={$t('series.graph.fitLabel')} onclick={() => canvas?.fit()}>
          {$t('series.graph.fit')}
        </button>
        {#if full}
          <button type="button" class="icon" aria-label={$t('series.graph.exitFull')} title={$t('series.graph.exitFull')} onclick={exitFull}>
            <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
          </button>
        {:else}
          <button type="button" class="icon" aria-label={$t('series.graph.full')} title={$t('series.graph.full')} onclick={enterFull}>
            <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" /></svg>
          </button>
        {/if}
      </div>
      {#if pickedEntry}
        <div class="picked">
          <strong class="small-caps">{nodeLabel(pickedEntry)}</strong>
          <span class="links">
            <a href={entryHref(pickedEntry.id)}>{$t('series.graph.openCard')}</a>
            {#if hasOwnGraph}<a href={graphHref(pickedEntry.id)}>{$t('series.graph.openGraph')}</a>{/if}
          </span>
        </div>
      {/if}
    </div>

    {#if !full}
      <p class="hint">{$t('series.graph.hint')}</p>
      {#if legend.length}
        <ul class="legend" aria-label={$t('graph.legend')}>
          {#each legend as group (group)}
            <li><span class="line" style:border-top-color="var(--rel-{group})" style:border-top-style={LINE_STYLE[group]}></span>{$t(`relationGroup.${group}`)}</li>
          {/each}
        </ul>
      {/if}
    {/if}
  {/if}
{/if}

<style>
  nav { padding: 0.75rem 0; }
  .back { text-decoration: none; color: var(--accent); display: inline-block; min-height: var(--tap); line-height: var(--tap); }
  .missing { color: var(--ink-faded); font-style: italic; }
  h1 { font-size: 1.3rem; margin: 0.25rem 0 0.75rem; overflow-wrap: anywhere; }
  .toolbar { display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.5rem; }
  .switch { flex: 1; min-width: 0; display: flex; }
  .switch button { flex: 1; min-width: 0; padding: 0 0.5rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .switch button:first-child { border-top-right-radius: 0; border-bottom-right-radius: 0; }
  .switch button:last-child { border-top-left-radius: 0; border-bottom-left-radius: 0; border-left-width: 0; }
  .switch button, .chips button { background: transparent; color: var(--ink-faded); }
  .switch button[aria-pressed='true'], .chips button[aria-pressed='true'] { background: var(--paper-deep); border-color: var(--gilt); color: var(--ink); box-shadow: inset 0 -3px 0 var(--gilt); }
  .filter { flex: none; margin-left: auto; }
  .filter.on { border-color: var(--accent); color: var(--accent); }
  .filters { display: grid; gap: 0.5rem; margin-bottom: 0.75rem; }
  .chips { display: flex; flex-wrap: wrap; gap: 0.4rem; }
  .chips button { display: inline-flex; align-items: center; gap: 0.4rem; padding: 0 0.75rem; border-radius: 999px; color: var(--ink-faded); }
  .chips button[aria-pressed='false'] { text-decoration: line-through; }
  .clear { justify-self: start; color: var(--accent); background: transparent; }
  .stage { position: relative; }
  .stage.full { position: fixed; inset: 0; z-index: 10; background: var(--paper); }
  .stage.full :global(.canvas) { border: none; border-radius: 0; }
  .tools { position: absolute; top: 0.5rem; right: 0.5rem; display: flex; gap: 0.4rem; }
  .full .tools { top: calc(0.5rem + env(safe-area-inset-top)); right: calc(0.5rem + env(safe-area-inset-right)); }
  .tools button { background: var(--paper); padding: 0 0.75rem; }
  .tools .icon { width: var(--tap); padding: 0; display: grid; place-items: center; }
  .tools svg { fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
  .picked {
    position: absolute; left: 0.5rem; right: 0.5rem; bottom: 0.5rem;
    display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0 0.75rem;
    padding: 0.25rem 0.75rem; border: 1px solid var(--rule); border-radius: var(--radius); background: var(--paper-deep);
  }
  .full .picked { bottom: calc(0.5rem + env(safe-area-inset-bottom)); }
  .picked strong { overflow-wrap: anywhere; }
  .picked .links { display: flex; gap: 1rem; }
  .picked a { color: var(--accent); text-decoration: none; min-height: var(--tap); line-height: var(--tap); white-space: nowrap; }
  .hint { color: var(--ink-faded); font-size: 0.9rem; margin: 0.5rem 0 0; }
  .legend { list-style: none; margin: 0.5rem 0 0; padding: 0; display: flex; flex-wrap: wrap; gap: 0.3rem 1rem; color: var(--ink-faded); font-size: 0.9rem; }
  .legend li { display: flex; align-items: center; gap: 0.4rem; }
  .line { display: inline-block; width: 1.6rem; border-top-width: 3px; border-top-style: solid; }
  :global(html.graph-full) { overflow: hidden; }
</style>
