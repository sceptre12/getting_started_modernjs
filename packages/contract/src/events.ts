// The change bus. Each MFE bundles its own copy of the contract, so the bus
// lives on `window` (one object for every MFE in the page) rather than in a
// module-level emitter. A BroadcastChannel carries the same message to other
// tabs of the same origin.
import { CHANGE_EVENT, CHANNEL } from './keys';
import type { ChangeTopic } from './types';

interface ChangeDetail {
  stores: ChangeTopic[];
}
interface ChannelMessage extends ChangeDetail {
  page: string;
}

const PAGE_KEY = Symbol.for('funglr.page-id');

/** One id per page (shared by every contract copy in it), to drop our own channel echoes. */
function pageId(): string {
  const w = window as unknown as Record<symbol, string | undefined>;
  if (!w[PAGE_KEY]) {
    w[PAGE_KEY] = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  }
  return w[PAGE_KEY];
}

const hasChannel = () => typeof BroadcastChannel !== 'undefined';

/** Announce that `stores` changed (call only after the write has committed). */
export function emitChange(stores: ChangeTopic[]): void {
  window.dispatchEvent(
    new CustomEvent<ChangeDetail>(CHANGE_EVENT, { detail: { stores } }),
  );
  if (hasChannel()) {
    const channel = new BroadcastChannel(CHANNEL);
    const message: ChannelMessage = { stores, page: pageId() };
    channel.postMessage(message);
    channel.close();
  }
}

/** Call `cb` whenever a change names one of `stores`. Returns the unsubscribe function. */
export function onChange(
  stores: ChangeTopic[],
  cb: (changed: ChangeTopic[]) => void,
): () => void {
  const matches = (changed: ChangeTopic[]) =>
    changed.some(s => stores.includes(s));
  const onWindow = (e: Event) => {
    const { detail } = e as CustomEvent<ChangeDetail>;
    if (detail && matches(detail.stores)) {
      cb(detail.stores);
    }
  };
  window.addEventListener(CHANGE_EVENT, onWindow);
  let channel: BroadcastChannel | undefined;
  if (hasChannel()) {
    channel = new BroadcastChannel(CHANNEL);
    channel.onmessage = (e: MessageEvent<ChannelMessage>) => {
      if (e.data && e.data.page !== pageId() && matches(e.data.stores)) {
        cb(e.data.stores);
      }
    };
  }
  return () => {
    window.removeEventListener(CHANGE_EVENT, onWindow);
    channel?.close();
  };
}
