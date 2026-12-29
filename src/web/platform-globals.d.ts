interface LocalNativeHandler {
  postMessage(message: unknown): Promise<string>;
}

interface Window {
  ReactNativeWebView?: {
    postMessage(message: string): void;
  };
  webkit?: {
    messageHandlers?: {
      localAccounts?: LocalNativeHandler;
      readLocalQR?: LocalNativeHandler;
    };
  };
  __MINII_NATIVE_QR__?: (value: string) => void;
  __MINII_NATIVE_QR_CANCEL__?: () => void;
}

interface HTMLElement {
  albumAccess?: any;
  askDelete?: () => void;
  filter?: (value: number | string | boolean) => void;
  light?: () => void | Promise<void>;
  mode?: (index: number) => void;
  pick?: () => void;
  repaint?: () => void;
  setMode?: (value: number | string) => void;
  start?: (mark?: boolean) => void | Promise<void>;
  suspend?: () => void;
}

interface HTMLButtonElement {
  pendingFlip?: object | null;
}

declare const webkit: Window['webkit'];
declare const ART: Record<string, string>;
declare const SVG: Record<string, string>;
declare const MOCKUP_SVG_BASE: string;
declare const MOCKUP_SVG_BACK: string;
declare const MOCKUP_ART: string[][];
declare const CARD_ART: Record<number, { front: string; back?: string }>;
declare const BUILTINS: Record<string, unknown>;

interface BarcodeDetectionResult {
  rawValue: string;
}

declare const BarcodeDetector: {
  new (options?: { formats?: string[] }): {
    detect(source: ImageBitmapSource): Promise<BarcodeDetectionResult[]>;
  };
} | undefined;
