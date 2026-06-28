/* Offline demo login removed — the app authenticates only against the real backend
 * (a fake token conflicts with a live API: it 401s, triggering refresh→logout).
 * `clearDemo` remains as a harmless cleanup of any legacy flag, called on logout. */
export function clearDemo() {
  try { sessionStorage.removeItem('nawah_demo_role'); } catch { /* ignore */ }
}
