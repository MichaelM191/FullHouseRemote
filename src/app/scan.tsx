import { Ionicons } from '@expo/vector-icons';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ApiError, connect, parseQr } from '@/lib/api';
import { useConnection } from '@/lib/connection';
import { colors } from '@/lib/theme';

export default function ScanScreen() {
  const { setConnection } = useConnection();
  const [permission, requestPermission] = useCameraPermissions();
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const handling = useRef(false);

  const onScanned = async (data: string) => {
    if (handling.current) return;
    const conn = parseQr(data);
    if (!conn) {
      setMessage("That's not a Full House code. Open the phone panel on your PC.");
      return;
    }
    handling.current = true;
    setBusy(true);
    setMessage(null);
    try {
      await setConnection(await connect(conn));
      router.replace('/');
    } catch (e) {
      setMessage(e instanceof ApiError ? e.message : 'Could not connect.');
      // Let them try again after a moment.
      setTimeout(() => {
        handling.current = false;
      }, 1500);
    } finally {
      setBusy(false);
    }
  };

  const close = () => (router.canGoBack() ? router.back() : router.replace('/connect'));

  if (!permission) return <View style={styles.screen} />;

  if (!permission.granted) {
    return (
      <SafeAreaView style={[styles.screen, styles.center]}>
        <Ionicons name="camera-outline" size={44} color={colors.textDim} />
        <Text style={styles.title}>Camera needed</Text>
        <Text style={styles.text}>The camera is only used to scan the pairing code on your PC.</Text>
        <Pressable style={styles.button} onPress={requestPermission}>
          <Text style={styles.buttonText}>Allow camera</Text>
        </Pressable>
        <Pressable onPress={close} style={{ marginTop: 18 }}>
          <Text style={styles.link}>Type the code instead</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  return (
    <View style={styles.screen}>
      <CameraView
        style={StyleSheet.absoluteFill}
        facing="back"
        barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
        onBarcodeScanned={(e) => onScanned(e.data)}
      />
      <SafeAreaView style={styles.overlay}>
        <View style={styles.topRow}>
          <Pressable onPress={close} style={styles.closeBtn} hitSlop={10} accessibilityLabel="Close">
            <Ionicons name="close" size={24} color="#FFFFFF" />
          </Pressable>
        </View>
        <View style={styles.frame} />
        <View style={styles.bottom}>
          {busy ? <ActivityIndicator color="#FFFFFF" /> : null}
          <Text style={styles.hint}>{busy ? 'Connecting…' : message ?? 'Point at the code in the PC app'}</Text>
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#000000' },
  center: { alignItems: 'center', justifyContent: 'center', padding: 32, backgroundColor: colors.bg },
  title: { color: colors.text, fontSize: 22, fontWeight: '700', marginTop: 14 },
  text: { color: colors.textDim, fontSize: 15, textAlign: 'center', marginTop: 8 },
  button: { marginTop: 22, backgroundColor: colors.accentA, borderRadius: 12, paddingHorizontal: 22, paddingVertical: 13 },
  buttonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
  link: { color: colors.accentA, fontSize: 14, fontWeight: '600' },
  overlay: { flex: 1, justifyContent: 'space-between', alignItems: 'center' },
  topRow: { alignSelf: 'stretch', flexDirection: 'row', justifyContent: 'flex-end', padding: 16 },
  closeBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(0,0,0,0.5)', alignItems: 'center', justifyContent: 'center' },
  frame: { width: 250, height: 250, borderRadius: 28, borderWidth: 3, borderColor: '#FFFFFF' },
  bottom: { alignItems: 'center', gap: 10, padding: 32 },
  hint: { color: '#FFFFFF', fontSize: 16, fontWeight: '600', textAlign: 'center', backgroundColor: 'rgba(0,0,0,0.5)', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 12 },
});
