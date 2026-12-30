import React, { useEffect, useRef, useState } from 'react';
import { Pause, Play, Volume2 } from 'lucide-react';

export type ReciterId =
  | 'sd.sudais'
  | 'sd.dosari'
  | 'sd.maher'
  | 'sd.shuraim'
  | 'ar.alafasy'
  | 'sd.ghamdi'
  | 'sd.qatami'
  | 'ar.abdulbasitmurattal';

export const RECITERS: Array<{ id: ReciterId; label: string; shortLabel: string; note: string }> = [
  { id: 'sd.sudais', label: 'Sheikh As-Sudais (Imam-e-Kaaba)', shortLabel: 'Sudais', note: 'Masjid al-Haram' },
  { id: 'sd.dosari', label: 'Yasser Al-Dosari (Imam-e-Kaaba)', shortLabel: 'Al-Dosari', note: 'Masjid al-Haram' },
  { id: 'sd.maher', label: 'Sheikh Al-Muaiqly (Imam-e-Kaaba)', shortLabel: 'Al-Muaiqly', note: 'Masjid al-Haram' },
  { id: 'sd.shuraim', label: 'Sheikh Al-Shuraim (Imam-e-Kaaba)', shortLabel: 'Shuraim', note: 'Masjid al-Haram' },
  { id: 'ar.alafasy', label: 'Mishary Rashid Alafasy', shortLabel: 'Alafasy', note: 'Kuwait' },
  { id: 'sd.ghamdi', label: 'Saad Al-Ghamdi', shortLabel: 'Al-Ghamdi', note: 'Saudi Arabia' },
  { id: 'sd.qatami', label: 'Nasser Al-Qatami', shortLabel: 'Al-Qatami', note: 'Saudi Arabia' },
  { id: 'ar.abdulbasitmurattal', label: 'Abdul Basit', shortLabel: 'Abdul Basit', note: 'Egypt' },
];

export function getSurahAudioUrl(surahNumber: number, reciter: ReciterId = 'sd.sudais'): string {
  const padded = String(surahNumber).padStart(3, '0');
  if (reciter === 'sd.sudais') return `https://cdn.mp3quran.net/audio/abdulrahman-sudais/r1/${padded}.mp3`;
  if (reciter === 'sd.dosari') return `https://cdn.mp3quran.net/audio/yasser-dosari/r1/${padded}.mp3`;
  if (reciter === 'sd.maher') return `https://cdn.mp3quran.net/audio/maher-muaiqly/r1/${padded}.mp3`;
  if (reciter === 'sd.shuraim') return `https://cdn.mp3quran.net/audio/saud-shuraim/r1/${padded}.mp3`;
  if (reciter === 'ar.alafasy') return `https://cdn.mp3quran.net/audio/mishary-alafasy/r1/${padded}.mp3`;
  if (reciter === 'sd.ghamdi') return `https://cdn.mp3quran.net/audio/saad-ghamdi/r1/${padded}.mp3`;
  if (reciter === 'sd.qatami') return `https://cdn.mp3quran.net/audio/nasser-qatami/r1/${padded}.mp3`;
  return `https://cdn.islamic.network/quran/audio-surah/128/${reciter}/${surahNumber}.mp3`;
}

export function getAyatulKursiAudioUrl(reciter: ReciterId = 'sd.sudais'): string {
  if (reciter === 'sd.sudais') {
    return 'https://everyayah.com/data/Abdurrahmaan_As-Sudais_192kbps/002255.mp3';
  }
  if (reciter === 'sd.shuraim') {
    return 'https://everyayah.com/data/Saood_ash-Shuraym_128kbps/002255.mp3';
  }
  if (reciter === 'sd.maher') {
    return 'https://everyayah.com/data/Maher_AlMuaiqly_64kbps/002255.mp3';
  }
  return 'https://cdn.islamic.network/quran/audio/128/ar.alafasy/262.mp3';
}

export function getBismillahAudioUrl(reciter: ReciterId = 'sd.sudais'): string {
  if (reciter === 'sd.sudais') {
    return 'https://everyayah.com/data/Abdurrahmaan_As-Sudais_192kbps/001001.mp3';
  }
  if (reciter === 'sd.dosari') {
    return 'https://everyayah.com/data/Yasser_Ad-Dussary_128kbps/001001.mp3';
  }
  if (reciter === 'sd.maher') {
    return 'https://everyayah.com/data/Maher_AlMuaiqly_64kbps/001001.mp3';
  }
  if (reciter === 'sd.shuraim') {
    return 'https://everyayah.com/data/Saood_ash-Shuraym_128kbps/001001.mp3';
  }
  if (reciter === 'ar.alafasy') {
    return 'https://everyayah.com/data/Alafasy_128kbps/001001.mp3';
  }
  if (reciter === 'sd.ghamdi') {
    return 'https://everyayah.com/data/Ghamadi_40kbps/001001.mp3';
  }
  if (reciter === 'sd.qatami') {
    return 'https://everyayah.com/data/Nasser_Alqatami_128kbps/001001.mp3';
  }
  return 'https://everyayah.com/data/Abdul_Basit_Murattal_192kbps/001001.mp3';
}

function formatClock(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

interface SurahAudioButtonProps {
  surahNumber: number;
  label: string;
  reciter: ReciterId;
  activeSurah: number | null;
  onActivate: (surahNumber: number | null) => void;
}

export const SurahAudioButton: React.FC<SurahAudioButtonProps> = ({
  surahNumber,
  label,
  reciter,
  activeSurah,
  onActivate,
}) => {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [loading, setLoading] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const isActive = activeSurah === surahNumber;
  const audioUrl = getSurahAudioUrl(surahNumber, reciter);

  useEffect(() => {
    let cancelled = false;
    const audio = audioRef.current;
    if (!audio) return;

    if (audio.getAttribute('src') !== audioUrl) {
      audio.src = audioUrl;
      audio.load();
      setCurrentTime(0);
      setDuration(0);
    }

    if (!isActive) {
      audio.pause();
      setLoading(false);
      return;
    }

    setError(null);
    setLoading(true);
    audio
      .play()
      .then(() => {
        if (!cancelled) setLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        const name = err instanceof Error ? err.name : '';
        if (name === 'AbortError') return;
        setLoading(false);
        setError('Audio unavailable right now.');
        onActivate(null);
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isActive, audioUrl]);

  const handleToggle = () => {
    if (isActive) {
      onActivate(null);
    } else {
      onActivate(surahNumber);
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const nextTime = Number(e.target.value);
    if (audioRef.current && Number.isFinite(nextTime)) {
      audioRef.current.currentTime = nextTime;
      setCurrentTime(nextTime);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-3 pt-1">
      <audio
        ref={audioRef}
        src={audioUrl}
        preload="none"
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 0)}
        onWaiting={() => setLoading(true)}
        onPlaying={() => setLoading(false)}
        onEnded={() => {
          setCurrentTime(0);
          onActivate(null);
        }}
        onError={() => {
          setLoading(false);
          if (isActive) {
            setError('Could not stream audio.');
            onActivate(null);
          }
        }}
      />

      <button
        type="button"
        onClick={handleToggle}
        className={`min-h-[38px] px-3.5 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 ${
          isActive
            ? 'bg-[#0F5149] dark:bg-[#5FA89A] text-white dark:text-[#0D1412]'
            : 'bg-[#E7F0EE] dark:bg-[#5FA89A]/15 text-[#0F5149] dark:text-[#74B8AB] hover:bg-[#D7E6E2] dark:hover:bg-[#5FA89A]/25'
        }`}
      >
        {isActive ? <Pause className="w-3.5 h-3.5 fill-current" /> : <Play className="w-3.5 h-3.5 fill-current" />}
        {loading && isActive ? 'Loading…' : isActive ? 'Pause audio' : `Listen · ${label}`}
      </button>

      {isActive && (
        <div className="flex items-center gap-2.5 flex-1 min-w-[180px] max-w-xs">
          <Volume2 className="w-3.5 h-3.5 text-[#0F5149] dark:text-[#74B8AB] shrink-0" />
          <input
            type="range"
            min={0}
            max={duration || 100}
            step={0.5}
            value={currentTime}
            onChange={handleSeek}
            aria-label={`Seek ${label}`}
            className="flex-1 accent-[#0F5149] dark:accent-[#5FA89A] h-1.5 cursor-pointer"
          />
          <span className="font-mono-num text-[11px] text-[#56635F] dark:text-[#98A6A1] tabular-nums shrink-0">
            {formatClock(currentTime)}
            {duration > 0 ? ` / ${formatClock(duration)}` : ''}
          </span>
        </div>
      )}

      {error && <span className="text-xs text-[#991B1B] dark:text-[#FCA5A5]">{error}</span>}
    </div>
  );
};
