import { describe, it, expect, beforeEach } from 'vitest';
import { authStore } from './auth-store';

beforeEach(() => authStore.clear());

describe('authStore', () => {
  it('set / get / isAuthenticated / clear', () => {
    expect(authStore.isAuthenticated()).toBe(false);
    expect(authStore.get()).toBeNull();
    authStore.set('tok');
    expect(authStore.get()).toBe('tok');
    expect(authStore.isAuthenticated()).toBe(true);
    authStore.clear();
    expect(authStore.get()).toBeNull();
  });

  it('notifies subscribers and unsubscribes', () => {
    let seen: string | null = 'untouched';
    const unsub = authStore.subscribe((t) => { seen = t; });
    authStore.set('x');
    expect(seen).toBe('x');
    unsub();
    authStore.set('y');
    expect(seen).toBe('x'); // no longer notified after unsubscribe
  });
});
