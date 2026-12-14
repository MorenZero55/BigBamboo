import React, { useEffect, useState } from 'react';
import { CreatureDefinition, EggVisualStyle } from '../types/incubator';
import {
  getCreatureThumbKey,
  getEggThumbKey,
  renderCreatureThumbnail,
  renderEggThumbnail,
} from '../services/thumbnail3d';

interface EggThumb3DProps {
  visual: EggVisualStyle;
  alt: string;
  className?: string;
}

export const EggThumb3D: React.FC<EggThumb3DProps> = ({ visual, alt, className = 'w-20 h-20' }) => {
  const key = getEggThumbKey(visual);
  const [src, setSrc] = useState<string>('');

  useEffect(() => {
    let active = true;
    renderEggThumbnail(visual).then((url) => {
      if (active && url) setSrc(url);
    });
    return () => {
      active = false;
    };
  }, [key, visual]);

  return (
    <div className={`relative flex items-center justify-center select-none ${className}`}>
      {src ? (
        <img
          src={src}
          alt={alt}
          draggable={false}
          className="w-full h-full object-contain drop-shadow-[0_10px_18px_rgba(0,0,0,0.55)]"
        />
      ) : (
        <div
          className="w-[62%] h-[78%] rounded-full opacity-55"
          style={{
            background: `radial-gradient(circle at 35% 30%, ${visual.accentColor}, ${visual.primaryColor})`,
          }}
        />
      )}
    </div>
  );
};

interface CreatureThumb3DProps {
  creature: CreatureDefinition;
  alt?: string;
  className?: string;
}

export const CreatureThumb3D: React.FC<CreatureThumb3DProps> = ({
  creature,
  alt,
  className = 'w-20 h-20',
}) => {
  const key = getCreatureThumbKey(creature);
  const [src, setSrc] = useState<string>('');

  useEffect(() => {
    let active = true;
    renderCreatureThumbnail(creature).then((url) => {
      if (active && url) setSrc(url);
    });
    return () => {
      active = false;
    };
  }, [key, creature]);

  return (
    <div className={`relative flex items-center justify-center select-none ${className}`}>
      {src ? (
        <img
          src={src}
          alt={alt || creature.name}
          draggable={false}
          className="w-full h-full object-contain drop-shadow-[0_8px_16px_rgba(0,0,0,0.55)]"
        />
      ) : (
        <div
          className="w-[64%] h-[64%] rounded-full opacity-55"
          style={{
            background: `radial-gradient(circle at 35% 30%, ${creature.accentColor}, ${creature.primaryColor})`,
          }}
        />
      )}
    </div>
  );
};
