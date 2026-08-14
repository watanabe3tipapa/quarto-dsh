import { unlinkSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { SessionLog } from '../src/core/session.js';

declare module '../src/core/session.js' {
  interface SessionEventMap {
    'test/event': { n: number };
  }
}

describe('SessionLog', () => {
  it('appends durable events with monotonic per-session seq', () => {
    const log = new SessionLog();
    const id = log.createSession();

    const e1 = log.append(id, 'test/event', { n: 1 });
    const e2 = log.append(id, 'test/event', { n: 2 });

    expect(e1.seq).toBe(1);
    expect(e2.seq).toBe(2);
    expect([...log.iter(id)].map((e) => e.seq)).toEqual([1, 2]);
  });

  it('forks a session up to a boundary', () => {
    const log = new SessionLog();
    const id = log.createSession();
    log.append(id, 'test/event', { n: 1 });
    log.append(id, 'test/event', { n: 2 });
    log.append(id, 'test/event', { n: 3 });

    const child = log.fork(id, 2);

    expect([...log.iter(child)].map((e) => e.payload)).toEqual([{ n: 1 }, { n: 2 }]);
  });

  it('restores from a persisted file', () => {
    const file = `/tmp/quarto-dsh-session-test-${Date.now()}.jsonl`;
    const log = new SessionLog({ file });
    const id = log.createSession();
    log.append(id, 'test/event', { n: 1 });

    const restored = new SessionLog({ file });
    expect([...restored.iter(id)].map((e) => e.payload)).toEqual([{ n: 1 }]);

    unlinkSync(file);
  });
});