<script lang="ts">
  import { liveQuery } from 'dexie'
  import { daysSince, needsBackupReminder } from '../domain/reminder'
  import { t } from '../i18n'
  import { LAST_BACKUP_AT, type Repo } from '../storage/repo'

  let { repo }: { repo: Repo } = $props()

  const info = liveQuery(async () => ({
    stats: await repo.dataStats(),
    lastBackupAt: await repo.getSetting<number>(LAST_BACKUP_AT),
  }))

  let show = $derived(!!$info && needsBackupReminder({ now: Date.now(), lastBackupAt: $info.lastBackupAt, ...$info.stats }))
</script>

{#if show && $info}
  <a class="reminder" href="#/settings">
    {#if $info.lastBackupAt}
      {$t('reminder.last', { when: $t.daysAgo(daysSince($info.lastBackupAt, Date.now())) })}
    {:else}
      {$t('reminder.none')}
    {/if}
    <strong>{$t('reminder.backUp')} ›</strong>
  </a>
{/if}

<style>
  .reminder { display: block; margin-top: 0.75rem; padding: 0.6rem 0.75rem; border-left: 3px solid var(--accent); background: var(--paper-deep); text-decoration: none; font-size: 0.95rem; }
  .reminder strong { color: var(--accent); white-space: nowrap; }
</style>
