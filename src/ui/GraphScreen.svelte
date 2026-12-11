<script lang="ts">
  // The local graph (`mode: 'graph'`) or the family tree (`mode: 'tree'`) of one entry. ADR 017.
  import type { ElementDefinition, LayoutOptions } from 'cytoscape'
  import { onMount } from 'svelte'
  import { familyTree } from '../domain/familyTree'
  import { groupsIn, hasNeighbours, localGraph } from '../domain/graph'
  import { displayName, type NameScope } from '../domain/names'
  import { GROUP_ORDER, groupOrderFor } from '../domain/relationTypes'
  import type { Entry, Id, Relation } from '../domain/types'
  import { activeEdition } from '../domain/work'
  import { t } from '../i18n'
  import { entryHref } from '../router'
  import type { Repo } from '../storage/repo'
  import GraphCanvas from './GraphCanvas.svelte'
  import { LINE_STYLE } from './graphStyle'

  let { repo, id, mode }: { repo: Repo; id: Id; mode: 'graph' | 'tree' } = $props()

  let me = $state.raw<Entry | null>(null)
  let missing = $state(false)
  let entries = $state.raw<Entry[]>([])
  let relations = $state.raw<Relation[]>([])
  let scope = $state.raw<NameScope>({})

  const nameOf = (e: Entry) => displayName(e, scope)
  let myName = $derived(me ? nameOf(me) : '')

  onMount(async () => {
    const e = await repo.getEntry(id)
    if (!e || e.deletedAt) {
      missing = true
      return
    }
    const reading = (await repo.readingContext())?.work
    if (reading?.universeId === e.universeId) scope = { workId: reading.id, editionId: activeEdition(reading)?.id }
    entries = await repo.listEntries(e.universeId)
    relations = await repo.listRelations(e.universeId)
    me = e
  })

  /** A node's text: the name; other kinds add their kind word below, as the list marks them. */
  function nodeLabel(e: Entry): string {
    return e.kind === 'character' ? nameOf(e) : `${nameOf(e)}\n${$t(`kind.word.${e.kind}`)}`
  }

  let graph = $derived(me && mode === 'graph' ? localGraph(id, relations, entries, nameOf, groupOrderFor(me.kind)) : null)
  let tree = $derived(me && mode === 'tree' ? familyTree(id, relations, entries, nameOf) : null)
  let legend = $derived(graph ? groupsIn(graph.edges, GROUP_ORDER) : [])
  let treeLines = $derived(tree ? (['parent', 'spouse', 'sibling', 'other'] as const).filter((l) => tree!.edges.some((e) => e.line === l)) : [])
  let empty = $derived(graph ? !hasNeighbours(graph) : tree ? tree.nodes.length < 2 : false)

  let elements = $derived.by<ElementDefinition[]>(() => {
    if (graph) {
      const byId = new Map(graph.nodes.map((n) => [n.entry.id, n.entry]))
      return [
        ...graph.nodes.map((n) => ({
          data: { id: n.entry.id, label: nodeLabel(n.entry), kind: n.entry.kind },
          classes: n.centre ? 'centre' : '',
        })),
        ...graph.edges.map((e) => {
          // Lines between two neighbours stay faint and wordless: their words read from another entry.
          const aside = e.nearId !== id && e.farId !== id
          return {
            data: {
              id: e.relation.id,
              source: e.nearId,
              target: e.farId,
              group: e.group,
              // The word describes the far end, gendered by it: "mother", "home of".
              label: aside ? '' : $t.role(e.role, byId.get(e.farId)!),
            },
            classes: aside ? 'aside' : '',
          }
        }),
      ]
    }
    if (tree) {
      const gen = new Map(tree.nodes.map((n) => [n.entry.id, n.generation]))
      return [
        ...tree.nodes.map((n) => ({
          data: { id: n.entry.id, label: nameOf(n.entry), kind: 'character' },
          position: { x: n.x * 90, y: n.generation * 100 },
          classes: n.entry.id === id ? 'centre kin' : 'kin',
        })),
        ...tree.edges.map((e) => {
          // Lines run from the upper generation down, so taxi lines branch downwards.
          const down = gen.get(e.relation.fromId)! <= gen.get(e.relation.toId)!
          return {
            data: {
              id: e.relation.id,
              source: down ? e.relation.fromId : e.relation.toId,
              target: down ? e.relation.toId : e.relation.fromId,
              label: '',
            },
            classes: e.line,
          }
        }),
      ]
    }
    return []
  })

  /** The centre in the middle, neighbours round it in the domain's order; the tree keeps its positions. */
  let layout = $derived<LayoutOptions>(
    mode === 'tree'
      ? { name: 'preset', fit: false }
      : {
          name: 'concentric',
          fit: false,
          animate: false,
          minNodeSpacing: 46,
          startAngle: Math.PI / 2,
          concentric: (node) => (node.hasClass('centre') ? 2 : 1),
          levelWidth: () => 1,
        },
  )

  /** The graph is roughly round; the tree is as tall as its generations. */
  let height = $derived.by(() => {
    if (!tree) return 'min(100vw, 28rem)'
    const rows = new Set(tree.nodes.map((n) => n.generation)).size
    return `${rows * 75 + 50}px`
  })

  function back() {
    if (history.length > 1) history.back()
    else location.replace(entryHref(id))
  }

  function open(nodeId: string) {
    location.hash = entryHref(nodeId)
  }
</script>

<nav><a href={entryHref(id)} class="back" onclick={(e) => { e.preventDefault(); back() }}>‹ {myName || $t('common.back')}</a></nav>

{#if missing}
  <p class="missing">{$t('card.missing')}</p>
{:else if me}
  <h1 class="small-caps">{$t(mode === 'tree' ? 'tree.title' : 'graph.title', { name: myName })}</h1>

  {#if empty}
    <p class="missing">{$t(mode === 'tree' ? 'tree.empty' : 'graph.empty')}</p>
  {:else}
    <GraphCanvas {elements} {layout} {height} readableZoom={0.6} label={$t(mode === 'tree' ? 'tree.label' : 'graph.label', { name: myName })} onTap={open} />
    <p class="hint">{$t('graph.hint')}</p>

    <ul class="legend" aria-label={$t('graph.legend')}>
      {#if mode === 'graph'}
        {#each legend as group (group)}
          <li><span class="line" style:border-top-color="var(--rel-{group})" style:border-top-style={LINE_STYLE[group]}></span>{$t(`relationGroup.${group}`)}</li>
        {/each}
      {:else}
        {#each treeLines as line (line)}
          <li><span class="line tree-{line}"></span>{$t(`tree.${line}`)}</li>
        {/each}
      {/if}
    </ul>
  {/if}
{/if}

<style>
  nav { padding: 0.75rem 0; }
  .back { text-decoration: none; color: var(--accent); display: inline-block; min-height: var(--tap); line-height: var(--tap); }
  .missing { color: var(--ink-faded); font-style: italic; }
  h1 { font-size: 1.3rem; margin: 0.25rem 0 0.75rem; overflow-wrap: anywhere; }
  .hint { color: var(--ink-faded); font-size: 0.9rem; margin: 0.5rem 0 0; }
  .legend { list-style: none; margin: 0.5rem 0 0; padding: 0; display: flex; flex-wrap: wrap; gap: 0.3rem 1rem; color: var(--ink-faded); font-size: 0.9rem; }
  .legend li { display: flex; align-items: center; gap: 0.4rem; }
  .line { display: inline-block; width: 1.6rem; border-top-width: 3px; border-top-style: solid; }
  .tree-parent, .tree-spouse, .tree-sibling { border-top-color: var(--rel-family); }
  .tree-spouse { border-top-width: 4px; }
  .tree-sibling { border-top-style: dashed; }
  .tree-other { border-top-color: var(--ink-faded); border-top-style: dotted; }
</style>
