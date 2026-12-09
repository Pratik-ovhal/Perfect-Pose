import type { LocalMetrics } from '../types/coaching';

const MAX_ANALYSIS_DIM = 512;
const JPEG_QUALITY = 0.72;

export interface FrameCaptureResult {
  dataUrl: string;
  analysisBase64: string;
  metrics: LocalMetrics;
  lumaBuffer: Float32Array;
}

// Shared offscreen canvas to avoid allocating a new canvas on every tick
let sharedCanvas: HTMLCanvasElement | null = null;

function getAnalysisCanvas(width: number, height: number): HTMLCanvasElement {
  if (!sharedCanvas) {
    sharedCanvas = document.createElement('canvas');
  }
  sharedCanvas.width = width;
  sharedCanvas.height = height;
  return sharedCanvas;
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

/**
 * Downscale a live video frame to <=512px JPEG and compute free local metrics:
 * brightness, backlight ratio, horizon tilt, subject center offset, and motion diff.
 */
export function captureFrameForAnalysis(
  video: HTMLVideoElement,
  prevLumaBuffer: Float32Array | null,
  mirror = false
): FrameCaptureResult | null {
  const vw = video.videoWidth;
  const vh = video.videoHeight;
  if (!vw || !vh) return null;

  const scale = Math.min(1, MAX_ANALYSIS_DIM / Math.max(vw, vh));
  const width = Math.max(32, Math.round(vw * scale));
  const height = Math.max(32, Math.round(vh * scale));

  const canvas = getAnalysisCanvas(width, height);
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;

  ctx.save();
  if (mirror) {
    ctx.translate(width, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(video, 0, 0, width, height);
  ctx.restore();

  const imageData = ctx.getImageData(0, 0, width, height);
  const data = imageData.data;
  const totalPixels = width * height;
  const lumaBuffer = new Float32Array(totalPixels);

  let totalLuma = 0;
  let centerLuma = 0;
  let centerCount = 0;
  let edgeLuma = 0;
  let edgeCount = 0;

  // Define center box (middle 40% x 40%) vs outer border (top/left/right 20%)
  const cxMin = Math.floor(width * 0.3);
  const cxMax = Math.floor(width * 0.7);
  const cyMin = Math.floor(height * 0.3);
  const cyMax = Math.floor(height * 0.7);

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = y * width + x;
      const p = idx * 4;
      const luma = (0.299 * data[p] + 0.587 * data[p + 1] + 0.114 * data[p + 2]) / 255;
      lumaBuffer[idx] = luma;
      totalLuma += luma;

      if (x >= cxMin && x <= cxMax && y >= cyMin && y <= cyMax) {
        centerLuma += luma;
        centerCount++;
      } else if (y < height * 0.25 || x < width * 0.15 || x > width * 0.85) {
        edgeLuma += luma;
        edgeCount++;
      }
    }
  }

  const brightness = totalLuma / totalPixels;
  const avgCenter = centerCount > 0 ? centerLuma / centerCount : brightness;
  const avgEdge = edgeCount > 0 ? edgeLuma / edgeCount : brightness;
  const rawBacklight = clamp((avgEdge - avgCenter) * 1.8, 0, 1);
  const isBacklit = avgEdge - avgCenter > 0.16 && avgEdge > 0.52;

  // Subject center-of-mass using local edge/contrast energy + horizon tilt via Sobel gradients
  let weightSum = 0;
  let wxSum = 0;
  let wySum = 0;
  let tiltSinSum = 0;
  let tiltCosSum = 0;
  let tiltWeightSum = 0;

  // Step by 2 pixels for fast mobile CPU execution
  for (let y = 1; y < height - 1; y += 2) {
    for (let x = 1; x < width - 1; x += 2) {
      const i = y * width + x;
      const gx = lumaBuffer[i + 1] - lumaBuffer[i - 1];
      const gy = lumaBuffer[i + width] - lumaBuffer[i - width];
      const mag = Math.hypot(gx, gy);

      if (mag > 0.05) {
        weightSum += mag;
        wxSum += mag * (x / width - 0.5);
        wySum += mag * (y / height - 0.5);

        // Near-horizontal edges have strong gy and small |gx|
        if (Math.abs(gy) > Math.abs(gx) * 1.5) {
          const angle = Math.atan2(gx, gy); // radians from horizontal
          if (Math.abs(angle) < Math.PI / 6) {
            tiltSinSum += mag * Math.sin(2 * angle);
            tiltCosSum += mag * Math.cos(2 * angle);
            tiltWeightSum += mag;
          }
        }
      }
    }
  }

  const dx = weightSum > 0 ? clamp(wxSum / weightSum, -0.5, 0.5) : 0;
  const dy = weightSum > 0 ? clamp(wySum / weightSum, -0.5, 0.5) : 0;
  const horizonTiltDeg =
    tiltWeightSum > 0
      ? Number(clamp((0.5 * Math.atan2(tiltSinSum, tiltCosSum) * 180) / Math.PI, -15, 15).toFixed(1))
      : 0;

  // Motion diff against previous frame's luma buffer
  let motionDiff = 1;
  if (prevLumaBuffer && prevLumaBuffer.length === lumaBuffer.length) {
    let diffSum = 0;
    for (let i = 0; i < totalPixels; i += 4) {
      diffSum += Math.abs(lumaBuffer[i] - prevLumaBuffer[i]);
    }
    motionDiff = clamp((diffSum / (totalPixels / 4)) * 3, 0, 1);
  }

  const dataUrl = canvas.toDataURL('image/jpeg', JPEG_QUALITY);
  const analysisBase64 = dataUrl.replace(/^data:image\/jpeg;base64,/, '');

  return {
    dataUrl,
    analysisBase64,
    lumaBuffer,
    metrics: {
      brightness: Number(brightness.toFixed(2)),
      backlightScore: Number(rawBacklight.toFixed(2)),
      isBacklit,
      horizonTiltDeg,
      subjectOffset: {
        dx: Number(dx.toFixed(2)),
        dy: Number(dy.toFixed(2)),
      },
      motionDiff: Number(motionDiff.toFixed(2)),
    },
  };
}

/**
 * Derive a quick local light label before or between Gemini calls.
 */
export function getLocalLightLabel(metrics: LocalMetrics | null): {
  label: string;
  tone: 'good' | 'warn';
} {
  if (!metrics) return { label: 'Light: Checking...', tone: 'good' };
  if (metrics.isBacklit) return { label: 'Light: Backlit', tone: 'warn' };
  if (metrics.brightness < 0.22) return { label: 'Light: Low light', tone: 'warn' };
  if (metrics.brightness > 0.85) return { label: 'Light: Very bright', tone: 'warn' };
  return { label: 'Light: Good', tone: 'good' };
}
