import { useState, useCallback } from 'react';
import { loadSoundPreference, saveSoundPreference, type SoundTheme } from '@/core/storage/progressStorage';
import {
  playKeySound,
  playErrorSound,
  playSuccessSound,
  playBalloonPopSound,
  playShurikenThrowSound,
  playBubblePopSound,
  playBubbleEscapeSound,
  playRainDropSound,
  playWhackHitSound,
  playGardenBloomSound,
  playRhythmNoteSound,
  playCatBoostSound,
  playParrotToneSound,
  playLaserShotSound,
  playAsteroidBoomSound,
  playRainKeyTapSound,
  playRainSplashSound,
} from '@/core/engine/soundEngine';

export function useSound() {
  const [soundTheme, setSoundTheme] = useState<SoundTheme>(loadSoundPreference);

  const changeSoundTheme = useCallback((theme: SoundTheme) => {
    setSoundTheme(theme);
    saveSoundPreference(theme);
    if (theme !== 'off') {
      playKeySound(theme);
    }
  }, []);

  const triggerKeySound = useCallback(() => {
    playKeySound(soundTheme);
  }, [soundTheme]);

  const triggerErrorSound = useCallback(() => {
    if (soundTheme !== 'off') {
      playErrorSound();
    }
  }, [soundTheme]);

  const triggerSuccessSound = useCallback(() => {
    if (soundTheme !== 'off') {
      playSuccessSound();
    }
  }, [soundTheme]);

  const triggerBalloonPopSound = useCallback(() => {
    if (soundTheme !== 'off') {
      playBalloonPopSound();
    }
  }, [soundTheme]);

  const triggerShurikenThrowSound = useCallback(() => {
    if (soundTheme !== 'off') {
      playShurikenThrowSound();
    }
  }, [soundTheme]);

  const triggerBubblePopSound = useCallback(
    (combo = 1) => {
      if (soundTheme !== 'off') {
        playBubblePopSound(combo);
      }
    },
    [soundTheme]
  );

  const triggerBubbleEscapeSound = useCallback(() => {
    if (soundTheme !== 'off') {
      playBubbleEscapeSound();
    }
  }, [soundTheme]);

  const triggerRainDropSound = useCallback(
    (combo = 1) => {
      if (soundTheme !== 'off') {
        playRainDropSound(combo);
      }
    },
    [soundTheme]
  );

  const triggerWhackHitSound = useCallback(() => {
    if (soundTheme !== 'off') {
      playWhackHitSound();
    }
  }, [soundTheme]);

  const triggerGardenBloomSound = useCallback(
    (combo = 1) => {
      if (soundTheme !== 'off') {
        playGardenBloomSound(combo);
      }
    },
    [soundTheme]
  );

  const triggerRhythmNoteSound = useCallback(
    (laneIndex = 0) => {
      if (soundTheme !== 'off') {
        playRhythmNoteSound(laneIndex);
      }
    },
    [soundTheme]
  );

  const triggerCatBoostSound = useCallback(
    (combo = 1) => {
      if (soundTheme !== 'off') {
        playCatBoostSound(combo);
      }
    },
    [soundTheme]
  );

  const triggerParrotToneSound = useCallback(
    (char: string) => {
      if (soundTheme !== 'off') {
        playParrotToneSound(char);
      }
    },
    [soundTheme]
  );

  const triggerLaserShotSound = useCallback(() => {
    if (soundTheme !== 'off') {
      playLaserShotSound();
    }
  }, [soundTheme]);

  const triggerAsteroidBoomSound = useCallback(() => {
    if (soundTheme !== 'off') {
      playAsteroidBoomSound();
    }
  }, [soundTheme]);

  const triggerRainKeyTapSound = useCallback(
    (combo = 1) => {
      if (soundTheme !== 'off') {
        playRainKeyTapSound(combo);
      }
    },
    [soundTheme]
  );

  const triggerRainSplashSound = useCallback(() => {
    if (soundTheme !== 'off') {
      playRainSplashSound();
    }
  }, [soundTheme]);

  return {
    soundTheme,
    changeSoundTheme,
    triggerKeySound,
    triggerErrorSound,
    triggerSuccessSound,
    triggerBalloonPopSound,
    triggerShurikenThrowSound,
    triggerBubblePopSound,
    triggerBubbleEscapeSound,
    triggerRainDropSound,
    triggerWhackHitSound,
    triggerGardenBloomSound,
    triggerRhythmNoteSound,
    triggerCatBoostSound,
    triggerParrotToneSound,
    triggerLaserShotSound,
    triggerAsteroidBoomSound,
    triggerRainKeyTapSound,
    triggerRainSplashSound,
  };
}
