import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Check, FastForward } from 'lucide-react';
import { AppLanguage, CreatureDefinition, EggDefinition, GiftBackdropPattern } from '../types/incubator';
import { Hatch3DCanvas, HatchPhase } from './Hatch3DCanvas';
import { HatchMicroCue } from '../three/hatch/eggHatchController';
import { GiftBackdrop, getOwnedCreatureBackdrop } from './GiftBackdrop';
import { GiftTraitsRow } from './GiftTraitsRow';
import { UsdtIcon } from './UsdtBadge';
import { formatUsdt, getRarityColor } from '../services/storage';
import { getRarityLabel, useCopy } from '../services/i18n';
import {
  playCreatureSound,
  playHatchMicroCue,
  playHatchSoundStage,
} from '../services/sound';
import { hapticImpact, hapticNotification } from '../services/telegram';
import { getRarityVisualConfig } from '../three/hatch/rarityEffects';

interface HatchCinematicModalProps {
  language?: AppLanguage;
  egg: EggDefinition;
  creature: CreatureDefinition;
  serialNumber: number;
  backdropId?: string;
  patternId?: GiftBackdropPattern;
  soundEnabled: boolean;
  onKeep: () => void;
  onSell: () => void;
}

export const HatchCinematicModal: React.FC<HatchCinematicModalProps> = ({
  language = 'en',
  egg,
  creature,
  serialNumber,
  backdropId,
  patternId,
  soundEnabled,
  onKeep,
  onSell,
}) => {
  const copy = useCopy(language).hatch;
  const [phase, setPhase] = useState<HatchPhase>('reveal');
  const [skipRequested, setSkipRequested] = useState(false);
  const [decided, setDecided] = useState(false);

  const timersRef = useRef<number[]>([]);
  const soundPlayedStagesRef = useRef<Set<string>>(new Set());

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => {
    return () => clearTimers();
  }, []);

  const handleStageChange = (nextStage: HatchPhase) => {
    setPhase(nextStage);
    if (soundPlayedStagesRef.current.has(nextStage)) return;
    soundPlayedStagesRef.current.add(nextStage);

    if (nextStage === 'reveal') {
      playHatchSoundStage('vibrate', creature.rarity, soundEnabled);
      hapticImpact('soft');
    } else if (nextStage === 'charge') {
      playHatchSoundStage('crack', creature.rarity, soundEnabled);
    } else if (nextStage === 'presentation') {
      clearTimers();
      playHatchSoundStage('reveal', creature.rarity, soundEnabled);
      hapticNotification('success');
      const id = window.setTimeout(() => {
        playCreatureSound(creature, soundEnabled, language);
      }, 280);
      timersRef.current.push(id);
    }
  };

  const handleHatchCue = (cue: HatchMicroCue) => {
    playHatchMicroCue(cue, creature.rarity, soundEnabled);
    if (cue === 'crack_1' || cue === 'crack_2') {
      hapticImpact('light');
    } else if (cue === 'crack_3') {
      hapticImpact('medium');
    } else if (cue === 'rupture') {
      hapticImpact('heavy');
    } else if (cue === 'ascend') {
      hapticImpact('soft');
    }
  };

  const handleSkip = () => {
    if (phase === 'presentation' || skipRequested) return;
    clearTimers();
    hapticImpact('light');
    setSkipRequested(true);
  };

  const rarityColor = getRarityColor(creature.rarity);
  const rarityCfg = getRarityVisualConfig(creature.rarity);
  const backdrop = getOwnedCreatureBackdrop(creature, { backdropId, patternId });

  const eggName = language === 'ru' && egg.nameRu ? egg.nameRu : egg.name;
  const creatureName = language === 'ru' && creature.nameRu ? creature.nameRu : creature.name;
  const creatureSeries = language === 'ru' && creature.seriesRu ? creature.seriesRu : creature.series;

  const stageLabel =
    phase === 'reveal'
      ? copy.stageReveal
      : phase === 'charge'
      ? copy.stageCharge
      : phase === 'break'
      ? copy.stageBreak
      : phase === 'emerge'
      ? copy.stageEmerge
      : copy.youGot;

  const stageSub =
    phase === 'reveal'
      ? copy.subReveal
      : phase === 'charge'
      ? copy.subCharge
      : phase === 'break'
      ? copy.subBreak
      : copy.subEmerge;

  return (
    <div className="fixed inset-0 z-50 bg-[#04070E] overflow-hidden flex flex-col justify-between">
      {/* Minimal luxury studio atmosphere adapted per rarity */}
      {phase === 'presentation' ? (
        <GiftBackdrop
          bgStart={backdrop.bgStart}
          bgEnd={backdrop.bgEnd}
          pattern={backdrop.pattern}
          accentColor={creature.accentColor}
          className="fixed inset-0 opacity-85"
        />
      ) : (
        <div
          className="pointer-events-none fixed inset-0 transition-all duration-700"
          style={{
            background:
              phase === 'break'
                ? `radial-gradient(circle at 50% 44%, ${rarityCfg.innerGlowColor}40 0%, ${rarityCfg.auraBgStart} 36%, ${rarityCfg.auraBgEnd} 78%, #03060C 100%)`
                : `radial-gradient(circle at 50% 45%, ${rarityCfg.auraBgStart} 0%, ${rarityCfg.auraBgEnd} 66%, #03060C 100%)`,
          }}
        />
      )}

      {/* Full-Viewport 3D Hatch Stage (character elevated cleanly above bottom sheet) */}
      <div className="fixed inset-0 z-[1]">
        <Hatch3DCanvas
          eggVisual={egg.visual}
          creature={creature}
          skipRequested={skipRequested}
          onStageChange={handleStageChange}
          onHatchCue={handleHatchCue}
          onCreatureTap={() => {
            hapticImpact('light');
            playCreatureSound(creature, soundEnabled, language);
          }}
        />
      </div>

      {/* Top Safe-Area Stage Header + Skip Button */}
      <div className="relative z-10 pt-safe px-4 pt-3 flex items-start justify-between gap-3 pointer-events-none">
        <div className="w-20 shrink-0" />
        <div className="text-center space-y-0.5 flex-1 min-w-0">
          <div
            className="text-[11px] font-semibold uppercase tracking-[0.18em] truncate"
            style={{ color: phase === 'presentation' ? '#9AB2D8' : '#82CCFF' }}
          >
            {stageLabel}
          </div>
          {phase !== 'presentation' && (
            <div className="text-xs text-[#9AB2D8]/90 truncate">{eggName}</div>
          )}
        </div>
        <div className="w-20 shrink-0 flex justify-end pointer-events-auto">
          {phase !== 'presentation' && (
            <button
              type="button"
              onClick={handleSkip}
              className="min-h-[40px] px-3 rounded-xl bg-[#0D1626]/85 border border-white/14 text-xs font-medium text-[#D6E4FF] hover:text-white hover:bg-[#14223A] active:scale-[0.97] inline-flex items-center gap-1.5 cursor-pointer transition-all"
            >
              <span>{copy.skip}</span>
              <FastForward className="w-3.5 h-3.5 text-[#75C9FF]" />
            </button>
          )}
        </div>
      </div>

      {/* Compact Bottom Presentation Card (zero overlap with elevated 3D hero above) */}
      <div className="relative z-10 pb-safe px-3.5 sm:px-4 pb-3.5 sm:pb-5 w-full max-w-md mx-auto">
        {phase !== 'presentation' ? (
          <div className="pointer-events-none pb-5 text-center">
            <div className="text-xs text-[#AFC3E6]/90 font-medium">{stageSub}</div>
          </div>
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.38, ease: [0.16, 1, 0.3, 1] }}
            className="rounded-3xl bg-[#091222]/94 border border-white/12 p-3.5 sm:p-4 text-center space-y-2.5 shadow-2xl"
          >
            <div className="space-y-0.5">
              <div className="flex items-center justify-center gap-2 text-[11px] font-mono-tabular text-[#9BB2D6]">
                <span style={{ color: rarityColor }} className="font-semibold uppercase tracking-wider">
                  {getRarityLabel(creature.rarity, language)}
                </span>
                <span>·</span>
                <span>#{String(serialNumber).padStart(4, '0')}</span>
                <span>·</span>
                <span className="truncate max-w-[140px]">{creatureSeries}</span>
              </div>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-white leading-tight">
                {creatureName}
              </h2>
            </div>

            {/* Telegram Gift Collectibles Traits: Model / Backdrop / Pattern */}
            <GiftTraitsRow
              creature={creature}
              language={language}
              owned={{ backdropId, patternId }}
              compact
            />

            <div className="grid grid-cols-2 gap-2 pt-0.5">
              <button
                type="button"
                disabled={decided}
                onClick={() => {
                  if (decided) return;
                  setDecided(true);
                  hapticImpact('medium');
                  onSell();
                }}
                className="min-h-[46px] px-3 rounded-2xl bg-[#142238] hover:bg-[#1B2D4A] disabled:opacity-50 active:scale-[0.98] text-white font-display font-semibold text-xs sm:text-sm flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer transition-transform"
              >
                <span>{copy.sell} ·</span>
                <UsdtIcon size={13} />
                <span>{formatUsdt(creature.estimatedValueUsdt)}</span>
              </button>

              <button
                type="button"
                disabled={decided}
                onClick={() => {
                  if (decided) return;
                  setDecided(true);
                  hapticNotification('success');
                  onKeep();
                }}
                className="min-h-[46px] px-3 rounded-2xl bg-[#38AFFF] hover:bg-[#58BDFF] disabled:opacity-50 active:scale-[0.98] text-[#04101E] font-display font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 whitespace-nowrap shadow-[0_0_24px_rgba(56,175,255,0.35)] cursor-pointer transition-transform"
              >
                <Check className="w-4 h-4 shrink-0" />
                <span>{copy.keep}</span>
              </button>
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
};
