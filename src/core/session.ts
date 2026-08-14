import { appendFileSync, existsSync, readFileSync } from 'node:fs';
import { brand, type SessionId } from './brand.js';

export interface SessionEventMap {}

export type SessionEventType = keyof SessionEventMap;

export interface SessionEvent<T extends SessionEventType = SessionEventType> {
  sessionId: SessionId;
  seq: number;
  timestamp: number;
  type: T;
  payload: SessionEventMap[T];
}

export interface SessionLogOptions {
  file?: string;
}

export class SessionLog {
  private events: SessionEvent[] = [];
  private counters = new Map<string, number>();
  private file?: string;

  constructor(options: SessionLogOptions = {}) {
    this.file = options.file;
    if (this.file && existsSync(this.file)) this.load();
  }

  createSession(): SessionId {
    const id = brand(`session-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`, 'SessionId');
    this.counters.set(id, 0);
    return id;
  }

  append<T extends SessionEventType>(
    sessionId: SessionId,
    type: T,
    payload: SessionEventMap[T],
  ): SessionEvent<T> {
    const seq = (this.counters.get(sessionId) ?? 0) + 1;
    this.counters.set(sessionId, seq);
    const event: SessionEvent<T> = {
      sessionId,
      seq,
      timestamp: Date.now(),
      type,
      payload,
    };
    this.events.push(event);
    if (this.file) appendFileSync(this.file, JSON.stringify(event) + '\n');
    return event;
  }

  *iter(sessionId?: SessionId): IterableIterator<SessionEvent> {
    for (const event of this.events) {
      if (sessionId && event.sessionId !== sessionId) continue;
      yield event;
    }
  }

  fork(source: SessionId, boundary?: number): SessionId {
    const target = this.createSession();
    for (const event of this.iter(source)) {
      if (boundary !== undefined && event.seq > boundary) break;
      this.append(target, event.type, event.payload);
    }
    return target;
  }

  private load(): void {
    const content = readFileSync(this.file!, 'utf8');
    for (const line of content.split('\n')) {
      if (!line.trim()) continue;
      const event = JSON.parse(line) as SessionEvent;
      this.events.push(event);
      this.counters.set(
        event.sessionId,
        Math.max(this.counters.get(event.sessionId) ?? 0, event.seq),
      );
    }
  }
}