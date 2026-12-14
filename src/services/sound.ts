import {
  AppLanguage,
  CreatureDefinition,
  CreatureSoundProfile,
  MusicTrackId,
  Rarity,
} from '../types/incubator';

let audioCtx: AudioContext | null = null;
let sfxBus: GainNode | null = null;
let cachedNoiseBuffer: AudioBuffer | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (Ctor) {
      audioCtx = new Ctor();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function getSfxBus(ctx: AudioContext): AudioNode {
  if (!sfxBus) {
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.knee.value = 18;
    comp.ratio.value = 4;
    comp.attack.value = 0.005;
    comp.release.value = 0.16;

    const shelf = ctx.createBiquadFilter();
    shelf.type = 'lowpass';
    shelf.frequency.value = 5400;
    shelf.Q.value = 0.6;

    const master = ctx.createGain();
    master.gain.value = 0.92;

    master.connect(shelf);
    shelf.connect(comp);
    comp.connect(ctx.destination);
    sfxBus = master;
  }
  return sfxBus;
}

function getNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (cachedNoiseBuffer && cachedNoiseBuffer.sampleRate === ctx.sampleRate) {
    return cachedNoiseBuffer;
  }
  const length = Math.floor(ctx.sampleRate * 1.2);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  cachedNoiseBuffer = buffer;
  return buffer;
}

export function playTone(
  freq: number,
  duration = 0.14,
  type: OscillatorType = 'sine',
  gainVal = 0.06,
  enabled = true,
  endFreq?: number,
  delaySec = 0
) {
  if (!enabled) return;
  const ctx = getCtx();
  if (!ctx) return;

  const bus = getSfxBus(ctx);
  const startAt = ctx.currentTime + delaySec;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(Math.max(30, freq), startAt);
  if (endFreq && endFreq > 0) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), startAt + duration);
  }

  gain.gain.setValueAtTime(0.0001, startAt);
  gain.gain.exponentialRampToValueAtTime(gainVal, startAt + Math.min(0.022, duration * 0.25));
  gain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration);

  osc.connect(gain);
  gain.connect(bus);
  osc.start(startAt);
  osc.stop(startAt + duration + 0.04);
}

function playFilteredNoise(
  duration: number,
  filterType: BiquadFilterType,
  startFreq: number,
  endFreq: number,
  q: number,
  gainVal: number,
  delaySec = 0
) {
  const ctx = getCtx();
  if (!ctx) return;
  const bus = getSfxBus(ctx);
  const startAt = ctx.currentTime + delaySec;

  const src = ctx.createBufferSource();
  src.buffer = getNoiseBuffer(ctx);

  const filter = ctx.createBiquadFilter();
  filter.type = filterType;
  filter.frequency.setValueAtTime(Math.max(40, startFreq), startAt);
  filter.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), startAt + duration);
  filter.Q.value = q;

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, startAt);
  gain.gain.exponentialRampToValueAtTime(gainVal, startAt + Math.min(0.025, duration * 0.3));
  gain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration);

  src.connect(filter);
  filter.connect(gain);
  gain.connect(bus);
  src.start(startAt);
  src.stop(startAt + duration + 0.04);
}

// Authentic pond frog double croak ("Ква-ква!" / "Ribbit!")
function playFrogCroak(enabled: boolean) {
  if (!enabled) return;
  const ctx = getCtx();
  if (!ctx) return;
  const bus = getSfxBus(ctx);

  [0, 0.22].forEach((offset, idx) => {
    const startAt = ctx.currentTime + offset;
    const dur = idx === 0 ? 0.14 : 0.19;

    const osc = ctx.createOscillator();
    const formant1 = ctx.createBiquadFilter();
    const formant2 = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(idx === 0 ? 86 : 96, startAt);
    osc.frequency.exponentialRampToValueAtTime(idx === 0 ? 152 : 174, startAt + dur);

    formant1.type = 'bandpass';
    formant1.frequency.setValueAtTime(380, startAt);
    formant1.frequency.exponentialRampToValueAtTime(720, startAt + dur);
    formant1.Q.value = 3.2;

    formant2.type = 'lowpass';
    formant2.frequency.setValueAtTime(1450, startAt);

    gain.gain.setValueAtTime(0.0001, startAt);
    gain.gain.exponentialRampToValueAtTime(0.14, startAt + 0.022);
    gain.gain.exponentialRampToValueAtTime(0.0001, startAt + dur);

    osc.connect(formant1);
    formant1.connect(formant2);
    formant2.connect(gain);
    gain.connect(bus);
    osc.start(startAt);
    osc.stop(startAt + dur + 0.03);
  });
}

// Expressive layered dog bark ("Гав-гав!" / "Woof!") with chest breath transient
function playDogBark(enabled: boolean, pitchScale = 1.0) {
  if (!enabled) return;
  const ctx = getCtx();
  if (!ctx) return;
  const bus = getSfxBus(ctx);

  [0, 0.2].forEach((offset, idx) => {
    const startAt = ctx.currentTime + offset;
    const dur = 0.125;

    const osc = ctx.createOscillator();
    const bodyFilter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    const fStart = (idx === 0 ? 290 : 335) * pitchScale;
    const fEnd = (idx === 0 ? 132 : 145) * pitchScale;
    osc.frequency.setValueAtTime(fStart, startAt);
    osc.frequency.exponentialRampToValueAtTime(fEnd, startAt + dur);

    bodyFilter.type = 'lowpass';
    bodyFilter.frequency.setValueAtTime(1320 * pitchScale, startAt);
    bodyFilter.frequency.exponentialRampToValueAtTime(420 * pitchScale, startAt + dur);

    gain.gain.setValueAtTime(0.0001, startAt);
    gain.gain.exponentialRampToValueAtTime(0.11, startAt + 0.014);
    gain.gain.exponentialRampToValueAtTime(0.0001, startAt + dur);

    osc.connect(bodyFilter);
    bodyFilter.connect(gain);
    gain.connect(bus);
    osc.start(startAt);
    osc.stop(startAt + dur + 0.03);

    // Crisp mouth breath transient
    playFilteredNoise(0.065, 'bandpass', 1200 * pitchScale, 520 * pitchScale, 1.4, 0.06, offset);
  });
}

// Tactile Pop-Cat mouth pop + soft melodic meow chirp
function playPopCatSound(enabled: boolean) {
  if (!enabled) return;
  playTone(230, 0.055, 'sine', 0.11, true, 1280, 0);
  playTone(680, 0.17, 'triangle', 0.055, true, 510, 0.11);
  playTone(510, 0.14, 'sine', 0.04, true, 640, 0.17);
}

// Bespoke high-craft sound signatures (zero robotic TTS voices!)
function playCharacterSignature(id: string): boolean {
  switch (id) {
    case 'cr-pepe-frog':
      playFrogCroak(true);
      return true;
    case 'cr-doge-shiba':
      playDogBark(true, 1.05);
      return true;
    case 'cr-cheems-bonk':
      playDogBark(true, 0.85);
      return true;
    case 'cr-laika-cosmo':
      playDogBark(true, 1.18);
      playTone(1240, 0.08, 'sine', 0.04, true, 1480, 0.36);
      return true;
    case 'cr-singularity-doge':
      playDogBark(true, 0.78);
      playTone(659.25, 0.3, 'sine', 0.055, true, 987.77, 0.28);
      return true;
    case 'cr-pop-cat':
      playPopCatSound(true);
      return true;

    // Memes & Cult Classics
    case 'cr-stonks-guy':
      playTone(523.25, 0.08, 'triangle', 0.055, true, undefined, 0);
      playTone(659.25, 0.08, 'triangle', 0.055, true, undefined, 0.07);
      playTone(783.99, 0.1, 'sine', 0.06, true, undefined, 0.14);
      playTone(1046.5, 0.24, 'sine', 0.065, true, undefined, 0.21);
      return true;

    case 'cr-gigachad':
      playTone(98, 0.34, 'triangle', 0.1, true, 54, 0);
      playTone(146.83, 0.28, 'sawtooth', 0.032, true, 73.42, 0.03);
      playFilteredNoise(0.18, 'lowpass', 420, 120, 1.2, 0.06, 0);
      return true;

    // Space & Cosmic
    case 'cr-astro-cadet':
      playTone(1240, 0.055, 'sine', 0.05, true, undefined, 0);
      playTone(1560, 0.07, 'sine', 0.05, true, undefined, 0.08);
      playFilteredNoise(0.09, 'bandpass', 2200, 1600, 3.0, 0.025, 0.16);
      return true;

    case 'cr-ufo-alien':
      playTone(410, 0.15, 'sine', 0.06, true, 880, 0);
      playTone(880, 0.15, 'sine', 0.055, true, 390, 0.13);
      playTone(460, 0.22, 'triangle', 0.05, true, 1020, 0.26);
      return true;

    case 'cr-saturn-bot':
      playTone(480, 0.06, 'triangle', 0.05, true, 720, 0);
      playTone(720, 0.06, 'sine', 0.05, true, 540, 0.07);
      playTone(960, 0.14, 'sine', 0.055, true, 1280, 0.14);
      return true;

    case 'cr-nebula-sentinel':
      playTone(440, 0.32, 'sine', 0.05, true, undefined, 0);
      playTone(659.25, 0.34, 'sine', 0.045, true, undefined, 0.06);
      playTone(987.77, 0.38, 'triangle', 0.04, true, undefined, 0.12);
      return true;

    case 'cr-galactic-ufo':
      playTone(280, 0.2, 'sine', 0.06, true, 920, 0);
      playTone(920, 0.24, 'triangle', 0.055, true, 320, 0.17);
      return true;

    case 'cr-cosmic-astronaut':
      playTone(1100, 0.055, 'sine', 0.045, true, undefined, 0);
      playTone(392, 0.28, 'sine', 0.055, true, undefined, 0.08);
      playTone(587.33, 0.32, 'triangle', 0.045, true, undefined, 0.14);
      return true;

    // Superheroes
    case 'cr-web-hero':
      playFilteredNoise(0.11, 'bandpass', 2800, 950, 2.2, 0.09, 0);
      playTone(740, 0.09, 'triangle', 0.05, true, 1380, 0.02);
      return true;

    case 'cr-bat-vigilante':
      playFilteredNoise(0.26, 'bandpass', 720, 180, 1.5, 0.09, 0);
      playTone(130.81, 0.3, 'triangle', 0.08, true, 78, 0.02);
      playTone(196, 0.32, 'sine', 0.055, true, 130.81, 0.08);
      return true;

    case 'cr-flash-bolt':
      playFilteredNoise(0.18, 'bandpass', 1400, 3800, 2.5, 0.075, 0);
      playTone(520, 0.12, 'triangle', 0.05, true, 1640, 0.02);
      return true;

    case 'cr-iron-knight':
    case 'cr-infinite-iron':
      playTone(210, 0.22, 'triangle', 0.055, true, 880, 0);
      playTone(420, 0.24, 'sine', 0.055, true, 1180, 0.05);
      playFilteredNoise(0.16, 'highpass', 1800, 3200, 1.2, 0.035, 0.08);
      return true;

    case 'cr-thunder-god':
      playFilteredNoise(0.42, 'lowpass', 2600, 140, 0.9, 0.12, 0);
      playTone(960, 0.08, 'sawtooth', 0.04, true, 240, 0);
      playTone(88, 0.36, 'triangle', 0.085, true, 44, 0.04);
      return true;

    case 'cr-shield-captain':
      // Metallic vibranium shield chime + warm hero fifth
      playTone(784, 0.24, 'sine', 0.06, true, undefined, 0);
      playTone(1174.66, 0.28, 'sine', 0.048, true, undefined, 0.015);
      playTone(1567.98, 0.32, 'triangle', 0.035, true, undefined, 0.03);
      return true;

    case 'cr-solar-superman':
      playTone(349.23, 0.14, 'triangle', 0.055, true, undefined, 0);
      playTone(523.25, 0.18, 'triangle', 0.055, true, undefined, 0.09);
      playTone(698.46, 0.32, 'sine', 0.065, true, undefined, 0.18);
      return true;

    // Crypto Founders & Icons
    case 'cr-vitalik-eth':
      playTone(659.25, 0.18, 'sine', 0.05, true, undefined, 0);
      playTone(880, 0.2, 'sine', 0.05, true, undefined, 0.07);
      playTone(1318.5, 0.28, 'triangle', 0.045, true, undefined, 0.14);
      return true;

    case 'cr-cz-binance':
      playTone(587.33, 0.14, 'triangle', 0.05, true, undefined, 0);
      playTone(739.99, 0.16, 'sine', 0.05, true, undefined, 0.07);
      playTone(880, 0.24, 'sine', 0.055, true, undefined, 0.14);
      return true;

    case 'cr-pavel-durov':
    case 'cr-cyber-durov':
      // Crisp Telegram paper-plane whoosh + clean glass crystal drop
      playFilteredNoise(0.18, 'bandpass', 900, 2600, 1.8, 0.05, 0);
      playTone(783.99, 0.22, 'sine', 0.055, true, undefined, 0.06);
      playTone(1174.66, 0.28, 'sine', 0.045, true, undefined, 0.12);
      return true;

    case 'cr-elon-mars':
      playFilteredNoise(0.32, 'lowpass', 240, 1100, 1.1, 0.085, 0);
      playTone(110, 0.28, 'triangle', 0.07, true, 240, 0);
      playTone(880, 0.18, 'sine', 0.045, true, 1320, 0.18);
      return true;

    case 'cr-donald-trump':
    case 'cr-golden-trump':
      // Ceremonial gold fanfare chord
      playTone(293.66, 0.14, 'triangle', 0.055, true, undefined, 0);
      playTone(369.99, 0.16, 'triangle', 0.055, true, undefined, 0.08);
      playTone(440, 0.2, 'triangle', 0.06, true, undefined, 0.16);
      playTone(587.33, 0.34, 'sine', 0.065, true, undefined, 0.24);
      return true;

    case 'cr-satoshi-oracle':
      // Deep genesis temple resonance
      playTone(220, 0.45, 'sine', 0.065, true, undefined, 0);
      playTone(329.63, 0.42, 'sine', 0.05, true, undefined, 0.05);
      playTone(440, 0.48, 'triangle', 0.045, true, undefined, 0.11);
      playTone(659.25, 0.52, 'sine', 0.038, true, undefined, 0.18);
      return true;

    default:
      return false;
  }
}

function hashCreatureId(id: string): number {
  let h = 0;
  for (let i = 0; i < id.length; i++) {
    h = (h * 31 + id.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

export function playCreatureSound(
  profileOrCreature: CreatureSoundProfile | CreatureDefinition,
  enabled: boolean,
  creatureIdOrLang?: string,
  _languageArg?: AppLanguage
) {
  if (!enabled) return;

  const isLangArg = creatureIdOrLang === 'en' || creatureIdOrLang === 'ru';
  const creatureId = isLangArg ? undefined : creatureIdOrLang;

  const profile: CreatureSoundProfile =
    typeof profileOrCreature === 'string' ? profileOrCreature : profileOrCreature.soundProfile;
  const resolvedId =
    creatureId ?? (typeof profileOrCreature === 'string' ? undefined : profileOrCreature.id);

  if (resolvedId && playCharacterSignature(resolvedId)) {
    return;
  }

  const pitchFactor = resolvedId ? 0.88 + (hashCreatureId(resolvedId) % 28) / 100 : 1;

  switch (profile) {
    case 'cute_chirp':
      playTone(620 * pitchFactor, 0.09, 'sine', 0.055, true, 920 * pitchFactor, 0);
      playTone(780 * pitchFactor, 0.11, 'sine', 0.05, true, 1080 * pitchFactor, 0.085);
      break;
    case 'dragon_roar':
      playTone(135 * pitchFactor, 0.34, 'triangle', 0.065, true, 68 * pitchFactor, 0);
      playFilteredNoise(0.28, 'lowpass', 620, 180, 1.0, 0.06, 0.04);
      break;
    case 'ghost_wail':
      playTone(460 * pitchFactor, 0.38, 'sine', 0.05, true, 310 * pitchFactor, 0);
      playTone(580 * pitchFactor, 0.34, 'triangle', 0.035, true, 410 * pitchFactor, 0.075);
      break;
    case 'mech_servo':
      playTone(340 * pitchFactor, 0.07, 'triangle', 0.042, true, 520 * pitchFactor, 0);
      playTone(560 * pitchFactor, 0.08, 'sine', 0.042, true, 420 * pitchFactor, 0.08);
      playTone(720 * pitchFactor, 0.1, 'sine', 0.048, true, 900 * pitchFactor, 0.16);
      break;
    case 'crystal_chime':
      playTone(880 * pitchFactor, 0.28, 'sine', 0.05, true, undefined, 0);
      playTone(1174 * pitchFactor, 0.32, 'sine', 0.045, true, undefined, 0.07);
      playTone(1480 * pitchFactor, 0.36, 'triangle', 0.035, true, undefined, 0.14);
      break;
    case 'beast_growl':
      playTone(150 * pitchFactor, 0.24, 'triangle', 0.06, true, 88 * pitchFactor, 0);
      playFilteredNoise(0.2, 'lowpass', 480, 160, 1.2, 0.05, 0.03);
      break;
    case 'alien_warble':
      playTone(390 * pitchFactor, 0.14, 'sine', 0.05, true, 740 * pitchFactor, 0);
      playTone(720 * pitchFactor, 0.14, 'sine', 0.05, true, 410 * pitchFactor, 0.11);
      playTone(430 * pitchFactor, 0.16, 'triangle', 0.045, true, 860 * pitchFactor, 0.22);
      break;
    case 'mythic_chord':
      playTone(392 * pitchFactor, 0.45, 'sine', 0.05, true, undefined, 0);
      playTone(493.88 * pitchFactor, 0.45, 'triangle', 0.045, true, undefined, 0.055);
      playTone(587.33 * pitchFactor, 0.5, 'sine', 0.045, true, undefined, 0.11);
      playTone(783.99 * pitchFactor, 0.55, 'sine', 0.04, true, undefined, 0.165);
      break;
  }
}

function rarityPitchMult(rarity: Rarity): number {
  switch (rarity) {
    case 'Mythic':
      return 1.12;
    case 'Legendary':
      return 1.06;
    case 'Epic':
      return 1.0;
    case 'Rare':
      return 0.94;
    default:
      return 0.89;
  }
}

export function playHatchMicroCue(
  cue: 'crack_1' | 'crack_2' | 'crack_3' | 'compression' | 'rupture' | 'ascend',
  rarity: Rarity,
  enabled: boolean
) {
  if (!enabled) return;
  const rMult = rarityPitchMult(rarity);
  const jitter = 0.97 + Math.random() * 0.06;

  if (cue === 'crack_1' || cue === 'crack_2' || cue === 'crack_3') {
    const step = cue === 'crack_1' ? 0 : cue === 'crack_2' ? 1 : 2;
    const baseSub = (68 + step * 11) * jitter;
    const crystalBase = (587.33 + step * 195) * rMult * jitter;

    // Warm resonant shell thump
    playTone(baseSub, 0.24, 'sine', 0.095 + step * 0.015, true, 42, 0);
    // Rising harmonic tension hum
    playTone(146.83 * (1 + step * 0.22) * rMult, 0.55, 'triangle', 0.042 + step * 0.008, true, 196 * (1 + step * 0.28), 0.02);
    // Crisp organic fracture snap + porcelain shimmer
    playFilteredNoise(0.14, 'bandpass', 1900 + step * 550, 3800 + step * 700, 3.2, 0.05 + step * 0.014, 0.01);
    playTone(crystalBase, 0.26, 'sine', 0.042 + step * 0.008, true, crystalBase * 1.28, 0.015);
    playTone(crystalBase * 1.5, 0.22, 'triangle', 0.025, true, undefined, 0.05);
  } else if (cue === 'compression') {
    // Brief dramatic inward suction whoosh right before burst
    playFilteredNoise(0.22, 'bandpass', 260, 1850, 1.8, 0.065, 0);
    playTone(180 * rMult, 0.2, 'sine', 0.065, true, 82, 0);
  } else if (cue === 'rupture') {
    // Cinematic deep sub-drop + warm body boom
    playTone(135, 0.9, 'sine', 0.155, true, 36, 0);
    playTone(210, 0.65, 'triangle', 0.085, true, 64, 0.01);
    playFilteredNoise(0.55, 'bandpass', 480, 3400, 0.95, 0.095, 0);
    playFilteredNoise(0.32, 'lowpass', 1900, 160, 1.1, 0.085, 0.02);

    // Multi-shard crystalline scatter with randomized micro-timing
    const shardNotes = [659.25, 880, 1046.5, 1318.5, 1567.98];
    shardNotes.forEach((f, idx) => {
      const pitch = f * rMult * (0.96 + Math.random() * 0.08);
      playTone(pitch, 0.42 + idx * 0.05, idx % 2 === 0 ? 'sine' : 'triangle', 0.042, true, pitch * 1.12, 0.03 + idx * 0.045);
    });
  } else if (cue === 'ascend') {
    // Silky ascending chime cascade guiding character onto pedestal
    const notes = [392.0, 493.88, 587.33, 783.99, 987.77];
    notes.forEach((f, idx) => {
      const pitch = f * rMult * jitter;
      playTone(pitch, 0.48, 'sine', 0.045, true, undefined, idx * 0.068);
    });
  }
}

export function playHatchSoundStage(
  stage: 'vibrate' | 'crack' | 'open' | 'reveal',
  rarity: Rarity,
  enabled: boolean
) {
  if (!enabled) return;
  const rMult = rarityPitchMult(rarity);
  const jitter = 0.98 + Math.random() * 0.04;

  if (stage === 'vibrate') {
    // Stage 1: Atmospheric awakening pad + delicate sparkling chimes
    playTone(65.41 * jitter, 1.15, 'sine', 0.075, true, 82.41, 0);
    playTone(130.81 * rMult, 1.05, 'triangle', 0.038, true, 164.81 * rMult, 0.04);
    playFilteredNoise(0.85, 'bandpass', 420, 1100, 1.4, 0.028, 0.06);
    playTone(587.33 * rMult, 0.42, 'sine', 0.03, true, undefined, 0.25);
    playTone(880.0 * rMult, 0.48, 'sine', 0.026, true, undefined, 0.48);
  } else if (stage === 'crack') {
    // Fallback shimmer texture alongside micro crack beats
    playTone(146.83 * rMult, 1.65, 'sine', 0.042, true, 293.66 * rMult, 0);
  } else if (stage === 'open') {
    playHatchMicroCue('rupture', rarity, true);
  } else if (stage === 'reveal') {
    // Stage 5: Grand rarity-scaled harmonic fanfare with warm sub foundation + sparkle tail
    const root =
      (rarity === 'Mythic'
        ? 392.0
        : rarity === 'Legendary'
        ? 349.23
        : rarity === 'Epic'
        ? 329.63
        : 293.66) * jitter;
    playTone(root * 0.5, 1.0, 'triangle', 0.08, true, undefined, 0);
    const chord =
      rarity === 'Mythic' || rarity === 'Legendary'
        ? [root, root * 1.25, root * 1.5, root * 2, root * 2.5, root * 3]
        : rarity === 'Epic'
        ? [root, root * 1.25, root * 1.5, root * 2]
        : [root, root * 1.25, root * 1.5];
    chord.forEach((n, idx) => {
      playTone(n, 0.78, idx % 2 === 0 ? 'sine' : 'triangle', 0.056, true, undefined, idx * 0.068);
    });
  }
}

export function playFusionSoundStage(
  stage: 'orbit' | 'spiral' | 'flash' | 'materialize',
  enabled: boolean
) {
  if (!enabled) return;
  if (stage === 'orbit') {
    playTone(220, 0.4, 'sine', 0.045, true, 290);
  } else if (stage === 'spiral') {
    playTone(290, 0.5, 'triangle', 0.055, true, 580);
    playTone(440, 0.45, 'sine', 0.045, true, 780, 0.22);
  } else if (stage === 'flash') {
    playTone(640, 0.32, 'sine', 0.08, true, 980);
    playTone(320, 0.35, 'triangle', 0.06, true, 640);
  } else if (stage === 'materialize') {
    [440, 554.37, 659.25, 880].forEach((freq, idx) => {
      playTone(freq, 0.42, 'sine', 0.055, true, undefined, idx * 0.075);
    });
  }
}

export function playLevelUpSound(enabled: boolean) {
  if (!enabled) return;
  [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
    playTone(freq, 0.38, 'triangle', 0.06, true, undefined, idx * 0.08);
  });
}

export function playGameSfx(
  kind: 'launch' | 'wood' | 'ice' | 'stone' | 'pop' | 'ability' | 'win' | 'fail',
  enabled: boolean
) {
  if (!enabled) return;
  switch (kind) {
    case 'launch':
      playTone(190, 0.16, 'triangle', 0.055, true, 460);
      break;
    case 'wood':
      playTone(170, 0.08, 'triangle', 0.055, true, 95);
      break;
    case 'ice':
      playTone(1380, 0.11, 'sine', 0.045, true, 920);
      playTone(1720, 0.09, 'triangle', 0.03, true, 1280, 0.03);
      break;
    case 'stone':
      playTone(110, 0.11, 'sawtooth', 0.05, true, 58);
      break;
    case 'pop':
      playTone(420, 0.09, 'sine', 0.06, true, 880);
      playTone(720, 0.1, 'triangle', 0.045, true, 1180, 0.05);
      break;
    case 'ability':
      playTone(360, 0.14, 'sawtooth', 0.045, true, 820);
      playTone(620, 0.16, 'sine', 0.05, true, 1040, 0.04);
      break;
    case 'win':
      [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
        playTone(f, 0.32, 'triangle', 0.055, true, undefined, idx * 0.08);
      });
      break;
    case 'fail':
      playTone(310, 0.22, 'sawtooth', 0.045, true, 210, 0);
      playTone(220, 0.32, 'triangle', 0.05, true, 140, 0.18);
      break;
  }
}

export type MusicMood = MusicTrackId | 'ambient' | 'arcade';

export interface MusicTrackMeta {
  id: MusicTrackId;
  nameEn: string;
  nameRu: string;
  descEn: string;
  descRu: string;
  bpm: number;
}

export const MUSIC_TRACKS: MusicTrackMeta[] = [
  {
    id: 'cosmic_chill',
    nameEn: 'Cosmic Drift',
    nameRu: 'Космический эмбиент',
    descEn: 'Warm space pads & crystalline chimes',
    descRu: 'Мягкие космические пэды и звон кристаллов',
    bpm: 88,
  },
  {
    id: 'neon_lounge',
    nameEn: 'Neon Lounge',
    nameRu: 'Неоновый лаунж',
    descEn: 'Smooth synthwave chords & deep pulse',
    descRu: 'Плавный синтвейв и тёплый грув',
    bpm: 102,
  },
  {
    id: 'cyber_arcade',
    nameEn: 'Cyber Arcade',
    nameRu: 'Кибер-аркада',
    descEn: 'Upbeat retro-electronic game energy',
    descRu: 'Бодрый игровой синт для азарта',
    bpm: 124,
  },
  {
    id: 'golden_vault',
    nameEn: 'Velvet Vault',
    nameRu: 'Золотой лофт',
    descEn: 'Nocturnal luxury bass & glass bells',
    descRu: 'Глубокий вечерний бас и перезвон',
    bpm: 94,
  },
  {
    id: 'crystal_zen',
    nameEn: 'Crystal Zen',
    nameRu: 'Кристальный дзен',
    descEn: 'Delicate harmonic music-box shimmer',
    descRu: 'Лёгкая медитативная мелодия',
    bpm: 80,
  },
];

const TRACK_PROGRESSIONS: Record<
  MusicTrackId,
  {
    chords: number[][];
    intervalMs: number;
    cutoffHz: number;
  }
> = {
  cosmic_chill: {
    chords: [
      [146.83, 220.0, 261.63, 329.63], // Dm9
      [174.61, 220.0, 261.63, 329.63], // Fmaj7
      [116.54, 174.61, 220.0, 293.66], // Bbmaj7
      [130.81, 196.0, 246.94, 293.66], // C6/9
    ],
    intervalMs: 680,
    cutoffHz: 940,
  },
  neon_lounge: {
    chords: [
      [110.0, 164.81, 196.0, 261.63], // Am7
      [174.61, 220.0, 261.63, 329.63], // Fmaj7
      [146.83, 220.0, 261.63, 349.23], // Dm7
      [164.81, 246.94, 293.66, 329.63], // Em7
    ],
    intervalMs: 460,
    cutoffHz: 1180,
  },
  cyber_arcade: {
    chords: [
      [261.63, 329.63, 392.0, 493.88], // Cmaj7
      [220.0, 261.63, 329.63, 392.0], // Am7
      [174.61, 220.0, 261.63, 349.23], // Fmaj7
      [196.0, 246.94, 293.66, 392.0], // G6
    ],
    intervalMs: 280,
    cutoffHz: 1580,
  },
  golden_vault: {
    chords: [
      [174.61, 207.65, 261.63, 311.13], // Fm7
      [138.59, 207.65, 261.63, 349.23], // Dbmaj7
      [116.54, 174.61, 207.65, 277.18], // Bbm7
      [130.81, 196.0, 233.08, 293.66], // C7sus4
    ],
    intervalMs: 540,
    cutoffHz: 1020,
  },
  crystal_zen: {
    chords: [
      [196.0, 246.94, 293.66, 369.99], // Gmaj7
      [164.81, 246.94, 293.66, 392.0], // Em7
      [130.81, 196.0, 246.94, 329.63], // Cmaj7
      [146.83, 220.0, 246.94, 329.63], // D6/9
    ],
    intervalMs: 620,
    cutoffHz: 1320,
  },
};

function resolveTrackId(mood: MusicMood): MusicTrackId {
  if (mood === 'ambient') return 'cosmic_chill';
  if (mood === 'arcade') return 'cyber_arcade';
  return mood;
}

let musicMasterGain: GainNode | null = null;
let musicFilter: BiquadFilterNode | null = null;
let musicTimerId: number | null = null;
let currentMusicEnabled = false;
let currentTrackId: MusicTrackId = 'cosmic_chill';
let musicStep = 0;

function ensureMusicBus(ctx: AudioContext): GainNode {
  if (!musicFilter || !musicMasterGain) {
    musicFilter = ctx.createBiquadFilter();
    musicFilter.type = 'lowpass';
    musicFilter.frequency.value = 950;
    musicFilter.Q.value = 0.7;

    musicMasterGain = ctx.createGain();
    musicMasterGain.gain.value = 0.0001;

    musicFilter.connect(musicMasterGain);
    musicMasterGain.connect(ctx.destination);
  }
  return musicFilter;
}

function scheduleMusicNote(
  ctx: AudioContext,
  bus: AudioNode,
  freq: number,
  dur: number,
  type: OscillatorType,
  peakGain: number,
  attack: number,
  delay = 0
) {
  const start = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);

  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.linearRampToValueAtTime(peakGain, start + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);

  osc.connect(gain);
  gain.connect(bus);
  osc.start(start);
  osc.stop(start + dur + 0.05);
}

function tickMusicScheduler() {
  if (!currentMusicEnabled) return;
  const ctx = getCtx();
  if (!ctx || ctx.state !== 'running') return;
  const bus = ensureMusicBus(ctx);
  const spec = TRACK_PROGRESSIONS[currentTrackId];

  if (musicFilter) {
    musicFilter.frequency.setTargetAtTime(spec.cutoffHz, ctx.currentTime, 0.22);
  }

  const chordIdx = Math.floor(musicStep / 4) % spec.chords.length;
  const chord = spec.chords[chordIdx];

  if (currentTrackId === 'cosmic_chill') {
    if (musicStep % 4 === 0) {
      chord.forEach((f, idx) => {
        scheduleMusicNote(
          ctx,
          bus,
          f,
          2.6,
          idx === 0 ? 'triangle' : 'sine',
          idx === 0 ? 0.022 : 0.014,
          0.52,
          idx * 0.04
        );
      });
    }
    const arpPattern = [1, 2, 3, 2];
    const arpNote = chord[arpPattern[musicStep % 4]] * 2;
    scheduleMusicNote(ctx, bus, arpNote, 0.85, 'sine', 0.014, 0.02, 0);
  } else if (currentTrackId === 'neon_lounge') {
    if (musicStep % 4 === 0) {
      chord.forEach((f, idx) => {
        scheduleMusicNote(
          ctx,
          bus,
          f,
          1.75,
          idx === 0 ? 'sawtooth' : 'triangle',
          idx === 0 ? 0.011 : 0.012,
          0.14,
          idx * 0.02
        );
      });
    }
    // Warm offbeat bass pulse
    if (musicStep % 2 === 0) {
      scheduleMusicNote(ctx, bus, chord[0] * 0.5, 0.36, 'triangle', 0.024, 0.015, 0);
    }
    const melody = [2, 3, 1, 2];
    const note = chord[melody[musicStep % 4]] * (musicStep % 8 === 6 ? 2 : 1.5);
    scheduleMusicNote(ctx, bus, note, 0.55, 'sine', 0.014, 0.02, 0.08);
  } else if (currentTrackId === 'cyber_arcade') {
    if (musicStep % 4 === 0) {
      scheduleMusicNote(ctx, bus, chord[0] * 0.5, 1.05, 'triangle', 0.025, 0.05, 0);
      scheduleMusicNote(ctx, bus, chord[1], 1.0, 'sine', 0.014, 0.06, 0);
    }
    const pattern = [0, 2, 1, 3];
    const lead = chord[pattern[musicStep % 4]] * (musicStep % 8 === 7 ? 2 : 1);
    scheduleMusicNote(ctx, bus, lead, 0.28, 'triangle', 0.018, 0.012, 0);
    if (musicStep % 2 === 1) {
      scheduleMusicNote(ctx, bus, chord[2] * 2, 0.16, 'sine', 0.01, 0.01, 0.12);
    }
  } else if (currentTrackId === 'golden_vault') {
    if (musicStep % 4 === 0) {
      scheduleMusicNote(ctx, bus, chord[0] * 0.5, 2.0, 'sine', 0.028, 0.18, 0);
      chord.slice(1).forEach((f, idx) => {
        scheduleMusicNote(ctx, bus, f, 1.85, 'sine', 0.013, 0.24, idx * 0.05);
      });
    }
    if (musicStep % 2 === 0) {
      const bellIdx = [3, 2, 1, 3][musicStep % 4];
      scheduleMusicNote(ctx, bus, chord[bellIdx] * 2, 0.72, 'sine', 0.015, 0.012, 0);
    }
  } else {
    // crystal_zen: airy harmonic music box
    if (musicStep % 4 === 0) {
      scheduleMusicNote(ctx, bus, chord[0], 2.2, 'sine', 0.018, 0.35, 0);
      scheduleMusicNote(ctx, bus, chord[2], 2.0, 'sine', 0.012, 0.4, 0.06);
    }
    const chimeStep = [1, 3, 2, 0][musicStep % 4];
    const oct = musicStep % 8 >= 4 ? 2 : 1.5;
    scheduleMusicNote(ctx, bus, chord[chimeStep] * oct, 0.95, 'sine', 0.016, 0.01, 0);
    if (musicStep % 4 === 2) {
      scheduleMusicNote(ctx, bus, chord[3] * 2, 0.75, 'triangle', 0.008, 0.015, 0.22);
    }
  }

  musicStep = (musicStep + 1) % 64;
}

function restartMusicInterval() {
  if (musicTimerId !== null) {
    window.clearInterval(musicTimerId);
    musicTimerId = null;
  }
  if (!currentMusicEnabled) return;
  const spec = TRACK_PROGRESSIONS[currentTrackId];
  tickMusicScheduler();
  musicTimerId = window.setInterval(tickMusicScheduler, spec.intervalMs);
}

export function syncBackgroundMusic(enabled: boolean, mood: MusicMood = 'cosmic_chill') {
  if (typeof window === 'undefined') return;
  const nextTrack = resolveTrackId(mood);
  const trackChanged = currentTrackId !== nextTrack;
  const enabledChanged = currentMusicEnabled !== enabled;
  currentMusicEnabled = enabled;
  currentTrackId = nextTrack;

  const ctx = getCtx();
  if (ctx && musicMasterGain) {
    const target = enabled ? 1.0 : 0.0001;
    musicMasterGain.gain.setTargetAtTime(target, ctx.currentTime, enabled ? 0.22 : 0.08);
  }

  if (!enabled) {
    if (musicTimerId !== null) {
      window.clearInterval(musicTimerId);
      musicTimerId = null;
    }
    return;
  }

  if (enabledChanged || trackChanged || musicTimerId === null) {
    musicStep = 0;
    restartMusicInterval();
  }
}

export function resumeBackgroundMusicOnGesture() {
  const ctx = getCtx();
  if (!ctx) return;
  if (ctx.state === 'suspended') {
    ctx.resume().then(() => {
      if (currentMusicEnabled && musicTimerId === null) {
        restartMusicInterval();
      } else if (currentMusicEnabled) {
        tickMusicScheduler();
      }
    }).catch(() => {});
  } else if (currentMusicEnabled && musicTimerId === null) {
    restartMusicInterval();
  }
}
