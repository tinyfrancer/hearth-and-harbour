import { CUES, type CueId, type Voice } from './cues';
import { PLACES, type Layer, type PlaceId } from './places';

/** The quietest a ramp may aim for: an exponential one cannot reach nothing. */
const SILENT = 0.0001;
const ATTACK_MS = 4;
/** What the recipes' small numbers are raised by, so that a phone's own speaker carries them across a room. */
const LIFT = 2.5;
/** How long one place's sound takes to give way to the next, in seconds. */
const CROSS_S = 1.2;
/** Noise is made once and looped: long enough that nobody hears it come round. */
const NOISE_S = 7;
/** How long a phone gets to start again once asked, before the sound is made afresh at the next tap. */
const WAKE_MS = 700;
/** How long after a tap a sound may still be put on a clock that has not started: it is about to. */
const STARTING_MS = 400;

export interface SoundSettings {
  readonly on: boolean;
  /** 0 to 1. */
  readonly volume: number;
  /** Whether places are heard, or only what happens in them. */
  readonly places: boolean;
}

/**
 * The game's one speaker: the cues, and the sound of wherever the player is.
 *
 * A browser makes no sound until the page has been touched, and an iPhone
 * takes it away again for a call, a lock or another app. So nothing is made
 * until `wake` is called from a real tap, `wake` is safe on every tap after,
 * and everything asked for in between is quietly nothing. The same goes for
 * good where there is no Web Audio at all (the tests' page, an old browser).
 *
 * With the sound off, or the page hidden, the whole of it is stopped and not
 * only turned down: a game left on a table should not cost its battery.
 */
export class SoundBoard {
  private context: AudioContext | null = null;
  private out: Output | null = null;
  private settings: SoundSettings;
  private hidden = false;
  /** Asked to start again and did not: made afresh at the next tap. */
  private stuck = false;
  private wokenAt = -Infinity;
  private readonly last = new Map<CueId, number>();
  private at: PlaceId | null = null;
  private leave: (() => void) | null = null;

  constructor(settings: SoundSettings) {
    this.settings = settings;
  }

  /** Call from a tap, any tap: starts the sound, or starts it again. */
  wake(): void {
    if (!this.settings.on || this.hidden) return;
    if (this.context?.state === 'running') return;
    this.wokenAt = Date.now();
    if (this.stuck) this.drop();
    if (!this.context) {
      const Context = contextClass();
      if (!Context) return;
      mixWithOthers();
      try {
        this.context = new Context();
      } catch {
        return;
      }
      this.out = makeOutput(this.context, this.settings.volume);
      if (this.at) this.arrive(this.at);
    }
    this.resume();
  }

  configure(settings: SoundSettings): void {
    const was = this.settings;
    this.settings = settings;
    if (this.context && this.out) {
      this.out.master.gain.setTargetAtTime(
        settings.on ? settings.volume : 0,
        this.context.currentTime,
        0.03,
      );
    }
    if (was.on !== settings.on || was.places !== settings.places) {
      this.leave?.();
      this.leave = null;
      if (this.at) this.arrive(this.at);
    }
    if (settings.on) this.resume();
    else void this.context?.suspend().catch(() => undefined);
  }

  /** The page has been put away, or brought back. */
  hide(hidden: boolean): void {
    if (hidden === this.hidden) return;
    this.hidden = hidden;
    if (hidden) void this.context?.suspend().catch(() => undefined);
    else this.resume();
  }

  /** `level` is how near it is: 1 in front of the player, less for work going on elsewhere. */
  play(id: CueId, level = 1): void {
    const { context, out } = this;
    if (!context || !out || !this.settings.on || this.hidden) return;
    // Held by the phone, its clock stands still, and what was put on it would all come at once later.
    if (context.state !== 'running' && Date.now() - this.wokenAt > STARTING_MS) return;
    const cue = CUES[id];
    const now = context.currentTime;
    if ((now - (this.last.get(id) ?? -Infinity)) * 1000 < cue.spacingMs) return;
    this.last.set(id, now);
    sound(context, out.cues, out.noise, cue.voices, now, level, cue.stray);
  }

  /** Where the player is now. Cheap to say every frame. */
  enter(place: PlaceId | null): void {
    if (place === this.at) return;
    this.leave?.();
    this.leave = null;
    this.at = place;
    if (place) this.arrive(place);
  }

  private resume(): void {
    const context = this.context;
    if (!context || !this.settings.on || this.hidden || context.state === 'running') return;
    // Not from a tap, a phone may refuse; the next tap asks again.
    void context.resume().catch(() => undefined);
    setTimeout(() => {
      if (context === this.context && !this.hidden && this.settings.on)
        this.stuck = context.state !== 'running';
    }, WAKE_MS);
  }

  private drop(): void {
    this.leave?.();
    this.leave = null;
    void this.context?.close().catch(() => undefined);
    this.context = null;
    this.out = null;
    this.stuck = false;
    // Kept on the old clock, and a new one starts from nothing.
    this.last.clear();
  }

  private arrive(place: PlaceId): void {
    const { context, out } = this;
    if (!context || !out || !this.settings.on || !this.settings.places) {
      out?.echo(0);
      return;
    }
    out.echo(PLACES[place].echo ?? 0);
    this.leave = playPlace(context, out, place);
  }
}

/** What everything is played into: a volume, something to stop a pile-up from cracking, and an echo. */
export interface Output {
  readonly master: GainNode;
  readonly cues: GainNode;
  readonly noise: AudioBuffer;
  echo(amount: number): void;
}

export function makeOutput(context: BaseAudioContext, volume: number): Output {
  const master = context.createGain();
  master.gain.value = volume;
  const guard = context.createDynamicsCompressor();
  guard.threshold.value = -8;
  guard.ratio.value = 12;
  guard.attack.value = 0.002;
  guard.release.value = 0.12;
  master.connect(guard).connect(context.destination);
  const cues = context.createGain();
  cues.gain.value = LIFT;
  cues.connect(master);

  const noise = whiteNoise(context, NOISE_S);
  let room: { send: GainNode; hall: ConvolverNode } | null = null;
  return {
    master,
    cues,
    noise,
    echo(amount) {
      if (amount > 0 && !room) {
        // Made the first time somewhere echoes, and let go of outside: it is the costly part.
        const hall = context.createConvolver();
        hall.buffer = tail(context);
        const send = context.createGain();
        send.connect(hall).connect(master);
        room = { send, hall };
      }
      if (!room) return;
      room.send.gain.value = amount;
      cues.disconnect();
      cues.connect(master);
      if (amount > 0) cues.connect(room.send);
    },
  };
}

/** Plays a handful of voices from `at`, all strayed by the same amount so that a chord stays one. */
export function sound(
  context: BaseAudioContext,
  into: AudioNode,
  noise: AudioBuffer,
  voices: readonly Voice[],
  at: number,
  level = 1,
  stray = 0,
): void {
  const bend = 1 + (Math.random() * 2 - 1) * stray;
  for (const voice of voices) one(context, into, noise, voice, at, level, bend);
}

function one(
  context: BaseAudioContext,
  into: AudioNode,
  noise: AudioBuffer,
  voice: Voice,
  at: number,
  level: number,
  bend: number,
): void {
  const begin = at + (voice.delayMs ?? 0) / 1000;
  const up = begin + (voice.attackMs ?? ATTACK_MS) / 1000;
  const end = Math.max(up + 0.01, begin + voice.ms / 1000);
  const from = voice.from * bend;
  const to = (voice.to ?? voice.from) * bend;

  const envelope = context.createGain();
  envelope.gain.setValueAtTime(SILENT, begin);
  envelope.gain.exponentialRampToValueAtTime(Math.max(SILENT, voice.gain * level), up);
  envelope.gain.exponentialRampToValueAtTime(SILENT, end);
  envelope.connect(into);

  let source: AudioScheduledSourceNode;
  let head: AudioNode = envelope;
  const kind = voice.filter ?? (voice.wave === 'noise' ? 'bandpass' : null);
  if (kind) {
    const filter = context.createBiquadFilter();
    filter.type = kind;
    filter.frequency.setValueAtTime(from, begin);
    filter.frequency.exponentialRampToValueAtTime(to, end);
    filter.connect(envelope);
    head = filter;
  }
  if (voice.wave === 'noise') {
    const hiss = context.createBufferSource();
    hiss.buffer = noise;
    hiss.loop = true;
    hiss.connect(head);
    // From anywhere in it, or every knock would be the same knock.
    hiss.start(begin, Math.random() * noise.duration);
    source = hiss;
  } else {
    const tone = context.createOscillator();
    tone.type = voice.wave;
    tone.frequency.setValueAtTime(from, begin);
    tone.frequency.exponentialRampToValueAtTime(to, end);
    tone.connect(head);
    tone.start(begin);
    source = tone;
  }
  source.stop(end + 0.03);
  source.onended = () => envelope.disconnect();
}

/** Starts a place's sound, coming up slowly; what it returns lets it go the same way. */
export function playPlace(context: BaseAudioContext, out: Output, id: PlaceId): () => void {
  const place = PLACES[id];
  const bed = context.createGain();
  bed.gain.setValueAtTime(0, context.currentTime);
  bed.gain.linearRampToValueAtTime(1, context.currentTime + CROSS_S);
  bed.connect(out.cues);
  const going = place.layers.flatMap((layer) => startLayer(context, bed, out.noise, layer));

  const waits = new Set<ReturnType<typeof setTimeout>>();
  for (const { voices, every, stray } of place.over) {
    const next = (): void => {
      const wait = setTimeout(
        () => {
          waits.delete(wait);
          // While the phone holds the sound, its clock stands still: what was put on it would all come at once.
          if (context.state === 'running')
            sound(context, bed, out.noise, voices, context.currentTime, 1, stray);
          next();
        },
        (every[0] + Math.random() * (every[1] - every[0])) * 1000,
      );
      waits.add(wait);
    };
    next();
  }

  return () => {
    for (const wait of waits) clearTimeout(wait);
    const at = context.currentTime;
    bed.gain.cancelScheduledValues(at);
    bed.gain.setTargetAtTime(0, at, CROSS_S / 4);
    for (const source of going) source.stop(at + CROSS_S * 1.5);
    const first = going[0];
    if (first) first.onended = () => bed.disconnect();
    else bed.disconnect();
  };
}

export function startLayer(
  context: BaseAudioContext,
  into: AudioNode,
  noise: AudioBuffer,
  { filter, hz, gain, swell }: Layer,
): AudioScheduledSourceNode[] {
  const hiss = context.createBufferSource();
  hiss.buffer = noise;
  hiss.loop = true;
  const shape = context.createBiquadFilter();
  shape.type = filter;
  shape.frequency.value = hz;
  if (filter === 'bandpass') shape.Q.value = 0.7;
  const loud = context.createGain();
  hiss.connect(shape).connect(loud).connect(into);
  hiss.start(0, Math.random() * noise.duration);
  if (!swell) {
    loud.gain.value = gain;
    return [hiss];
  }
  const [depth, seconds] = swell;
  loud.gain.value = gain * (1 - depth / 2);
  const tide = context.createOscillator();
  tide.frequency.value = 1 / seconds;
  const reach = context.createGain();
  reach.gain.value = (gain * depth) / 2;
  tide.connect(reach).connect(loud.gain);
  tide.start();
  return [hiss, tide];
}

type ContextClass = new () => AudioContext;

function contextClass(): ContextClass | null {
  const scope = globalThis as unknown as {
    AudioContext?: ContextClass;
    webkitAudioContext?: ContextClass;
  };
  return scope.AudioContext ?? scope.webkitAudioContext ?? null;
}

/**
 * An iPhone is told this is background sound: it plays along with the
 * player's own music instead of stopping it, and the switch on the phone's
 * side silences it.
 */
function mixWithOthers(): void {
  const { audioSession } = navigator as { audioSession?: { type: string } };
  if (!audioSession) return;
  try {
    audioSession.type = 'ambient';
  } catch {
    // An older phone, which does as it always did.
  }
}

function whiteNoise(context: BaseAudioContext, seconds: number): AudioBuffer {
  const length = Math.floor(context.sampleRate * seconds);
  const buffer = context.createBuffer(1, length, context.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) samples[i] = Math.random() * 2 - 1;
  return buffer;
}

/** What comes back off stone: noise dying away over a second and a half, dull at the end of it. */
function tail(context: BaseAudioContext): AudioBuffer {
  const length = Math.floor(context.sampleRate * 1.5);
  const buffer = context.createBuffer(1, length, context.sampleRate);
  const samples = buffer.getChannelData(0);
  let dull = 0;
  for (let i = 0; i < length; i += 1) {
    const left = 1 - i / length;
    dull += (Math.random() * 2 - 1 - dull) * (0.12 + 0.5 * left * left);
    samples[i] = dull * left ** 3;
  }
  return buffer;
}
