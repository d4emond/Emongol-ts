import { StatusBar } from 'expo-status-bar';
import {
  CameraView,
  useCameraPermissions,
  type BarcodeScanningResult,
} from 'expo-camera';
import { useCallback, useRef, useState } from 'react';
import {
  Modal,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  WebView,
  type WebViewMessageEvent,
} from 'react-native-webview';
import { MINI_HTML } from './src/web/generated';

const NATIVE_HTML = MINI_HTML.replace(
  '<html lang="mn">',
  '<html lang="mn" class="native-app">',
);

type BridgeMessage =
  | { type: 'scanQR'; mark?: boolean }
  | { type: 'toggleTorch' };

function parseBridgeMessage(raw: string): BridgeMessage | null {
  try {
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== 'object' || !('type' in value)) return null;
    const candidate = value as { type: unknown; mark?: unknown };
    if (candidate.type === 'scanQR') {
      return { type: 'scanQR', mark: candidate.mark === true };
    }
    if (candidate.type === 'toggleTorch') return { type: 'toggleTorch' };
    return null;
  } catch {
    return null;
  }
}

export default function App() {
  const webView = useRef<WebView<{}>>(null);
  const scanHandled = useRef(false);
  const [permission, requestPermission] = useCameraPermissions();
  const [cameraVisible, setCameraVisible] = useState(false);
  const [torchEnabled, setTorchEnabled] = useState(false);
  const [showReticle, setShowReticle] = useState(false);

  const closeCamera = useCallback(() => {
    setCameraVisible(false);
    setTorchEnabled(false);
    webView.current?.injectJavaScript(
      'window.__MINII_NATIVE_QR_CANCEL__?.(); true;',
    );
  }, []);

  const openCamera = useCallback(async (mark: boolean) => {
    const access = permission?.granted ? permission : await requestPermission();
    if (!access.granted) {
      webView.current?.injectJavaScript(
        'window.__MINII_NATIVE_QR_CANCEL__?.(); true;',
      );
      return;
    }
    scanHandled.current = false;
    setShowReticle(mark);
    setTorchEnabled(false);
    setCameraVisible(true);
  }, [permission, requestPermission]);

  const onMessage = useCallback((event: WebViewMessageEvent) => {
    const message = parseBridgeMessage(event.nativeEvent.data);
    if (message?.type === 'scanQR') {
      void openCamera(message.mark === true);
    } else if (message?.type === 'toggleTorch') {
      setTorchEnabled((enabled) => !enabled);
    }
  }, [openCamera]);

  const onBarcodeScanned = useCallback((result: BarcodeScanningResult) => {
    if (scanHandled.current) return;
    scanHandled.current = true;
    setCameraVisible(false);
    setTorchEnabled(false);
    const encoded = JSON.stringify(result.data)
      .replace(/\u2028/g, '\\u2028')
      .replace(/\u2029/g, '\\u2029');
    webView.current?.injectJavaScript(
      `window.__MINII_NATIVE_QR__?.(${encoded}); true;`,
    );
  }, []);

  return (
    <View style={styles.root}>
      <StatusBar style={cameraVisible ? 'light' : 'dark'} />
      <WebView<{}>
        ref={webView}
        source={{ html: NATIVE_HTML, baseUrl: 'https://localhost/' }}
        originWhitelist={['*']}
        javaScriptEnabled
        domStorageEnabled
        contentInsetAdjustmentBehavior="never"
        automaticallyAdjustContentInsets={false}
        allowFileAccess
        setSupportMultipleWindows={false}
        allowsBackForwardNavigationGestures={false}
        sharedCookiesEnabled
        onMessage={onMessage}
        onShouldStartLoadWithRequest={(request) =>
          request.url === 'about:blank' || request.url.startsWith('https://localhost/')
        }
        style={styles.webView}
      />

      <Modal
        visible={cameraVisible}
        animationType="slide"
        presentationStyle="fullScreen"
        onRequestClose={closeCamera}
      >
        <View style={styles.cameraRoot}>
          <CameraView
            style={StyleSheet.absoluteFill}
            facing="back"
            enableTorch={torchEnabled}
            barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
            onBarcodeScanned={cameraVisible ? onBarcodeScanned : undefined}
          />
          <SafeAreaView style={styles.cameraOverlay}>
            <View style={styles.cameraHeader}>
              <Text style={styles.cameraTitle}>QR код уншуулах</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Камер хаах"
                onPress={closeCamera}
                style={styles.closeButton}
              >
                <Text style={styles.closeButtonText}>Хаах</Text>
              </Pressable>
            </View>
            <View style={styles.scanArea}>
              {showReticle ? <View style={styles.reticle} /> : null}
            </View>
            <Text style={styles.cameraHint}>
              Камерын хүрээнд QR кодоо байрлуулна уу.
            </Text>
          </SafeAreaView>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#e3efff' },
  webView: { flex: 1, backgroundColor: '#e3efff' },
  cameraRoot: { flex: 1, backgroundColor: '#080b10' },
  cameraOverlay: { flex: 1, justifyContent: 'space-between' },
  cameraHeader: {
    minHeight: 58,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#07112099',
  },
  cameraTitle: { color: '#fff', fontSize: 16, fontWeight: '700' },
  closeButton: { paddingHorizontal: 13, paddingVertical: 8, borderRadius: 10, backgroundColor: '#ffffff25' },
  closeButtonText: { color: '#fff', fontSize: 13, fontWeight: '700' },
  scanArea: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  reticle: {
    width: 230,
    height: 230,
    borderColor: '#fff',
    borderWidth: 2,
    borderRadius: 22,
    backgroundColor: '#ffffff0d',
  },
  cameraHint: {
    textAlign: 'center',
    color: '#fff',
    fontSize: 13,
    paddingHorizontal: 24,
    paddingTop: 14,
    paddingBottom: 32,
    backgroundColor: '#07112099',
  },
});
