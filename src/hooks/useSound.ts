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
  playWhackPopUpSound,
  playGardenWaterChimeSound,
  playGardenBloomArpeggioSound,
  playGardenWoodTapSound,
  playRhythmBeatPulseSound,
  playRhythmMelodyHitSound,
  playRhythmMissBuzzSound,
  playCatBallBounceSound,
  playCatCatchSparkleSound,
  playWordBubbleCharSound,
  playParrotRoundClearSound,
  playParrotGentleMissSound,
  playSpaceLaserPewSound,
  playSpaceAsteroidBoomSound,
  playSpaceShieldHitSound,
  playMascotSqueakSound,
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

  const triggerWhackHitSound = useCallback(
    (combo = 1) => {
      if (soundTheme !== 'off') {
        playWhackHitSound(combo);
      }
    },
    [soundTheme]
  );

  const triggerWhackPopUpSound = useCallback(() => {
    if (soundTheme !== 'off') {
      playWhackPopUpSound();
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

  const triggerGardenWaterChimeSound = useCallback(
    (stage = 1, streak = 1) => {
      if (soundTheme !== 'off') {
        playGardenWaterChimeSound(stage, streak);
      }
    },
    [soundTheme]
  );

  const triggerGardenBloomArpeggioSound = useCallback(() => {
    if (soundTheme !== 'off') {
      playGardenBloomArpeggioSound();
    }
  }, [soundTheme]);

  const triggerGardenWoodTapSound = useCallback(() => {
    if (soundTheme !== 'off') {
      playGardenWoodTapSound();
    }
  }, [soundTheme]);

  const triggerRhythmBeatPulseSound = useCallback(
    (beatStep = 0) => {
      if (soundTheme !== 'off') {
        playRhythmBeatPulseSound(beatStep);
      }
    },
    [soundTheme]
  );

  const triggerRhythmMelodyHitSound = useCallback(
    (laneIndex = 0, isPerfect = true, combo = 1) => {
      if (soundTheme !== 'off') {
        playRhythmMelodyHitSound(laneIndex, isPerfect, combo);
      }
    },
    [soundTheme]
  );

  const triggerRhythmMissBuzzSound = useCallback(() => {
    if (soundTheme !== 'off') {
      playRhythmMissBuzzSound();
    }
  }, [soundTheme]);

  const triggerCatBallBounceSound = useCallback(() => {
    if (soundTheme !== 'off') {
      playCatBallBounceSound();
    }
  }, [soundTheme]);

  const triggerCatCatchSparkleSound = useCallback(
    (combo = 1) => {
      if (soundTheme !== 'off') {
        playCatCatchSparkleSound(combo);
      }
    },
    [soundTheme]
  );

  const triggerWordBubbleCharSound = useCallback(
    (combo = 1) => {
      if (soundTheme !== 'off') {
        playWordBubbleCharSound(combo);
      }
    },
    [soundTheme]
  );

  const triggerParrotRoundClearSound = useCallback(() => {
    if (soundTheme !== 'off') {
      playParrotRoundClearSound();
    }
  }, [soundTheme]);

  const triggerParrotGentleMissSound = useCallback(() => {
    if (soundTheme !== 'off') {
      playParrotGentleMissSound();
    }
  }, [soundTheme]);

  const triggerSpaceLaserPewSound = useCallback(
    (combo = 1) => {
      if (soundTheme !== 'off') {
        playSpaceLaserPewSound(combo);
      }
    },
    [soundTheme]
  );

  const triggerSpaceAsteroidBoomSound = useCallback(
    (combo = 1) => {
      if (soundTheme !== 'off') {
        playSpaceAsteroidBoomSound(combo);
      }
    },
    [soundTheme]
  );

  const triggerSpaceShieldHitSound = useCallback(() => {
    if (soundTheme !== 'off') {
      playSpaceShieldHitSound();
    }
  }, [soundTheme]);

  const triggerMascotSqueakSound = useCallback(
    (pitchOffset = 0) => {
      if (soundTheme !== 'off') {
        playMascotSqueakSound(pitchOffset);
      }
    },
    [soundTheme]
  );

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
    triggerWhackPopUpSound,
    triggerGardenWaterChimeSound,
    triggerGardenBloomArpeggioSound,
    triggerGardenWoodTapSound,
    triggerRhythmBeatPulseSound,
    triggerRhythmMelodyHitSound,
    triggerRhythmMissBuzzSound,
    triggerCatBallBounceSound,
    triggerCatCatchSparkleSound,
    triggerWordBubbleCharSound,
    triggerParrotRoundClearSound,
    triggerParrotGentleMissSound,
    triggerSpaceLaserPewSound,
    triggerSpaceAsteroidBoomSound,
    triggerSpaceShieldHitSound,
    triggerMascotSqueakSound,
  };
}
