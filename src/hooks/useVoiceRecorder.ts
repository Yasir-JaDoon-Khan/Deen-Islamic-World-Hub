import { useCallback, useEffect, useRef, useState } from 'react';

export type MicMode = 'recorder' | 'browser';
export type MicPermissionState = 'prompt' | 'granted' | 'denied' | 'unsupported' | 'unknown';

export interface MicDevice {
  deviceId: string;
  label: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: { transcript: string };
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

const STORAGE_DEVICE_KEY = 'speakfluent_mic_device_id';
const STORAGE_MODE_KEY = 'speakfluent_mic_mode';

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

function getPreferredMimeType(): string {
  if (typeof MediaRecorder === 'undefined') return '';
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/mp4',
    'audio/ogg;codecs=opus',
    'audio/ogg',
  ];
  for (const type of candidates) {
    try {
      if (MediaRecorder.isTypeSupported(type)) return type;
    } catch {
      // Ignore browser quirks while probing MIME types.
    }
  }
  return '';
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const base64 = result.includes(',') ? result.split(',')[1] : result;
      resolve(base64);
    };
    reader.onerror = () => reject(new Error('Could not read recorded audio.'));
    reader.readAsDataURL(blob);
  });
}

function loadStored(key: string): string {
  try {
    return window.localStorage.getItem(key) || '';
  } catch {
    return '';
  }
}

function saveStored(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Ignore storage quota or private-mode restrictions.
  }
}

function describeMicError(err: unknown): string {
  const name = err instanceof Error ? err.name : '';
  if (name === 'NotAllowedError' || name === 'PermissionDeniedError' || name === 'SecurityError') {
    return 'Microphone access is blocked. Allow microphone permission in your browser settings, or upload a voice clip.';
  }
  if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
    return 'No microphone was found on this device. Connect a headset or mic, then click Refresh.';
  }
  if (name === 'NotReadableError' || name === 'TrackStartError') {
    return 'Your microphone is busy in another app or tab. Close it and try again.';
  }
  if (name === 'OverconstrainedError') {
    return 'Selected microphone is unavailable. Switching to your default microphone.';
  }
  return 'Could not start your microphone. Check device permissions, switch Mic Mode, or upload a voice clip.';
}

async function openAudioStream(
  deviceId: string
): Promise<{ stream: MediaStream; fellBackToDefault: boolean }> {
  const audioBase: MediaTrackConstraints = {
    echoCancellation: true,
    noiseSuppression: true,
    autoGainControl: true,
  };
  if (deviceId) {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { ...audioBase, deviceId: { exact: deviceId } },
      });
      return { stream, fellBackToDefault: false };
    } catch (err) {
      const name = err instanceof Error ? err.name : '';
      if (name === 'OverconstrainedError' || name === 'NotFoundError') {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: audioBase });
        return { stream, fellBackToDefault: true };
      }
      throw err;
    }
  }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: audioBase });
    return { stream, fellBackToDefault: false };
  } catch (err) {
    const name = err instanceof Error ? err.name : '';
    if (name === 'OverconstrainedError' || name === 'TypeError') {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      return { stream, fellBackToDefault: false };
    }
    throw err;
  }
}

export interface UseVoiceRecorderReturn {
  isRecording: boolean;
  isTranscribing: boolean;
  recordingSeconds: number;
  error: string | null;
  clearError: () => void;
  startRecording: () => Promise<void>;
  stopRecordingAndTranscribe: () => Promise<string | null>;
  transcribeAudioFile: (file: File) => Promise<string | null>;
  // Microphone options & diagnostics
  devices: MicDevice[];
  selectedDeviceId: string;
  setSelectedDeviceId: (id: string) => void;
  micMode: MicMode;
  setMicMode: (mode: MicMode) => void;
  browserSpeechSupported: boolean;
  permissionState: MicPermissionState;
  inputLevel: number;
  liveTranscript: string;
  refreshDevices: () => Promise<void>;
  enableMicrophone: () => Promise<boolean>;
  isTestingMic: boolean;
  micTestPassed: boolean;
  testMicrophone: () => Promise<void>;
  stopMicTest: () => void;
}

export function useVoiceRecorder(): UseVoiceRecorderReturn {
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const [devices, setDevices] = useState<MicDevice[]>([]);
  const [selectedDeviceId, setSelectedDeviceIdState] = useState<string>(() =>
    loadStored(STORAGE_DEVICE_KEY)
  );
  const [browserSpeechSupported] = useState<boolean>(() => Boolean(getSpeechRecognitionCtor()));
  const [micMode, setMicModeState] = useState<MicMode>(() => {
    const saved = loadStored(STORAGE_MODE_KEY);
    if (saved === 'browser' && getSpeechRecognitionCtor()) return 'browser';
    return 'recorder';
  });
  const [permissionState, setPermissionState] = useState<MicPermissionState>('unknown');
  const [inputLevel, setInputLevel] = useState(0);
  const [liveTranscript, setLiveTranscript] = useState('');
  const [isTestingMic, setIsTestingMic] = useState(false);
  const [micTestPassed, setMicTestPassed] = useState(false);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const finalTranscriptRef = useRef('');
  const interimTranscriptRef = useRef('');
  const activeModeRef = useRef<MicMode>('recorder');
  const testStreamRef = useRef<MediaStream | null>(null);
  const testCtxRef = useRef<AudioContext | null>(null);
  const testRafRef = useRef<number | null>(null);
  const testTimeoutRef = useRef<number | null>(null);
  const startAttemptRef = useRef(0);
  const mountedRef = useRef(true);

  const setSelectedDeviceId = useCallback((id: string) => {
    setSelectedDeviceIdState(id);
    saveStored(STORAGE_DEVICE_KEY, id);
  }, []);

  const setMicMode = useCallback((mode: MicMode) => {
    setMicModeState(mode);
    saveStored(STORAGE_MODE_KEY, mode);
    setError(null);
  }, []);

  const refreshDevices = useCallback(async () => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices) return;
    try {
      const list = await navigator.mediaDevices.enumerateDevices();
      const audioInputs = list
        .filter((d) => d.kind === 'audioinput')
        .map((d, idx) => ({
          deviceId: d.deviceId,
          label: d.label || `Microphone ${idx + 1}`,
        }));
      setDevices(audioInputs);
    } catch {
      // Ignore device enumeration errors in restricted environments.
    }
  }, []);

  useEffect(() => {
    void refreshDevices();

    if (navigator.permissions?.query) {
      navigator.permissions
        .query({ name: 'microphone' as PermissionName })
        .then((status) => {
          setPermissionState(status.state as MicPermissionState);
          status.onchange = () => setPermissionState(status.state as MicPermissionState);
        })
        .catch(() => {
          // Permissions API not supported for microphone in this browser.
        });
    } else if (!navigator.mediaDevices?.getUserMedia) {
      setPermissionState('unsupported');
    }

    const md = navigator.mediaDevices;
    const onDeviceChange = () => {
      void refreshDevices();
    };
    md?.addEventListener?.('devicechange', onDeviceChange);
    return () => {
      md?.removeEventListener?.('devicechange', onDeviceChange);
    };
  }, [refreshDevices]);

  const stopMeter = useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => undefined);
      audioCtxRef.current = null;
    }
    setInputLevel(0);
  }, []);

  const startMeter = useCallback(
    (stream: MediaStream, onLevel?: (level: number) => void, targetCtxRef?: typeof audioCtxRef, targetRafRef?: typeof rafRef) => {
      const ctxRef = targetCtxRef || audioCtxRef;
      const frameRef = targetRafRef || rafRef;
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return;
        const ctx = new AudioCtx();
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        const source = ctx.createMediaStreamSource(stream);
        source.connect(analyser);
        ctxRef.current = ctx;

        const data = new Uint8Array(analyser.frequencyBinCount);
        const tick = () => {
          analyser.getByteTimeDomainData(data);
          let sum = 0;
          for (let i = 0; i < data.length; i += 1) {
            const v = (data[i] - 128) / 128;
            sum += v * v;
          }
          const rms = Math.sqrt(sum / data.length);
          const normalized = Math.min(1, rms * 3.8);
          setInputLevel(normalized);
          onLevel?.(normalized);
          frameRef.current = window.requestAnimationFrame(tick);
        };
        tick();
      } catch {
        // Metering is decorative; recording still proceeds without it.
      }
    },
    []
  );

  const stopMicTest = useCallback(() => {
    if (testTimeoutRef.current !== null) {
      window.clearTimeout(testTimeoutRef.current);
      testTimeoutRef.current = null;
    }
    if (testRafRef.current !== null) {
      window.cancelAnimationFrame(testRafRef.current);
      testRafRef.current = null;
    }
    if (testCtxRef.current) {
      testCtxRef.current.close().catch(() => undefined);
      testCtxRef.current = null;
    }
    if (testStreamRef.current) {
      testStreamRef.current.getTracks().forEach((t) => t.stop());
      testStreamRef.current = null;
    }
    setIsTestingMic(false);
    setInputLevel(0);
  }, []);

  const cleanupRecording = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    stopMeter();
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    mediaRecorderRef.current = null;
    if (recognitionRef.current) {
      try {
        recognitionRef.current.onend = null;
        recognitionRef.current.onresult = null;
        recognitionRef.current.onerror = null;
        recognitionRef.current.abort();
      } catch {
        // Ignore cleanup abort errors.
      }
      recognitionRef.current = null;
    }
  }, [stopMeter]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      startAttemptRef.current += 1;
      stopMicTest();
      cleanupRecording();
    };
  }, [cleanupRecording, stopMicTest]);

  const testMicrophone = useCallback(async () => {
    setError(null);
    setMicTestPassed(false);
    stopMicTest();

    if (typeof navigator.mediaDevices?.getUserMedia !== 'function') {
      setPermissionState('unsupported');
      setError('Microphone recording is not supported in this browser.');
      return;
    }

    try {
      const { stream, fellBackToDefault } = await openAudioStream(selectedDeviceId);
      if (!mountedRef.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      if (fellBackToDefault) setSelectedDeviceId('');
      setPermissionState('granted');
      await refreshDevices();
      testStreamRef.current = stream;
      setIsTestingMic(true);

      startMeter(
        stream,
        (level) => {
          if (level > 0.08) setMicTestPassed(true);
        },
        testCtxRef,
        testRafRef
      );

      testTimeoutRef.current = window.setTimeout(() => {
        stopMicTest();
      }, 6000);
    } catch (err) {
      const name = err instanceof Error ? err.name : '';
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError' || name === 'SecurityError') {
        setPermissionState('denied');
      }
      setError(describeMicError(err));
      stopMicTest();
    }
  }, [refreshDevices, selectedDeviceId, setSelectedDeviceId, startMeter, stopMicTest]);

  const enableMicrophone = useCallback(async (): Promise<boolean> => {
    setError(null);
    if (typeof navigator.mediaDevices?.getUserMedia !== 'function') {
      setPermissionState('unsupported');
      setError('Microphone recording is not supported in this browser.');
      return false;
    }
    try {
      const { stream, fellBackToDefault } = await openAudioStream(selectedDeviceId);
      if (fellBackToDefault) setSelectedDeviceId('');
      setPermissionState('granted');
      await refreshDevices();
      stream.getTracks().forEach((t) => t.stop());
      return true;
    } catch (err) {
      const name = err instanceof Error ? err.name : '';
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError' || name === 'SecurityError') {
        setPermissionState('denied');
      }
      setError(describeMicError(err));
      return false;
    }
  }, [refreshDevices, selectedDeviceId, setSelectedDeviceId]);

  const sendAudioForTranscription = useCallback(async (blob: Blob): Promise<string | null> => {
    if (blob.size < 450) {
      setError('Recording was too short. Speak clearly for at least one second.');
      return null;
    }
    setIsTranscribing(true);
    setError(null);
    try {
      const audioBase64 = await blobToBase64(blob);
      const response = await fetch('/api/english/transcribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          audioBase64,
          mimeType: blob.type || 'audio/webm',
        }),
      });
      const data = (await response.json()) as { transcript?: string; error?: string };
      if (!response.ok) {
        throw new Error(data.error || 'Could not transcribe audio.');
      }
      const text = (data.transcript || '').trim();
      if (!text) {
        setError('We could not hear any English words clearly. Try speaking closer to your mic.');
        return null;
      }
      return text;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Audio transcription failed.');
      return null;
    } finally {
      setIsTranscribing(false);
    }
  }, []);

  const transcribeAudioFile = useCallback(
    async (file: File): Promise<string | null> => {
      setError(null);
      if (file.size > 7 * 1024 * 1024) {
        setError('Audio clip is too large. Please keep voice clips under 7 MB.');
        return null;
      }
      return sendAudioForTranscription(file);
    },
    [sendAudioForTranscription]
  );

  const startRecording = useCallback(async () => {
    setError(null);
    setLiveTranscript('');
    stopMicTest();
    finalTranscriptRef.current = '';
    interimTranscriptRef.current = '';

    const attemptId = ++startAttemptRef.current;

    // Browser live speech-to-text mode
    if (micMode === 'browser') {
      const Ctor = getSpeechRecognitionCtor();
      if (!Ctor) {
        setError('Live Browser Mic is not supported here. Switch to AI Recorder in Mic options.');
        return;
      }
      try {
        // Do NOT hold an open getUserMedia stream simultaneously with SpeechRecognition
        // (Android Chrome locks the mic exclusively and triggers audio-capture errors).
        const recognition = new Ctor();
        recognition.lang = 'en-US';
        recognition.continuous = true;
        recognition.interimResults = true;

        recognition.onresult = (event) => {
          let interim = '';
          for (let i = event.resultIndex; i < event.results.length; i += 1) {
            const res = event.results[i];
            if (res.isFinal) {
              finalTranscriptRef.current += `${res[0].transcript} `;
            } else {
              interim += res[0].transcript;
            }
          }
          interimTranscriptRef.current = interim;
          setLiveTranscript(`${finalTranscriptRef.current}${interim}`.trim());
        };

        recognition.onerror = (event) => {
          if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
            setPermissionState('denied');
            setError('Microphone permission was blocked. Tap Enable Mic or allow it in browser settings.');
          } else if (event.error !== 'no-speech' && event.error !== 'aborted') {
            setError('Live speech recognition hit an issue. Switch to AI Recorder in Mic options.');
          }
        };

        recognitionRef.current = recognition;
        activeModeRef.current = 'browser';
        recognition.start();
        setIsRecording(true);
        setRecordingSeconds(0);
        timerRef.current = window.setInterval(() => {
          setRecordingSeconds((s) => s + 1);
        }, 1000);
      } catch (err) {
        cleanupRecording();
        setError(describeMicError(err));
      }
      return;
    }

    // Standard HD AI Recorder mode (MediaRecorder -> Gemini transcription)
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setPermissionState('unsupported');
      setError('Microphone recording is not supported in this browser. You can upload a voice clip or type below.');
      return;
    }
    if (typeof MediaRecorder === 'undefined') {
      setError('Audio recording is unavailable here. Try Live Speech mode in Mic options, or type below.');
      return;
    }

    try {
      const { stream, fellBackToDefault } = await openAudioStream(selectedDeviceId);
      if (!mountedRef.current || startAttemptRef.current !== attemptId) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      if (fellBackToDefault) setSelectedDeviceId('');
      setPermissionState('granted');
      await refreshDevices();
      streamRef.current = stream;
      chunksRef.current = [];

      const mimeType = getPreferredMimeType();
      let recorder: MediaRecorder;
      try {
        recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      } catch {
        recorder = new MediaRecorder(stream);
      }

      recorder.ondataavailable = (event: BlobEvent) => {
        if (event.data && event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      mediaRecorderRef.current = recorder;
      activeModeRef.current = 'recorder';
      recorder.start(250);
      startMeter(stream);
      setIsRecording(true);
      setRecordingSeconds(0);
      timerRef.current = window.setInterval(() => {
        setRecordingSeconds((s) => s + 1);
      }, 1000);
    } catch (err) {
      cleanupRecording();
      const name = err instanceof Error ? err.name : '';
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError' || name === 'SecurityError') {
        setPermissionState('denied');
      }
      setError(describeMicError(err));
    }
  }, [cleanupRecording, micMode, refreshDevices, selectedDeviceId, setSelectedDeviceId, startMeter, stopMicTest]);

  const stopRecordingAndTranscribe = useCallback(async (): Promise<string | null> => {
    if (activeModeRef.current === 'browser') {
      const recognition = recognitionRef.current;
      if (!recognition) {
        cleanupRecording();
        setIsRecording(false);
        return null;
      }

      await new Promise<void>((resolve) => {
        let settled = false;
        const done = () => {
          if (settled) return;
          settled = true;
          resolve();
        };
        recognition.onend = done;
        window.setTimeout(done, 450);
        try {
          recognition.stop();
        } catch {
          done();
        }
      });

      const text = `${finalTranscriptRef.current}${interimTranscriptRef.current}`.trim();
      cleanupRecording();
      setIsRecording(false);
      setLiveTranscript('');

      if (!text) {
        setError('We could not hear any English words clearly. Try speaking closer to your mic.');
        return null;
      }
      return text;
    }

    const recorder = mediaRecorderRef.current;
    if (!recorder || recorder.state === 'inactive') {
      cleanupRecording();
      setIsRecording(false);
      return null;
    }

    const blob = await new Promise<Blob>((resolve) => {
      recorder.onstop = () => {
        const mime = recorder.mimeType || 'audio/webm';
        resolve(new Blob(chunksRef.current, { type: mime }));
      };
      try {
        recorder.requestData();
      } catch {
        // Some browsers disallow requestData right before stop.
      }
      recorder.stop();
    });

    cleanupRecording();
    setIsRecording(false);
    setLiveTranscript('');

    return sendAudioForTranscription(blob);
  }, [cleanupRecording, sendAudioForTranscription]);

  return {
    isRecording,
    isTranscribing,
    recordingSeconds,
    error,
    clearError: () => setError(null),
    startRecording,
    stopRecordingAndTranscribe,
    transcribeAudioFile,
    devices,
    selectedDeviceId,
    setSelectedDeviceId,
    micMode,
    setMicMode,
    browserSpeechSupported,
    permissionState,
    inputLevel,
    liveTranscript,
    refreshDevices,
    enableMicrophone,
    isTestingMic,
    micTestPassed,
    testMicrophone,
    stopMicTest,
  };
}
