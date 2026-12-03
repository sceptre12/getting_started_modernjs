import { describe, expect, it, vi } from 'vitest';
import {
  CHANGED_EVENT,
  CHANNEL_NAME,
  SESSION_EVENT,
  createEventBus,
  type ChangeDetail,
} from './events';

type Posted = { origin: string; name: string; detail: unknown };

class FakeChannel {
  static instances: FakeChannel[] = [];

  name: string;

  posted: Posted[] = [];

  closed: number = 0;

  onmessage: ((ev: { data: unknown }) => void) | null = null;

  constructor(name: string) {
    this.name = name;
    FakeChannel.instances.push(this);
  }

  postMessage(msg: Posted) {
    this.posted.push(msg);
  }

  close() {
    this.closed += 1;
  }
}

const detail = (store: ChangeDetail['store'], id = 'x'): ChangeDetail => ({
  store,
  op: 'put',
  id,
});

function makeBus() {
  const channels: FakeChannel[] = [];
  const target = new EventTarget();
  const bus = createEventBus(target, () => {
    const ch = new FakeChannel('test');
    channels.push(ch);
    return ch as unknown as BroadcastChannel;
  });
  return { bus, channels, target };
}

describe('events', () => {
  it('uses the names funglr:changed, funglr:session and channel funglr', () => {
    expect(CHANGED_EVENT).toBe('funglr:changed');
    expect(SESSION_EVENT).toBe('funglr:session');
    expect(CHANNEL_NAME).toBe('funglr');
  });

  it('dispatches change and session events on the target under those names', () => {
    const { bus, target } = makeBus();
    const seen: Array<[string, unknown]> = [];
    for (const name of [CHANGED_EVENT, SESSION_EVENT]) {
      target.addEventListener(name, ev =>
        seen.push([name, (ev as CustomEvent).detail]),
      );
    }
    bus.emitChange(detail('posts'));
    bus.emitSession({ userId: 'u' });
    expect(seen).toEqual([
      [CHANGED_EVENT, detail('posts')],
      [SESSION_EVENT, { userId: 'u' }],
    ]);
    bus.close();
  });

  it('opens the default channel named funglr', () => {
    FakeChannel.instances = [];
    vi.stubGlobal('BroadcastChannel', FakeChannel);
    const bus = createEventBus(new EventTarget());
    bus.emitChange(detail('posts'));
    expect(FakeChannel.instances.map(c => c.name)).toEqual([CHANNEL_NAME]);
    bus.close();
    vi.unstubAllGlobals();
  });

  it('forwards each emit once with this bus origin id', () => {
    const { bus, channels } = makeBus();
    bus.emitChange(detail('posts', 'p1'));
    bus.emitSession({ userId: null });
    expect(channels).toHaveLength(1);
    expect(channels[0].posted).toEqual([
      {
        origin: bus.originId,
        name: CHANGED_EVENT,
        detail: detail('posts', 'p1'),
      },
      { origin: bus.originId, name: SESSION_EVENT, detail: { userId: null } },
    ]);
    expect(bus.originId).not.toBe('');
  });

  it('re-dispatches a foreign message locally, ignores own and empty ones, and never forwards', () => {
    const { bus, channels } = makeBus();
    const seen: ChangeDetail[] = [];
    bus.onChange(['posts'], d => seen.push(d));
    const ch = channels[0];
    ch.onmessage?.({
      data: {
        origin: bus.originId,
        name: CHANGED_EVENT,
        detail: detail('posts', 'own'),
      },
    });
    ch.onmessage?.({ data: null });
    ch.onmessage?.({
      data: {
        origin: 'other',
        name: CHANGED_EVENT,
        detail: detail('posts', 'far'),
      },
    });
    expect(seen).toEqual([detail('posts', 'far')]);
    expect(ch.posted).toEqual([]);
  });

  it('onChange only reports listed stores and stops after unsubscribe', () => {
    const { bus } = makeBus();
    const seen: ChangeDetail[] = [];
    const off = bus.onChange(['posts', 'likes'], d => seen.push(d));
    bus.emitChange(detail('comments'));
    bus.emitChange(detail('likes', 'l'));
    off();
    bus.emitChange(detail('posts', 'late'));
    expect(seen).toEqual([detail('likes', 'l')]);
  });

  it('onSession stops after unsubscribe', () => {
    const { bus } = makeBus();
    const seen: Array<string | null> = [];
    const off = bus.onSession(d => seen.push(d.userId));
    bus.emitSession({ userId: 'a' });
    off();
    bus.emitSession({ userId: 'b' });
    expect(seen).toEqual(['a']);
  });

  it('close closes the channel and the next emit opens a new one', () => {
    const { bus, channels } = makeBus();
    bus.emitChange(detail('posts'));
    bus.close();
    expect(channels[0].closed).toBe(1);
    bus.emitChange(detail('posts'));
    expect(channels).toHaveLength(2);
    expect(channels[1].posted).toHaveLength(1);
    bus.close();
  });

  it('the tab bus forwards emitChange to a BroadcastChannel and delivers onChange', async () => {
    FakeChannel.instances = [];
    vi.stubGlobal('BroadcastChannel', FakeChannel);
    vi.resetModules();
    const fresh = await import('./events');
    const seen: ChangeDetail[] = [];
    const off = fresh.onChange(['users'], d => seen.push(d));
    fresh.emitChange(detail('users', 'u1'));
    expect(seen).toEqual([detail('users', 'u1')]);
    expect(FakeChannel.instances).toHaveLength(1);
    expect(FakeChannel.instances[0].posted[0]).toMatchObject({
      name: CHANGED_EVENT,
      detail: detail('users', 'u1'),
    });
    off();
    fresh.getTabBus().close();
    vi.unstubAllGlobals();
  });
});
