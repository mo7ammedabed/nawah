/**
 * Real-time transports (contract §10).
 *
 *  - WebSocket channels: submissions, notifications, admin metrics.
 *    Auth rides the query string (`?access_token=`) because browsers can't set
 *    headers on a WS upgrade.
 *  - SSE: POST /ai/tutor streams `text/event-stream`. EventSource can't POST, so
 *    we read the stream with fetch + a small SSE parser.
 */
import { WS_BASE, API_BASE } from './client';
import { authStore } from './auth-store';
import { toApiError } from './problem';
import type {
  SubmissionEvent,
  Notification,
  InfraMetrics,
  ServiceHealth,
  AiTutorEvent,
  AiTutorRequest,
} from './types';

export interface SocketHandle {
  /** Close the socket and stop reconnecting. */
  close(): void;
  /** Current connection state. */
  readonly isOpen: () => boolean;
}

interface SocketOptions<T> {
  onMessage: (msg: T) => void;
  onOpen?: () => void;
  onClose?: (ev: CloseEvent) => void;
  onError?: (ev: Event) => void;
  /** Auto-reconnect with backoff (default true). Set false for one-shot streams (submissions). */
  reconnect?: boolean;
}

function withToken(path: string): string {
  const token = authStore.get();
  const sep = path.includes('?') ? '&' : '?';
  return `${WS_BASE}${path}${token ? `${sep}access_token=${encodeURIComponent(token)}` : ''}`;
}

/** Low-level managed WebSocket with optional exponential backoff reconnect. */
export function openSocket<T>(path: string, opts: SocketOptions<T>): SocketHandle {
  let ws: WebSocket | null = null;
  let closedByUser = false;
  let attempt = 0;
  let reconnectTimer: ReturnType<typeof setTimeout> | undefined;

  const connect = () => {
    ws = new WebSocket(withToken(path));

    ws.onopen = () => {
      attempt = 0;
      opts.onOpen?.();
    };
    ws.onmessage = (ev) => {
      try {
        opts.onMessage(JSON.parse(ev.data) as T);
      } catch {
        /* ignore non-JSON frames */
      }
    };
    ws.onerror = (ev) => opts.onError?.(ev);
    ws.onclose = (ev) => {
      opts.onClose?.(ev);
      if (closedByUser || opts.reconnect === false) return;
      // backoff: 1s, 2s, 4s … capped at 15s, ignore the "normal" 1000 close.
      if (ev.code === 1000) return;
      const delay = Math.min(15000, 1000 * 2 ** attempt++);
      reconnectTimer = setTimeout(connect, delay);
    };
  };

  connect();

  return {
    close() {
      closedByUser = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      ws?.close(1000, 'client_closed');
    },
    isOpen: () => ws?.readyState === WebSocket.OPEN,
  };
}

/* ── Submission stream (one-shot; closes after `completed`) ────────────── */
export interface SubmissionStreamHandlers {
  onStatus?: (status: string) => void;
  onTestResult?: (r: { name: string; ok: boolean; index: number; total: number }) => void;
  onCompleted?: (r: { passed: boolean; xpAwarded: number; status: string }) => void;
}

export function openSubmissionStream(submissionId: string, h: SubmissionStreamHandlers): SocketHandle {
  const handle = openSocket<SubmissionEvent>(`/submissions/${submissionId}`, {
    reconnect: false,
    onMessage: (msg) => {
      switch (msg.event) {
        case 'status':
          h.onStatus?.(msg.status ?? 'running');
          break;
        case 'test_result':
          h.onTestResult?.({ name: msg.name!, ok: !!msg.ok, index: msg.index ?? 0, total: msg.total ?? 0 });
          break;
        case 'completed':
          h.onCompleted?.({ passed: !!msg.passed, xpAwarded: msg.xpAwarded ?? 0, status: msg.status ?? 'passed' });
          handle.close();
          break;
      }
    },
  });
  return handle;
}

/* ── Notifications stream (persistent) ────────────────────────────────── */
export interface NotificationStreamHandlers {
  onNotification?: (n: Notification) => void;
  onUnreadCount?: (count: number) => void;
}

type NotificationFrame =
  | { event: 'notification'; data: Notification }
  | { event: 'unread_count'; count: number }
  | { event: 'presence'; userId: string; status: 'online' | 'offline' };

export function openNotificationStream(h: NotificationStreamHandlers): SocketHandle {
  return openSocket<NotificationFrame>('/notifications', {
    reconnect: true,
    onMessage: (msg) => {
      if (msg.event === 'notification') h.onNotification?.(msg.data);
      else if (msg.event === 'unread_count') h.onUnreadCount?.(msg.count);
    },
  });
}

/* ── Admin metrics stream (persistent) ────────────────────────────────── */
export interface AdminMetricsHandlers {
  onInfra?: (m: InfraMetrics) => void;
  onServices?: (s: ServiceHealth[]) => void;
}

type AdminFrame =
  | { event: 'infra'; data: InfraMetrics }
  | { event: 'service'; data: ServiceHealth[] };

export function openAdminMetricsStream(h: AdminMetricsHandlers): SocketHandle {
  return openSocket<AdminFrame>('/admin/metrics', {
    reconnect: true,
    onMessage: (msg) => {
      if (msg.event === 'infra') h.onInfra?.(msg.data);
      else if (msg.event === 'service') h.onServices?.(msg.data);
    },
  });
}

/* ── AI tutor SSE (POST stream) ───────────────────────────────────────── */
export interface AiTutorHandlers {
  onToken: (text: string) => void;
  onDone?: (hintStep: number) => void;
  onError?: (err: unknown) => void;
}

/**
 * Streams hint tokens from POST /ai/tutor. Returns an abort fn.
 * Plan gating runs before the stream, so a Free caller rejects with ApiError(403) here.
 */
export function streamAiTutor(body: AiTutorRequest, h: AiTutorHandlers): () => void {
  const controller = new AbortController();

  (async () => {
    const token = authStore.get();
    const res = await fetch(`${API_BASE}/ai/tutor`, {
      method: 'POST',
      credentials: 'include',
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        Accept: 'text/event-stream',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(body),
    });

    if (!res.ok || !res.body) {
      h.onError?.(await toApiError(res));
      return;
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    // Parse SSE frames: events separated by a blank line; payload on `data:` lines.
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      let sep: number;
      while ((sep = buffer.indexOf('\n\n')) !== -1) {
        const frame = buffer.slice(0, sep);
        buffer = buffer.slice(sep + 2);
        const dataLine = frame.split('\n').find((l) => l.startsWith('data:'));
        if (!dataLine) continue;
        try {
          const evt = JSON.parse(dataLine.slice(5).trim()) as AiTutorEvent;
          if (evt.type === 'token') h.onToken(evt.text);
          else if (evt.type === 'done') h.onDone?.(evt.hintStep);
        } catch {
          /* ignore malformed frame */
        }
      }
    }
  })().catch((err) => {
    if (!controller.signal.aborted) h.onError?.(err);
  });

  return () => controller.abort();
}
