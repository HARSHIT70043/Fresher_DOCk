/**
 * Returns available audio input devices after permission is granted (or labeled/unlabeled list).
 */
export async function listAudioInputDevices() {
  if (!navigator?.mediaDevices?.enumerateDevices) return [];
  try {
    const devices = await navigator.mediaDevices.enumerateDevices();
    return devices
      .filter((d) => d.kind === 'audioinput')
      .map((d, idx) => ({
        deviceId: d.deviceId,
        label: d.label || `Microphone ${idx + 1}`,
      }));
  } catch {
    return [];
  }
}

/**
 * Starts native MediaRecorder capture with an optional live level callback (0-100) via AnalyserNode.
 * Returns { stop(): Promise<{ blob, filename } | null>, cancel(): void }.
 */
export async function startMicRecorder({ deviceId = '', onLevel = null } = {}) {
  const audioConstraints = deviceId
    ? { deviceId: { exact: deviceId }, autoGainControl: true }
    : { autoGainControl: true };

  const stream = await navigator.mediaDevices.getUserMedia({
    audio: audioConstraints,
  });

  // Optional non-invasive live volume meter for UI feedback
  let meterCtx = null;
  let meterRaf = null;
  if (onLevel && (window.AudioContext || window.webkitAudioContext)) {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      meterCtx = new AudioCtx();
      if (meterCtx.state === 'suspended') {
        await meterCtx.resume();
      }
      const source = meterCtx.createMediaStreamSource(stream);
      const analyser = meterCtx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);

      const tick = () => {
        analyser.getByteTimeDomainData(data);
        let peak = 0;
        for (let i = 0; i < data.length; i += 1) {
          const amp = Math.abs(data[i] - 128) / 128;
          if (amp > peak) peak = amp;
        }
        onLevel(Math.min(100, Math.round(peak * 220)));
        meterRaf = requestAnimationFrame(tick);
      };
      meterRaf = requestAnimationFrame(tick);
    } catch {
      // Visual meter is optional; ignore failures
    }
  }

  const cleanupMeter = () => {
    if (meterRaf) {
      cancelAnimationFrame(meterRaf);
      meterRaf = null;
    }
    if (meterCtx) {
      meterCtx.close().catch(() => {});
      meterCtx = null;
    }
    if (onLevel) onLevel(0);
  };

  const candidates = [
    { mime: 'audio/webm;codecs=opus', ext: 'webm' },
    { mime: 'audio/webm', ext: 'webm' },
    { mime: 'audio/mp4', ext: 'mp4' },
    { mime: 'audio/ogg;codecs=opus', ext: 'ogg' },
    { mime: 'audio/ogg', ext: 'ogg' },
  ];
  const chosen =
    typeof MediaRecorder !== 'undefined'
      ? candidates.find((c) => MediaRecorder.isTypeSupported(c.mime))
      : null;

  const recorder = chosen
    ? new MediaRecorder(stream, { mimeType: chosen.mime })
    : new MediaRecorder(stream);

  const chunks = [];
  recorder.ondataavailable = (event) => {
    if (event.data && event.data.size > 0) {
      chunks.push(event.data);
    }
  };
  recorder.start(250);

  let stopped = false;
  return {
    stop() {
      return new Promise((resolve) => {
        if (stopped) {
          resolve(null);
          return;
        }
        stopped = true;
        recorder.onstop = () => {
          cleanupMeter();
          stream.getTracks().forEach((t) => t.stop());
          const mimeType = recorder.mimeType || chosen?.mime || 'audio/webm';
          let ext = chosen?.ext || 'webm';
          if (mimeType.includes('mp4')) ext = 'mp4';
          else if (mimeType.includes('ogg')) ext = 'ogg';
          else if (mimeType.includes('wav')) ext = 'wav';
          const blob = new Blob(chunks, { type: mimeType });
          resolve(blob.size > 0 ? { blob, filename: `recording.${ext}` } : null);
        };
        if (recorder.state !== 'inactive') {
          try {
            recorder.requestData();
          } catch {
            // ignore if unsupported in browser
          }
          recorder.stop();
        } else {
          cleanupMeter();
          stream.getTracks().forEach((t) => t.stop());
          resolve(null);
        }
      });
    },
    cancel() {
      if (stopped) return;
      stopped = true;
      cleanupMeter();
      if (recorder.state !== 'inactive') {
        recorder.stop();
      }
      stream.getTracks().forEach((t) => t.stop());
    },
  };
}
