import type { StoreName } from './types';

export type ChangeDetail = {
  store: StoreName;
  op: 'put' | 'delete';
  id: string;
};
export type SessionDetail = { userId: string | null };

export const CHANGED_EVENT = 'funglr:changed';
export const SESSION_EVENT = 'funglr:session';
export const CHANNEL_NAME = 'funglr';

type ChannelMessage = {
  origin: string;
  name: string;
  detail: unknown;
};

export type EventBus = {
  /** Per-instance (per-tab) origin id carried on every channel message. */
  readonly originId: string;
  emitChange: (detail: ChangeDetail) => void;
  emitSession: (detail: SessionDetail) => void;
  onChange: (
    stores: StoreName[],
    cb: (detail: ChangeDetail) => void,
  ) => () => void;
  onSession: (cb: (detail: SessionDetail) => void) => () => void;
  close: () => void;
};

/**
 * One bus per tab. A write dispatches the window event locally and forwards it
 * once on BroadcastChannel('funglr'); a received message is re-dispatched here
 * only and never forwarded again.
 */
export function createEventBus(
  target: EventTarget,
  makeChannel: (() => BroadcastChannel | null) | undefined = defaultChannel,
): EventBus {
  const originId = crypto.randomUUID();
  let channel: BroadcastChannel | null = null;
  let opened = false;

  const dispatchLocal = (name: string, detail: unknown) => {
    target.dispatchEvent(new CustomEvent(name, { detail }));
  };

  const ensureChannel = () => {
    if (!opened) {
      opened = true;
      channel = makeChannel ? makeChannel() : null;
      if (channel) {
        channel.onmessage = (ev: MessageEvent<ChannelMessage>) => {
          const msg = ev.data;
          if (!msg || msg.origin === originId) {
            return;
          }
          dispatchLocal(msg.name, msg.detail);
        };
      }
    }
    return channel;
  };

  const emit = (name: string, detail: unknown) => {
    dispatchLocal(name, detail);
    const ch = ensureChannel();
    if (ch) {
      const msg: ChannelMessage = { origin: originId, name, detail };
      ch.postMessage(msg);
    }
  };

  const listen = <T>(name: string, cb: (detail: T) => void) => {
    ensureChannel();
    const handler = (ev: Event) => cb((ev as CustomEvent<T>).detail);
    target.addEventListener(name, handler);
    return () => target.removeEventListener(name, handler);
  };

  return {
    originId,
    emitChange: detail => emit(CHANGED_EVENT, detail),
    emitSession: detail => emit(SESSION_EVENT, detail),
    onChange: (stores, cb) =>
      listen<ChangeDetail>(CHANGED_EVENT, detail => {
        if (stores.includes(detail.store)) {
          cb(detail);
        }
      }),
    onSession: cb => listen<SessionDetail>(SESSION_EVENT, cb),
    close: () => {
      channel?.close();
      channel = null;
      opened = false;
    },
  };
}

function defaultChannel(): BroadcastChannel | null {
  return typeof BroadcastChannel === 'undefined'
    ? null
    : new BroadcastChannel(CHANNEL_NAME);
}

let tabBus: EventBus | null = null;

/** The bus of this tab, on `window`. */
export function getTabBus(): EventBus {
  if (!tabBus) {
    tabBus = createEventBus(window);
  }
  return tabBus;
}

export function emitChange(detail: ChangeDetail): void {
  getTabBus().emitChange(detail);
}

export function onChange(
  stores: StoreName[],
  cb: (detail: ChangeDetail) => void,
): () => void {
  return getTabBus().onChange(stores, cb);
}

export function onSession(cb: (detail: SessionDetail) => void): () => void {
  return getTabBus().onSession(cb);
}
