import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SoundBoard } from '../../src/audio/soundBoard';

// A browser's sound as far as the board leans on it: a phone that starts it
// only when asked from a tap, and takes it away when it likes.
class Param {
  value = 0;
  setValueAtTime(): void {}
  exponentialRampToValueAtTime(): void {}
  linearRampToValueAtTime(): void {}
  setTargetAtTime(value: number): void {
    this.value = value;
  }
  cancelScheduledValues(): void {}
}
class Node {
  gain = new Param();
  frequency = new Param();
  Q = new Param();
  threshold = new Param();
  ratio = new Param();
  attack = new Param();
  release = new Param();
  buffer: unknown = null;
  connect(to: Node): Node {
    return to;
  }
  disconnect(): void {}
  start(): void {
    started += 1;
  }
  stop(): void {}
}
let started = 0;
let made: Context[] = [];
/** Whether the phone lets the sound start when asked. */
let willing = true;
class Context {
  state = 'suspended';
  currentTime = 0;
  sampleRate = 100;
  destination = new Node();
  constructor() {
    made.push(this);
  }
  resume(): Promise<void> {
    if (willing) this.state = 'running';
    return Promise.resolve();
  }
  suspend(): Promise<void> {
    this.state = 'suspended';
    return Promise.resolve();
  }
  close(): Promise<void> {
    this.state = 'closed';
    return Promise.resolve();
  }
  createGain = (): Node => new Node();
  createDynamicsCompressor = (): Node => new Node();
  createBiquadFilter = (): Node => new Node();
  createBufferSource = (): Node => new Node();
  createOscillator = (): Node => new Node();
  createConvolver = (): Node => new Node();
  createBuffer = (_: number, length: number, rate: number) => ({
    duration: length / rate,
    getChannelData: () => new Float32Array(length),
  });
}

const ON = { on: true, volume: 0.7, places: false };

beforeEach(() => {
  vi.useFakeTimers();
  started = 0;
  made = [];
  willing = true;
  (globalThis as { AudioContext?: unknown }).AudioContext = Context;
});
afterEach(() => {
  vi.useRealTimers();
  delete (globalThis as { AudioContext?: unknown }).AudioContext;
});

describe('the sound board', () => {
  it('is nothing at all until a tap', () => {
    const board = new SoundBoard(ON);
    board.enter('harbour-day');
    board.play('tap');
    expect([made.length, started]).toEqual([0, 0]);
    board.wake();
    board.play('tap');
    expect(made).toHaveLength(1);
    expect(started).toBeGreaterThan(0);
  });

  it('makes nothing for a player who has it off, until they turn it on', () => {
    const board = new SoundBoard({ ...ON, on: false });
    board.wake();
    board.play('coins');
    expect(made).toHaveLength(0);
    board.configure(ON);
    board.wake();
    board.play('coins');
    expect(made).toHaveLength(1);
    board.configure({ ...ON, on: false });
    expect(made[0]!.state).toBe('suspended');
  });

  it('stops when the page is put away, and carries on when it is back', () => {
    const board = new SoundBoard(ON);
    board.wake();
    board.hide(true);
    expect(made[0]!.state).toBe('suspended');
    const before = started;
    board.play('coins');
    expect(started).toBe(before);
    board.hide(false);
    expect(made[0]!.state).toBe('running');
  });

  it('saves nothing up while the phone holds the sound, and starts it again at the next tap', () => {
    const board = new SoundBoard(ON);
    board.wake();
    vi.advanceTimersByTime(1000);
    made[0]!.state = 'interrupted';
    const before = started;
    board.play('chop');
    board.play('coins');
    expect(started).toBe(before);
    board.wake();
    expect([made.length, made[0]!.state]).toEqual([1, 'running']);
  });

  it('makes the sound afresh when the old one will not start', () => {
    const board = new SoundBoard(ON);
    board.wake();
    made[0]!.state = 'interrupted';
    willing = false;
    board.wake();
    vi.advanceTimersByTime(1000);
    willing = true;
    board.wake();
    expect(made).toHaveLength(2);
    expect([made[0]!.state, made[1]!.state]).toEqual(['closed', 'running']);
  });

  it('plays the same sound no faster than it can be told apart', () => {
    const board = new SoundBoard(ON);
    board.wake();
    board.play('coins');
    const once = started;
    board.play('coins');
    expect(started).toBe(once);
    made[0]!.currentTime = 5;
    board.play('coins');
    expect(started).toBe(once * 2);
  });
});
