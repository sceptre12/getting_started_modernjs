import { describe, expect, it } from 'vitest';
import { createEventBus, type ChangeDetail } from './events';

const settle = () => new Promise(resolve => setTimeout(resolve, 100));

describe('cross-tab events', () => {
  it('cross-tab: one write in one instance emits exactly one event in the other and does not loop', async () => {
    const tabA = new EventTarget();
    const tabB = new EventTarget();
    const a = createEventBus(tabA);
    const b = createEventBus(tabB);
    expect(a.originId).not.toBe(b.originId);
    const inA: ChangeDetail[] = [];
    const inB: ChangeDetail[] = [];
    const offA = a.onChange(['posts'], d => inA.push(d));
    const offB = b.onChange(['posts'], d => inB.push(d));

    a.emitChange({ store: 'posts', op: 'put', id: 'p1' });
    await settle();

    expect(inB).toEqual([{ store: 'posts', op: 'put', id: 'p1' }]);
    expect(inA).toHaveLength(1);

    offA();
    offB();
    a.close();
    b.close();
  });
});
