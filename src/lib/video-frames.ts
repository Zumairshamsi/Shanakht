export interface ExtractedFrame {
  index: number;
  timeSec: number;
  dataUrl: string;
}

function seek(video: HTMLVideoElement, time: number): Promise<void> {
  return new Promise((resolve, reject) => {
    const cleanup = () => {
      video.removeEventListener("seeked", onSeeked);
      video.removeEventListener("error", onError);
    };
    const onSeeked = () => {
      cleanup();
      resolve();
    };
    const onError = () => {
      cleanup();
      reject(new Error("Could not seek the video."));
    };
    video.addEventListener("seeked", onSeeked);
    video.addEventListener("error", onError);
    const maxTime = Number.isFinite(video.duration)
      ? Math.max(0, video.duration - 0.05)
      : time;
    video.currentTime = Math.min(time, maxTime);
  });
}

/**
 * Person 3 bonus: sample evenly spaced frames from a video entirely in the
 * browser (no server-side ffmpeg). Used by the optional video pipeline.
 */
export async function extractVideoFrames(
  file: File,
  count = 6,
): Promise<ExtractedFrame[]> {
  if (typeof document === "undefined") {
    throw new Error("extractVideoFrames() runs in the browser only.");
  }

  const url = URL.createObjectURL(file);
  const video = document.createElement("video");
  video.preload = "auto";
  video.muted = true;
  video.playsInline = true;
  video.src = url;

  try {
    await new Promise<void>((resolve, reject) => {
      video.addEventListener("loadedmetadata", () => resolve(), { once: true });
      video.addEventListener(
        "error",
        () => reject(new Error("Could not load the video.")),
        { once: true },
      );
    });

    const duration = video.duration;
    if (!Number.isFinite(duration) || duration <= 0) return [];

    const target = Math.max(1, Math.min(12, Math.floor(count)));
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 360;
    const context = canvas.getContext("2d");
    if (!context) return [];

    const frames: ExtractedFrame[] = [];
    for (let i = 0; i < target; i++) {
      const timeSec = ((i + 0.5) / target) * duration;
      await seek(video, timeSec);
      context.drawImage(video, 0, 0, canvas.width, canvas.height);
      frames.push({
        index: i,
        timeSec: Math.round(timeSec * 100) / 100,
        dataUrl: canvas.toDataURL("image/jpeg", 0.85),
      });
    }
    return frames;
  } finally {
    video.removeAttribute("src");
    video.load();
    URL.revokeObjectURL(url);
  }
}
