export type FacingMode = 'environment' | 'user';

export type CameraErrorReason = 'denied' | 'insecure' | 'unavailable';

export class CameraAccessError extends Error {
  readonly reason: CameraErrorReason;

  constructor(reason: CameraErrorReason, message: string) {
    super(message);
    this.name = 'CameraAccessError';
    this.reason = reason;
  }
}

/**
 * Request video-only camera access (never requests microphone).
 */
export async function requestCameraStream(facingMode: FacingMode): Promise<MediaStream> {
  if (typeof window === 'undefined' || !window.isSecureContext) {
    throw new CameraAccessError(
      'insecure',
      'Camera requires HTTPS (or localhost). Open this page over a secure connection.'
    );
  }

  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    throw new CameraAccessError(
      'unavailable',
      'Camera API is not supported in this browser.'
    );
  }

  try {
    return await navigator.mediaDevices.getUserMedia({
      video: {
        facingMode: { ideal: facingMode },
        width: { ideal: 1280 },
        height: { ideal: 720 },
      },
      audio: false,
    });
  } catch (err) {
    const name = err instanceof DOMException ? err.name : '';
    if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
      throw new CameraAccessError(
        'denied',
        'Camera permission was denied. Enable camera access in your browser settings.'
      );
    }
    throw new CameraAccessError(
      'unavailable',
      'Could not access a camera on this device.'
    );
  }
}

/**
 * Stop every track on a MediaStream so the hardware camera indicator turns off immediately.
 */
export function stopCameraStream(stream: MediaStream | null): void {
  if (!stream) return;
  for (const track of stream.getTracks()) {
    track.stop();
  }
}

/**
 * Capture a full-resolution JPEG data URL from the live video element in RAM only.
 */
export function captureFullResDataUrl(video: HTMLVideoElement, mirror = false): string | null {
  const vw = video.videoWidth;
  const vh = video.videoHeight;
  if (!vw || !vh) return null;

  const canvas = document.createElement('canvas');
  canvas.width = vw;
  canvas.height = vh;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  if (mirror) {
    ctx.translate(vw, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(video, 0, 0, vw, vh);
  return canvas.toDataURL('image/jpeg', 0.92);
}
