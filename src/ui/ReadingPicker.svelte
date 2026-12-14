<script lang="ts">
  import { onMount } from 'svelte'
  import { activeEdition } from '../domain/editions'
  import type { Id, Universe, Work } from '../domain/types'
  import { t } from '../i18n'
  import type { Repo } from '../storage/repo'

  /** Asked on launch when several works are Reading; `onPicked` shows Home. */
  let { repo, choices, onPicked }: { repo: Repo; choices: Work[]; onPicked: () => void } = $props()

  /** Series name for works in a series of two or more. */
  let seriesOf = $state<Record<Id, string>>({})
  let currentId = $state<Id | undefined>()
  /** Series by id, for edition labels. */
  let universes = $state.raw<Record<Id, Universe>>({})

  onMount(async () => {
    const works = await repo.listWorks()
    const names: Record<Id, string> = {}
    const all = await repo.listUniverses()
    universes = Object.fromEntries(all.map((u) => [u.id, u]))
    for (const u of all) {
      if (works.filter((w) => w.universeId === u.id).length > 1) names[u.id] = u.name
    }
    seriesOf = names
    currentId = (await repo.readingContext())?.work.id
  })

  async function pick(id: Id) {
    await repo.setReadingNow(id)
    onPicked()
  }
</script>

<section class="picker">
  <h1 class="small-caps">{$t('launch.title')}</h1>
  <ul>
    {#each choices as work (work.id)}
      {@const edition = activeEdition(work, universes[work.universeId])}
      <li>
        <button type="button" onclick={() => pick(work.id)}>
          <span class="title">{work.title}</span>
          {#if work.id === currentId}<span class="last small-caps">{$t('launch.lastRead')}</span>{/if}
          <span class="meta">
            {$t(`workType.${work.type}`)}{#if edition}{' · '}{edition.label}{/if}{#if seriesOf[work.universeId]}{' · '}{seriesOf[work.universeId]}{/if}
          </span>
        </button>
      </li>
    {/each}
  </ul>
  <p class="other">{$t('launch.other')} <a href="#/library">{$t('launch.openLibrary')}</a></p>
</section>

<style>
  .picker { margin-top: 1.5rem; }
  h1 { font-size: 1.5rem; margin: 0 0 0.75rem; border-bottom: 2px solid var(--gilt); }
  ul { list-style: none; margin: 0; padding: 0; }
  li { border-bottom: 1px solid var(--rule); }
  button {
    width: 100%; display: flex; flex-wrap: wrap; align-items: baseline; gap: 0 0.5rem; padding: 0.8rem 0.25rem;
    min-height: var(--tap); border: none; border-radius: 0; background: transparent; text-align: left; font: inherit; color: inherit;
  }
  .title { font-weight: 600; font-size: 1.1rem; }
  .last { color: var(--accent); font-size: 0.85rem; }
  .meta { flex-basis: 100%; color: var(--ink-faded); font-size: 0.9rem; }
  .other { margin-top: 1.5rem; text-align: center; color: var(--ink-faded); }
  .other a { color: var(--accent); }
</style>
