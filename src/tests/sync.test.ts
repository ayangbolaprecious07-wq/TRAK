import { describe, expect, it } from 'vitest';
import {
  computeBackoffDelayMs,
  hasVersionConflict,
} from '@/services/syncService';

describe('Offline synchronization & conflict detection', () => {
  it('computes bounded exponential backoff delays', () => {
    expect(computeBackoffDelayMs(1)).toBe(2000);
    expect(computeBackoffDelayMs(2)).toBe(4000);
    expect(computeBackoffDelayMs(3)).toBe(8000);
    expect(computeBackoffDelayMs(15)).toBe(300000);
  });

  it('detects version conflict when remote version advanced beyond baseVersion', () => {
    expect(hasVersionConflict(1, null)).toBe(false);
    expect(hasVersionConflict(2, { version: 2 })).toBe(false);
    expect(hasVersionConflict(2, { version: 3 })).toBe(true);
  });
});