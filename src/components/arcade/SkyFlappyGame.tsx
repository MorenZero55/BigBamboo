import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Menu,
  Music,
  Play,
  RotateCcw,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { AppLanguage, CreatureDefinition } from '../../types/incubator';
import { playCreatureSound, playGameSfx, playTone } from '../../services/sound';
import { UsdtIcon } from '../UsdtBadge';
import { formatUsdt } from '../../services/storage';
import { useCopy } from '../../services/i18n';

interface SkyFlappyGameProps {
  creature: CreatureDefinition;
  language: AppLanguage;
  soundEnabled: boolean;
  musicEnabled: boolean;
  onToggleSound: () => void;
  onToggleMusic: () => void;
  onClaimBonus: (milestoneKey: number, label: string, bonusUsdt: number) => void;
  onExit: () => void;
}

interface Pillar {
  x: number;
  gapY: number;
  gapH: number;
  passed: boolean;
  hasCoin: boolean;
  coinTaken: boolean;
}

const LOGICAL_H = 600;
const GROUND_H = 58;
const GROUND_Y = LOGICAL_H - GROUND_H;
const BIRD_R = 20;
const GRAVITY = 1360;
const FLAP_VY = -465;

export const SkyFlappyGame: React.FC<SkyFlappyGameProps> = ({
  creature,
  language,
  soundEnabled,
  musicEnabled,
  onToggleSound,
  onToggleMusic,
  onClaimBonus,
  onExit,
}) => {
  const copy = useCopy(language).game;

  const [phase, setPhase] = useState<'READY' | 'PLAYING' | 'PAUSED' | 'GAMEOVER'>('READY');
  const [score, setScore] = useState(0);
  const [bestScore, setBestScore] = useState(0);
  const [bonusClaimedCount, setBonusClaimedCount] = useState(0);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const creatureRef = useRef(creature);
  creatureRef.current = creature;
  const soundRef = useRef(soundEnabled);
  soundRef.current = soundEnabled;
  const claimedMilestonesRef = useRef<Set<number>>(new Set());

  const viewportRef = useRef<{ w: number; h: number }>({ w: 800, h: LOGICAL_H });

  const worldRef = useRef<{
    birdY: number;
    birdVy: number;
    pillars: Pillar[];
    score: number;
    particles: { x: number; y: number; vx: number; vy: number; life: number; color: string }[];
  }>({
    birdY: 250,
    birdVy: 0,
    pillars: [],
    score: 0,
    particles: [],
  });

  const getBirdX = () => Math.max(96, Math.min(240, viewportRef.current.w * 0.25));

  const resetWorld = useCallback((startImmediately: boolean) => {
    const vw = viewportRef.current.w;
    const firstX = Math.max(vw * 0.72, getBirdX() + 260);
    worldRef.current = {
      birdY: 250,
      birdVy: startImmediately ? FLAP_VY : 0,
      pillars: [
        { x: firstX, gapY: 255, gapH: 170, passed: false, hasCoin: true, coinTaken: false },
        { x: firstX + 310, gapY: 215, gapH: 165, passed: false, hasCoin: false, coinTaken: false },
      ],
      score: 0,
      particles: [],
    };
    setScore(0);
    setBonusClaimedCount(0);
    setPhase(startImmediately ? 'PLAYING' : 'READY');
  }, []);

  const flap = useCallback(() => {
    const w = worldRef.current;
    if (phaseRef.current === 'PAUSED' || phaseRef.current === 'GAMEOVER') return;
    if (phaseRef.current === 'READY') {
      resetWorld(true);
      playTone(480, 0.08, 'sine', 0.055, soundRef.current, 720);
      return;
    }

    w.birdVy = FLAP_VY;
    playTone(480, 0.08, 'sine', 0.055, soundRef.current, 720);
    const cr = creatureRef.current;
    const bx = getBirdX();
    for (let i = 0; i < 6; i++) {
      w.particles.push({
        x: bx - 10,
        y: w.birdY + 6,
        vx: -85 - Math.random() * 95,
        vy: 30 + (Math.random() - 0.5) * 90,
        life: 0.35 + Math.random() * 0.2,
        color: cr.accentColor,
      });
    }
  }, [resetWorld]);

  // Responsive fullscreen canvas sizing
  useEffect(() => {
    const updateSize = () => {
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const aspect = rect.width / rect.height;
      viewportRef.current = {
        w: Math.max(360, Math.round(LOGICAL_H * aspect)),
        h: LOGICAL_H,
      };
    };
    updateSize();
    const ro = new ResizeObserver(updateSize);
    if (containerRef.current) ro.observe(containerRef.current);
    window.addEventListener('resize', updateSize);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', updateSize);
    };
  }, []);

  useEffect(() => {
    resetWorld(false);
  }, [resetWorld]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        e.preventDefault();
        if (phaseRef.current === 'PLAYING') {
          setPhase('PAUSED');
        } else if (phaseRef.current === 'PAUSED') {
          setPhase('PLAYING');
        } else {
          onExit();
        }
        return;
      }
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault();
        if (phaseRef.current === 'GAMEOVER') {
          resetWorld(true);
        } else if (phaseRef.current !== 'PAUSED') {
          flap();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [flap, onExit, resetWorld]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let last = performance.now();

    const drawCreatureBird = (x: number, y: number, vy: number, cr: CreatureDefinition) => {
      ctx.save();
      ctx.translate(x, y);
      const tilt = Math.max(-0.42, Math.min(0.62, vy / 680));
      ctx.rotate(tilt);

      const wingFlap = phaseRef.current === 'PLAYING' ? Math.sin(performance.now() * 0.022) * 5 : 0;
      ctx.fillStyle = cr.secondaryColor;
      ctx.beginPath();
      ctx.ellipse(-6, 3 + wingFlap * 0.4, 11, 7, -0.35, 0, Math.PI * 2);
      ctx.fill();

      const grad = ctx.createRadialGradient(-5, -5, 3, 0, 0, BIRD_R);
      grad.addColorStop(0, cr.secondaryColor);
      grad.addColorStop(1, cr.primaryColor);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, BIRD_R, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = cr.accentColor;
      ctx.lineWidth = 2.4;
      ctx.stroke();

      [0, 1].forEach((idx) => {
        const ex = idx === 0 ? 7 : -3;
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(ex, -3, 4.7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#080F1B';
        ctx.beginPath();
        ctx.arc(ex + 1.1, -2.8, 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(ex + 0.4, -4, 1, 0, Math.PI * 2);
        ctx.fill();
      });

      ctx.fillStyle = 'rgba(255, 125, 165, 0.72)';
      ctx.beginPath();
      ctx.ellipse(4, 5, 3.8, 2.2, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    };

    const step = (dt: number) => {
      const w = worldRef.current;
      const vw = viewportRef.current.w;
      const bx = getBirdX();

      if (phaseRef.current === 'PAUSED') return;

      for (let i = w.particles.length - 1; i >= 0; i--) {
        const p = w.particles[i];
        p.life -= dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.life <= 0) w.particles.splice(i, 1);
      }

      if (phaseRef.current === 'READY') {
        w.birdY = 250 + Math.sin(performance.now() * 0.004) * 12;
        return;
      }

      if (phaseRef.current !== 'PLAYING') return;

      const speed = 255 + Math.min(125, w.score * 3.5);
      w.birdVy += GRAVITY * dt;
      w.birdY += w.birdVy * dt;

      if (w.birdY - BIRD_R < 0) {
        w.birdY = BIRD_R;
        w.birdVy = 0;
      }

      if (w.birdY + BIRD_R >= GROUND_Y) {
        w.birdY = GROUND_Y - BIRD_R;
        phaseRef.current = 'GAMEOVER';
        setPhase('GAMEOVER');
        setBestScore((b) => Math.max(b, w.score));
        playGameSfx('fail', soundRef.current);
        return;
      }

      for (let i = w.pillars.length - 1; i >= 0; i--) {
        const p = w.pillars[i];
        p.x -= speed * dt;

        const pipeW = 66;
        const gapTop = p.gapY - p.gapH / 2;
        const gapBot = p.gapY + p.gapH / 2;

        if (p.hasCoin && !p.coinTaken) {
          const cx = p.x + pipeW / 2;
          const cy = p.gapY;
          if (Math.hypot(bx - cx, w.birdY - cy) < BIRD_R + 15) {
            p.coinTaken = true;
            w.score += 2;
            setScore(w.score);
            playGameSfx('pop', soundRef.current);
          }
        }

        if (!p.passed && p.x + pipeW < bx) {
          p.passed = true;
          w.score += 1;
          setScore(w.score);
          playTone(740, 0.08, 'triangle', 0.045, soundRef.current, 980);

          if (w.score > 0 && w.score % 10 === 0) {
            const milestone = Math.floor(w.score / 10);
            if (!claimedMilestonesRef.current.has(milestone)) {
              claimedMilestonesRef.current.add(milestone);
              setBonusClaimedCount((c) => c + 1);
              playCreatureSound(creatureRef.current, soundRef.current, language);
              onClaimBonus(200 + milestone, `Sky Flappy (${w.score} pts)`, 0.5);
            }
          }
        }

        if (bx + BIRD_R - 4 > p.x && bx - BIRD_R + 4 < p.x + pipeW) {
          if (w.birdY - BIRD_R + 3 < gapTop || w.birdY + BIRD_R - 3 > gapBot) {
            phaseRef.current = 'GAMEOVER';
            setPhase('GAMEOVER');
            setBestScore((b) => Math.max(b, w.score));
            playGameSfx('fail', soundRef.current);
            return;
          }
        }

        if (p.x + pipeW < -60) {
          w.pillars.splice(i, 1);
        }
      }

      const lastPillar = w.pillars[w.pillars.length - 1];
      const spacing = Math.max(255, Math.min(320, vw * 0.42));
      if (!lastPillar || lastPillar.x < vw - spacing + 80) {
        const gapH = Math.max(138, 174 - Math.floor(w.score * 0.55));
        const gapY = 140 + Math.random() * (GROUND_Y - 280);
        w.pillars.push({
          x: vw + 50,
          gapY,
          gapH,
          passed: false,
          hasCoin: Math.random() < 0.58,
          coinTaken: false,
        });
      }
    };

    const render = () => {
      const vw = viewportRef.current.w;
      const vh = viewportRef.current.h;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const tw = Math.round(vw * dpr);
      const th = Math.round(vh * dpr);
      if (canvas.width !== tw || canvas.height !== th) {
        canvas.width = tw;
        canvas.height = th;
      }

      ctx.save();
      ctx.scale(dpr, dpr);

      const sky = ctx.createLinearGradient(0, 0, 0, vh);
      sky.addColorStop(0, '#071222');
      sky.addColorStop(0.65, '#0F223E');
      sky.addColorStop(1, '#143054');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, vw, vh);

      // Stars
      ctx.fillStyle = 'rgba(175, 220, 255, 0.3)';
      const starCount = Math.max(24, Math.floor(vw / 24));
      for (let i = 0; i < starCount; i++) {
        ctx.beginPath();
        ctx.arc((i * 151 + 30) % vw, (i * 83 + 28) % (vh - 140), i % 3 === 0 ? 1.7 : 1, 0, Math.PI * 2);
        ctx.fill();
      }

      const w = worldRef.current;

      for (const p of w.pillars) {
        const pipeW = 66;
        const gapTop = p.gapY - p.gapH / 2;
        const gapBot = p.gapY + p.gapH / 2;

        const grad = ctx.createLinearGradient(p.x, 0, p.x + pipeW, 0);
        grad.addColorStop(0, '#1B4B72');
        grad.addColorStop(0.5, '#38AFFF');
        grad.addColorStop(1, '#163D5E');

        ctx.fillStyle = grad;
        ctx.strokeStyle = '#75C9FF';
        ctx.lineWidth = 2;

        ctx.fillRect(p.x, 0, pipeW, gapTop);
        ctx.strokeRect(p.x, -2, pipeW, gapTop + 2);
        ctx.fillRect(p.x - 5, gapTop - 22, pipeW + 10, 22);
        ctx.strokeRect(p.x - 5, gapTop - 22, pipeW + 10, 22);

        const botH = GROUND_Y - gapBot;
        ctx.fillRect(p.x, gapBot, pipeW, botH);
        ctx.strokeRect(p.x, gapBot, pipeW, botH + 2);
        ctx.fillRect(p.x - 5, gapBot, pipeW + 10, 22);
        ctx.strokeRect(p.x - 5, gapBot, pipeW + 10, 22);

        if (p.hasCoin && !p.coinTaken) {
          const cx = p.x + pipeW / 2;
          const cy = p.gapY;
          ctx.fillStyle = '#26A17B';
          ctx.beginPath();
          ctx.arc(cx, cy, 13, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#A7F3D0';
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.fillStyle = '#FFFFFF';
          ctx.font = 'bold 13px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('₮', cx, cy + 0.5);
        }
      }

      for (const pt of w.particles) {
        ctx.globalAlpha = Math.max(0, pt.life * 2);
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 3.4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      ctx.fillStyle = '#12223A';
      ctx.fillRect(0, GROUND_Y, vw, vh - GROUND_Y);
      ctx.fillStyle = '#38AFFF';
      ctx.fillRect(0, GROUND_Y, vw, 3);

      drawCreatureBird(getBirdX(), w.birdY, w.birdVy, creatureRef.current);

      ctx.restore();
    };

    const tick = (now: number) => {
      const dt = Math.min(0.033, Math.max(0.004, (now - last) / 1000));
      last = now;
      step(dt);
      render();
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [onClaimBonus]);

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 z-[80] bg-[#071222] w-screen h-[var(--tg-viewport-stable-height,100dvh)] overflow-hidden select-none"
    >
      {/* Fullscreen Playfield Canvas */}
      <canvas
        ref={canvasRef}
        onPointerDown={flap}
        className="w-full h-full block touch-none cursor-pointer"
      />

      {/* Top Translucent HUD Bar (Score, Sound, Music, Menu, Close) */}
      <div className="pointer-events-none absolute top-0 inset-x-0 z-20 pt-safe px-3 pt-3 sm:p-5 flex items-center justify-between gap-2">
        <div className="pointer-events-auto flex items-center gap-2.5 sm:gap-3 rounded-2xl bg-[#080F1B]/85 border border-white/10 px-3 sm:px-3.5 py-2 text-xs">
          <span className="font-display font-semibold text-white truncate max-w-[95px] sm:max-w-none">
            {creature.name}
          </span>
          <span className="text-[#4B6185]">·</span>
          <span className="font-mono-tabular text-[#8CA3C7]">
            {copy.score}: <strong className="text-white text-sm">{score}</strong>
          </span>
          <span className="font-mono-tabular text-[#8CA3C7] hidden sm:inline">
            {copy.best}: <strong className="text-[#75C9FF]">{Math.max(bestScore, score)}</strong>
          </span>
        </div>

        <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={onToggleSound}
            aria-label={copy.sfx}
            className={`w-10 h-10 rounded-xl border flex items-center justify-center cursor-pointer transition-colors ${
              soundEnabled
                ? 'bg-[#080F1B]/85 border-white/15 text-[#75C9FF]'
                : 'bg-[#080F1B]/85 border-white/10 text-[#6B82A6]'
            }`}
          >
            {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={onToggleMusic}
            aria-label={copy.music}
            className={`w-10 h-10 rounded-xl backdrop-blur-md border flex items-center justify-center cursor-pointer transition-colors ${
              musicEnabled
                ? 'bg-[#080F1B]/75 border-[#38AFFF]/40 text-[#38AFFF]'
                : 'bg-[#080F1B]/75 border-white/10 text-[#6B82A6]'
            }`}
          >
            <Music className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() =>
              setPhase((curr) => (curr === 'PAUSED' ? 'PLAYING' : curr === 'PLAYING' || curr === 'READY' ? 'PAUSED' : curr))
            }
            className="h-10 px-3.5 rounded-xl bg-[#080F1B]/80 backdrop-blur-md border border-white/15 hover:border-[#38AFFF]/50 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Menu className="w-4 h-4 text-[#75C9FF]" />
            <span className="hidden sm:inline">{copy.menu}</span>
          </button>

          <button
            type="button"
            onClick={onExit}
            aria-label={copy.close}
            className="w-10 h-10 rounded-xl bg-[#080F1B]/80 backdrop-blur-md border border-white/15 hover:border-red-400/50 text-white hover:text-red-300 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Ready Tap Overlay */}
      {phase === 'READY' && (
        <div
          onClick={flap}
          className="absolute inset-0 z-10 bg-[#050B16]/45 flex items-center justify-center p-4 cursor-pointer"
        >
          <div className="rounded-3xl bg-[#0E1828]/95 border border-white/12 px-7 py-6 text-center space-y-3 max-w-xs shadow-2xl">
            <div className="mx-auto w-12 h-12 rounded-2xl bg-[#38AFFF]/20 flex items-center justify-center text-[#75C9FF]">
              <Play className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h3 className="font-display text-xl font-bold text-white">{copy.tapToFly}</h3>
              <p className="text-xs text-[#8CA3C7]">{copy.tapToFlyHint}</p>
            </div>
          </div>
        </div>
      )}

      {/* In-Game Menu / Pause Overlay */}
      {phase === 'PAUSED' && (
        <div className="absolute inset-0 z-30 bg-[#040914]/82 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-3xl bg-[#0E1828] border border-white/12 p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-bold text-white">{copy.paused}</h2>
              <button
                type="button"
                onClick={() => setPhase('PLAYING')}
                aria-label={copy.close}
                className="w-9 h-9 rounded-full bg-white/10 text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => setPhase('PLAYING')}
                className="w-full min-h-[46px] rounded-2xl bg-[#38AFFF] hover:bg-[#58BDFF] text-[#04101E] font-display font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <Play className="w-4 h-4" />
                <span>{copy.resume}</span>
              </button>

              <button
                type="button"
                onClick={() => resetWorld(true)}
                className="w-full min-h-[44px] rounded-2xl bg-[#15253E] hover:bg-[#1D3354] text-white text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4 text-[#75C9FF]" />
                <span>{copy.restart}</span>
              </button>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={onToggleSound}
                  className="min-h-[44px] rounded-2xl bg-[#121F33] border border-white/[0.08] text-xs font-semibold text-white flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {soundEnabled ? (
                    <Volume2 className="w-4 h-4 text-[#38AFFF]" />
                  ) : (
                    <VolumeX className="w-4 h-4 text-[#6B82A6]" />
                  )}
                  <span>
                    {copy.sfx}: {soundEnabled ? copy.on : copy.off}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={onToggleMusic}
                  className="min-h-[44px] rounded-2xl bg-[#121F33] border border-white/[0.08] text-xs font-semibold text-white flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Music className={`w-4 h-4 ${musicEnabled ? 'text-[#38AFFF]' : 'text-[#6B82A6]'}`} />
                  <span>
                    {copy.music}: {musicEnabled ? copy.on : copy.off}
                  </span>
                </button>
              </div>

              <button
                type="button"
                onClick={onExit}
                className="w-full min-h-[44px] rounded-2xl bg-[#121F33] hover:bg-[#192B45] border border-white/[0.08] text-xs font-semibold text-[#A3B9DB] flex items-center justify-center gap-2 cursor-pointer"
              >
                <Users className="w-4 h-4 text-[#75C9FF]" />
                <span>{copy.changeHero}</span>
              </button>

              <button
                type="button"
                onClick={onExit}
                className="w-full min-h-[44px] rounded-2xl bg-red-500/15 hover:bg-red-500/25 text-red-300 text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
              >
                <X className="w-4 h-4" />
                <span>{copy.exitGame}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Game Over Overlay */}
      {phase === 'GAMEOVER' && (
        <div className="absolute inset-0 z-30 bg-[#050B16]/85 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-3xl bg-[#101B2B] border border-white/10 p-6 text-center space-y-4 shadow-2xl">
            <div className="mx-auto w-12 h-12 rounded-2xl bg-[#38AFFF]/20 flex items-center justify-center text-[#75C9FF]">
              <Trophy className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <div className="text-xs font-semibold uppercase tracking-wider text-[#75C9FF]">
                {copy.flightComplete}
              </div>
              <h2 className="font-display text-3xl font-bold text-white">
                {score} {copy.pts}
              </h2>
              <div className="text-xs text-[#8CA3C7]">
                {copy.best}: <span className="text-white font-semibold">{Math.max(bestScore, score)}</span>
              </div>
              {bonusClaimedCount > 0 && (
                <div className="text-xs text-emerald-300 inline-flex items-center justify-center gap-1 pt-1">
                  <span>
                    {copy.arcadeBonus}: +{formatUsdt(bonusClaimedCount * 0.5)}
                  </span>
                  <UsdtIcon size={12} />
                  <span>USDT</span>
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={onExit}
                className="min-h-[46px] rounded-xl bg-[#162742] hover:bg-[#1E3356] text-white text-xs font-semibold cursor-pointer"
              >
                {copy.changeHero}
              </button>
              <button
                type="button"
                onClick={() => resetWorld(true)}
                className="min-h-[46px] rounded-xl bg-[#38AFFF] hover:bg-[#58BDFF] text-[#04101E] font-display font-bold text-xs cursor-pointer"
              >
                {copy.playAgain}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
