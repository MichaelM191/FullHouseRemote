import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ApiError, connect, parseAddress } from '@/lib/api';
import { useConnection } from '@/lib/connection';
import { colors, gradient } from '@/lib/theme';

export default function ConnectScreen() {
  const { setConnection } = useConnection();
  const [address, setAddress] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    const c = parseAddress(address, code);
    if (!c) {
      setError('Enter the address and the 6-digit code shown on your PC.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await setConnection(await connect(c));
      router.replace('/');
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Could not connect.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={styles.screen}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <LinearGradient colors={gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.logo}>
            <Ionicons name="home" size={34} color="#FFFFFF" />
          </LinearGradient>
          <Text style={styles.title}>Full House Remote</Text>
          <Text style={styles.subtitle}>Control the speakers around your house from your phone.</Text>

          <View style={styles.steps}>
            <Step n={1} text="Open Full House Audio on your PC." />
            <Step n={2} text="Click the phone button at the top." />
            <Step n={3} text="Scan the code it shows." />
          </View>

          <Pressable onPress={() => router.push('/scan')} accessibilityRole="button">
            <LinearGradient colors={gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.primary}>
              <Ionicons name="qr-code-outline" size={20} color="#FFFFFF" />
              <Text style={styles.primaryText}>Scan code on PC</Text>
            </LinearGradient>
          </Pressable>

          <Text style={styles.or}>or type it in</Text>

          <TextInput
            style={styles.input}
            placeholder="PC address, e.g. 192.168.0.64:5280"
            placeholderTextColor={colors.textFaint}
            value={address}
            onChangeText={setAddress}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType={Platform.OS === 'ios' ? 'numbers-and-punctuation' : 'default'}
          />
          <TextInput
            style={styles.input}
            placeholder="6-digit pairing code"
            placeholderTextColor={colors.textFaint}
            value={code}
            onChangeText={(t) => setCode(t.replace(/\D/g, '').slice(0, 6))}
            keyboardType="number-pad"
            maxLength={6}
          />
          {error ? <Text style={styles.error}>{error}</Text> : null}

          <Pressable style={[styles.secondary, busy && { opacity: 0.6 }]} onPress={submit} disabled={busy}>
            {busy ? <ActivityIndicator color={colors.text} /> : <Text style={styles.secondaryText}>Connect</Text>}
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function Step({ n, text }: { n: number; text: string }) {
  return (
    <View style={styles.step}>
      <View style={styles.stepNum}>
        <Text style={styles.stepNumText}>{n}</Text>
      </View>
      <Text style={styles.stepText}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 24, paddingTop: 40, maxWidth: 520, width: '100%', alignSelf: 'center' },
  logo: { width: 72, height: 72, borderRadius: 22, alignItems: 'center', justifyContent: 'center', alignSelf: 'center' },
  title: { color: colors.text, fontSize: 28, fontWeight: '800', textAlign: 'center', marginTop: 18 },
  subtitle: { color: colors.textDim, fontSize: 15, textAlign: 'center', marginTop: 8 },
  steps: { marginTop: 28, marginBottom: 24, gap: 12, backgroundColor: colors.surface, borderRadius: 18, padding: 18, borderWidth: 1, borderColor: colors.line },
  step: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  stepNum: { width: 26, height: 26, borderRadius: 13, backgroundColor: colors.surface3, alignItems: 'center', justifyContent: 'center' },
  stepNumText: { color: colors.text, fontWeight: '800', fontSize: 13 },
  stepText: { color: colors.textDim, fontSize: 15, flex: 1 },
  primary: { height: 56, borderRadius: 28, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  primaryText: { color: '#FFFFFF', fontSize: 17, fontWeight: '700' },
  or: { color: colors.textFaint, textAlign: 'center', marginVertical: 18, fontSize: 13 },
  input: {
    backgroundColor: colors.surface2,
    borderColor: colors.line,
    borderWidth: 1,
    borderRadius: 12,
    color: colors.text,
    fontSize: 16,
    paddingHorizontal: 14,
    height: 50,
    marginBottom: 10,
  },
  error: { color: colors.bad, fontSize: 13, marginBottom: 10 },
  secondary: { height: 50, borderRadius: 12, backgroundColor: colors.surface3, alignItems: 'center', justifyContent: 'center', marginTop: 4 },
  secondaryText: { color: colors.text, fontSize: 16, fontWeight: '700' },
});
