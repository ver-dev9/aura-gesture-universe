import { FilesetResolver, HandLandmarker, HandLandmarkerResult } from '@mediapipe/tasks-vision';

const WASM = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.18/wasm';
const MODEL = 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';

export class HandTracker {
  landmarker!: HandLandmarker;
  video: HTMLVideoElement;
  stream?: MediaStream;
  delegate: 'GPU' | 'CPU' = 'GPU';
  private lastTs = -1;

  constructor(video: HTMLVideoElement) {
    this.video = video;
  }

  async init(onStatus: (s: string) => void) {
    onStatus('LOADING VISION CORTEX');
    const files = await FilesetResolver.forVisionTasks(WASM);
    const make = (delegate: 'GPU' | 'CPU') =>
      HandLandmarker.createFromOptions(files, {
        baseOptions: { modelAssetPath: MODEL, delegate },
        runningMode: 'VIDEO',
        numHands: 2,
        minHandDetectionConfidence: 0.6,
        minHandPresenceConfidence: 0.6,
        minTrackingConfidence: 0.5,
      });
    try {
      this.landmarker = await make('GPU');
    } catch {
      this.delegate = 'CPU';
      this.landmarker = await make('CPU');
    }
    onStatus('ACQUIRING OPTICAL SENSOR');
    this.stream = await navigator.mediaDevices.getUserMedia({
      video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: 'user' },
      audio: false,
    });
    this.video.srcObject = this.stream;
    await this.video.play();
    onStatus('ONLINE');
  }

  detect(): HandLandmarkerResult | null {
    if (!this.landmarker || this.video.readyState < 2) return null;
    const ts = performance.now();
    if (ts <= this.lastTs) return null;
    this.lastTs = ts;
    return this.landmarker.detectForVideo(this.video, ts);
  }

  stop() {
    this.stream?.getTracks().forEach((t) => t.stop());
    this.landmarker?.close();
  }
}
