import type { AutoSaveLock } from '@/state/staging_changes'

// Holds at most one auto-save lock for a control. It keeps the pending request
// rather than the lock, so a second focus before the first lock arrives reuses
// it, and a blur before the lock arrives still releases it once it does.
// Otherwise the extra lock is never released and auto-save stays off until the
// page is reloaded.
export class AutoSaveLockHolder {
  private lock: Promise<AutoSaveLock> | null = null

  acquire(add: () => Promise<AutoSaveLock>): Promise<AutoSaveLock> {
    this.lock ??= add()
    return this.lock
  }

  release(remove: (lock: AutoSaveLock) => unknown): void {
    const lock = this.lock
    if (lock === null) return
    this.lock = null
    void lock.then(remove)
  }
}
