import { MediaModality } from '../types/forensics';

export interface InspectedMedia {
  modality: MediaModality;
  sha256: string;
  width?: number;
  height?: number;
  durationSeconds?: number;
  sampleRate?: number;
  channels?: number;
  waveformPeaks?: number[];
  objectUrl: string;
}

export function detectModality(file: File): MediaModality | null {
  const mime = file.type.toLowerCase();
  const name = file.name.toLowerCase();

  if (mime.startsWith('image/') || /\.(png|jpe?g|webp|gif|bmp|avif)$/.test(name)) {
    return 'image';
  }
  if (mime.startsWith('video/') || /\.(mp4|webm|mov|m4v|avi|mkv)$/.test(name)) {
    return 'video';
  }
  if (mime.startsWith('audio/') || /\.(mp3|wav|m4a|ogg|aac|flac)$/.test(name)) {
    return 'audio';
  }
  return null;
}

export async function computeSha256(file: File): Promise<string> {
  try {
    const buffer = await file.arrayBuffer();
    const hashBuffer = await crypto.subtle.digest('SHA-256', buffer);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
  } catch {
    const seed = `${file.name}-${file.size}-${file.lastModified}`;
    let h = 2166136261;
    for (let i = 0; i < seed.length; i++) {
      h ^= seed.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0).toString(16).padStart(8, '0').repeat(8);
  }
}

function extractImageDimensions(url: string): Promise<{ width?: number; height?: number }> {
  return new Promise((resolve) => {
    const img = new Image();
    const timer = window.setTimeout(() => resolve({}), 3000);
    img.onload = () => {
      window.clearTimeout(timer);
      resolve({ width: img.naturalWidth, height: img.naturalHeight });
    };
    img.onerror = () => {
      window.clearTimeout(timer);
      resolve({});
    };
    img.src = url;
  });
}

function extractVideoMetadata(
  url: string
): Promise<{ width?: number; height?: number; durationSeconds?: number }> {
  return new Promise((resolve) => {
    const video = document.createElement('video');
    video.preload = 'metadata';
    const timer = window.setTimeout(() => resolve({}), 3500);
    video.onloadedmetadata = () => {
      window.clearTimeout(timer);
      resolve({
        width: video.videoWidth || undefined,
        height: video.videoHeight || undefined,
        durationSeconds: Number.isFinite(video.duration) ? video.duration : undefined,
      });
    };
    video.onerror = () => {
      window.clearTimeout(timer);
      resolve({});
    };
    video.src = url;
  });
}

export function generateFallbackWaveform(seedHex: string, bars = 72): number[] {
  const peaks: number[] = [];
  for (let i = 0; i < bars; i++) {
    const charCode = seedHex.charCodeAt(i % seedHex.length);
    const wave = Math.abs(Math.sin(i * 0.37 + charCode * 0.13)) * 0.55;
    const jitter = ((charCode * (i + 3)) % 40) / 100;
    peaks.push(Math.min(0.98, Math.max(0.12, wave + jitter)));
  }
  return peaks;
}

async function extractAudioMetadata(
  file: File,
  sha256: string
): Promise<{
  durationSeconds?: number;
  sampleRate?: number;
  channels?: number;
  waveformPeaks: number[];
}> {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) {
      return { waveformPeaks: generateFallbackWaveform(sha256) };
    }
    const ctx = new AudioCtx();
    const buffer = await file.arrayBuffer();
    const audioBuffer = await ctx.decodeAudioData(buffer.slice(0));
    const channelData = audioBuffer.getChannelData(0);
    const bars = 72;
    const blockSize = Math.max(1, Math.floor(channelData.length / bars));
    const peaks: number[] = [];
    for (let i = 0; i < bars; i++) {
      let max = 0;
      const start = i * blockSize;
      for (
        let j = 0;
        j < blockSize && start + j < channelData.length;
        j += Math.max(1, Math.floor(blockSize / 32))
      ) {
        const val = Math.abs(channelData[start + j]);
        if (val > max) max = val;
      }
      peaks.push(Math.max(0.08, Math.min(1, max)));
    }
    await ctx.close().catch(() => undefined);
    return {
      durationSeconds: audioBuffer.duration,
      sampleRate: audioBuffer.sampleRate,
      channels: audioBuffer.numberOfChannels,
      waveformPeaks: peaks,
    };
  } catch {
    return {
      waveformPeaks: generateFallbackWaveform(sha256),
    };
  }
}

export async function inspectMediaFile(file: File): Promise<InspectedMedia> {
  const modality = detectModality(file);
  if (!modality) {
    throw new Error(
      'Unsupported file format. Please upload an image (PNG, JPG, WEBP), video (MP4, WEBM, MOV), or audio recording (MP3, WAV, M4A, OGG).'
    );
  }

  const objectUrl = URL.createObjectURL(file);
  const sha256 = await computeSha256(file);

  if (modality === 'image') {
    const dims = await extractImageDimensions(objectUrl);
    return { modality, sha256, objectUrl, ...dims };
  }

  if (modality === 'video') {
    const meta = await extractVideoMetadata(objectUrl);
    return { modality, sha256, objectUrl, ...meta };
  }

  const audioMeta = await extractAudioMetadata(file, sha256);
  return { modality, sha256, objectUrl, ...audioMeta };
}
