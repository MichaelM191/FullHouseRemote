import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { Redirect, router } from 'expo-router';
import { ActivityIndicator, Alert, Platform, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { SourceCard } from '@/components/SourceCard';
import { SpeakerCard } from '@/components/SpeakerCard';
import { Card, Dot, Label, SectionTitle, Toggle, VolumeRow } from '@/components/ui';
import type { Connection, RemoteState, Speaker } from '@/lib/api';
import { useConnection } from '@/lib/connection';
import { colors, gradient } from '@/lib/theme';
import { useRemote } from '@/lib/useRemote';

export default function Index() {
  const { connection } = useConnection();
  if (connection === undefined) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.accentA} />
      </View>
    );
  }
  if (connection === null) return <Redirect href="/connect" />;
  return <Remote conn={connection} />;
}

function Remote({ conn }: { conn: Connection }) {
  const { setConnection } = useConnection();
  const { state, online, error, run, refresh } = useRemote(conn);

  const patchSpeaker = (id: string, patch: Partial<Speaker>) => (s: RemoteState): RemoteState => ({
    ...s,
    speakers: s.speakers.map((sp) => (sp.id === id ? { ...sp, ...patch } : sp)),
  });

  const forget = () => {
    const doIt = async () => {
      await setConnection(null);
      router.replace('/connect');
    };
    if (Platform.OS === 'web') return void doIt();
    Alert.alert('Disconnect from this PC?', 'You can pair again any time by scanning the code.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Disconnect', style: 'destructive', onPress: doIt },
    ]);
  };

  if (!state) {
    return (
      <SafeAreaView style={styles.center}>
        {online ? (
          <>
            <ActivityIndicator color={colors.accentA} />
            <Text style={styles.dim}>Connecting to {conn.name ?? 'your PC'}…</Text>
          </>
        ) : (
          <Offline message={error} onRetry={refresh} onForget={forget} />
        )}
      </SafeAreaView>
    );
  }

  const connectedBt = state.speakers.filter((s) => s.bluetooth && s.connected).length;

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'left', 'right']}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={false} onRefresh={refresh} tintColor={colors.textDim} />}
      >
        {/* Header */}
        <View style={styles.header}>
          <LinearGradient colors={gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.logo}>
            <Ionicons name="home" size={22} color="#FFFFFF" />
          </LinearGradient>
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>Full House</Text>
            <View style={styles.pcRow}>
              <Dot color={online ? colors.good : colors.bad} />
              <Text style={styles.dim} numberOfLines={1}>
                {online ? state.pc : 'PC not responding'}
              </Text>
            </View>
          </View>
          <Pressable onPress={forget} hitSlop={10} style={styles.headerBtn} accessibilityLabel="Disconnect from PC">
            <Ionicons name="link-outline" size={20} color={colors.textDim} />
          </Pressable>
        </View>

        {!online || error ? (
          <View style={styles.banner}>
            <Ionicons name="warning-outline" size={16} color={colors.warn} />
            <Text style={styles.bannerText}>{error ?? "Can't reach your PC. Is Full House Audio open?"}</Text>
          </View>
        ) : null}

        {/* Start / Stop */}
        <Pressable
          onPress={() => {
            if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
            run({ action: state.running ? 'stop' : 'start' }, (s) => ({ ...s, running: !s.running }));
          }}
          accessibilityRole="button"
        >
          {state.running ? (
            <View style={[styles.runBtn, { backgroundColor: colors.surface3 }]}>
              <Ionicons name="stop" size={20} color={colors.bad} />
              <Text style={styles.runText}>Stop</Text>
            </View>
          ) : (
            <LinearGradient colors={gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.runBtn}>
              <Ionicons name="play" size={20} color="#FFFFFF" />
              <Text style={styles.runText}>Start</Text>
            </LinearGradient>
          )}
        </Pressable>
        <View style={styles.statusRow}>
          <Dot color={state.statusWarning ? colors.warn : state.running ? colors.good : colors.textFaint} />
          <Text style={styles.statusText}>{state.status}</Text>
        </View>

        {/* Master volume */}
        <Card style={{ marginTop: 18 }}>
          <Label>MASTER VOLUME · ALL SPEAKERS</Label>
          <VolumeRow
            big
            value={state.master}
            muted={state.masterMuted}
            onToggleMute={() => run({ action: 'masterMute', value: !state.masterMuted }, (s) => ({ ...s, masterMuted: !s.masterMuted }))}
            onChange={(v) => run({ action: 'master', value: v }, (s) => ({ ...s, master: v, masterMuted: v > 0 ? false : s.masterMuted }))}
          />
        </Card>

        {/* PC (Windows) volume */}
        <Card style={{ marginTop: 12 }}>
          <Label>THIS PC</Label>
          <Text style={styles.deviceName} numberOfLines={1}>
            {state.pcDevice || 'PC speakers'}
          </Text>
          <VolumeRow
            value={state.pcVolume}
            color={colors.cyan}
            muted={state.pcMuted}
            onToggleMute={() => run({ action: 'pcMute', value: !state.pcMuted }, (s) => ({ ...s, pcMuted: !s.pcMuted }))}
            onChange={(v) => run({ action: 'pcVolume', value: v }, (s) => ({ ...s, pcVolume: v }))}
          />
          <Toggle
            label="Mute the PC while streaming"
            value={state.muteLaptop}
            onChange={(v) => run({ action: 'muteLaptop', value: v }, (s) => ({ ...s, muteLaptop: v }))}
          />
        </Card>

        {/* Inputs */}
        <SectionTitle title="Sources" hint="What plays" />
        {state.sources.map((src) => (
          <SourceCard
            key={src.slot}
            source={src}
            apps={state.apps}
            conn={conn}
            onPick={(key) =>
              run({ action: 'source', slot: src.slot, key }, (s) => ({
                ...s,
                sources: s.sources.map((x) =>
                  x.slot === src.slot ? { ...x, key, name: s.apps.find((a) => a.key === key)?.name ?? x.name } : x,
                ),
              }))
            }
          />
        ))}

        {/* Outputs */}
        <SectionTitle title="Speakers" hint={`${connectedBt} Bluetooth connected`} />
        {state.speakers.length === 0 ? (
          <Card>
            <Text style={styles.dim}>{"No speakers yet. Pair Bluetooth speakers with your PC and they'll show up here."}</Text>
          </Card>
        ) : (
          state.speakers.map((sp) => (
            <SpeakerCard
              key={sp.id}
              speaker={sp}
              onAssign={(a) => run({ action: 'speakerAssign', id: sp.id, value: a }, patchSpeaker(sp.id, { assignment: a }))}
              onVolume={(v) => run({ action: 'speakerVolume', id: sp.id, value: v }, patchSpeaker(sp.id, { volume: v }))}
              onDelay={(v) => run({ action: 'speakerDelay', id: sp.id, value: v }, patchSpeaker(sp.id, { delay: v }))}
              onConnect={() => run({ action: 'connect', id: sp.id }, patchSpeaker(sp.id, { connecting: true, status: 'Connecting…' }))}
            />
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function Offline({ message, onRetry, onForget }: { message: string | null; onRetry: () => void; onForget: () => void }) {
  return (
    <View style={{ alignItems: 'center', paddingHorizontal: 32 }}>
      <Ionicons name="cloud-offline-outline" size={44} color={colors.textFaint} />
      <Text style={[styles.title, { marginTop: 14, textAlign: 'center' }]}>{"Can't reach your PC"}</Text>
      <Text style={[styles.dim, { textAlign: 'center', marginTop: 8 }]}>
        {message ?? 'Make sure Full House Audio is open on the PC and your phone is on the same Wi-Fi.'}
      </Text>
      <Pressable style={styles.secondaryBtn} onPress={onRetry}>
        <Text style={styles.secondaryText}>Try again</Text>
      </Pressable>
      <Pressable onPress={onForget} hitSlop={8} style={{ marginTop: 16 }}>
        <Text style={styles.link}>Pair with a different PC</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  center: { flex: 1, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center', gap: 12 },
  content: { padding: 18, paddingBottom: 48, maxWidth: 640, width: '100%', alignSelf: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 18 },
  logo: { width: 46, height: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  title: { color: colors.text, fontSize: 24, fontWeight: '700' },
  pcRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 },
  dim: { color: colors.textDim, fontSize: 14 },
  headerBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#2E2614',
    borderRadius: 12,
    padding: 12,
    marginBottom: 14,
  },
  bannerText: { color: colors.warn, fontSize: 13, flex: 1 },
  runBtn: { height: 58, borderRadius: 29, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  runText: { color: '#FFFFFF', fontSize: 18, fontWeight: '700' },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12, paddingHorizontal: 4 },
  statusText: { color: colors.textDim, fontSize: 13, flex: 1 },
  deviceName: { color: colors.text, fontSize: 15, fontWeight: '600', marginBottom: 6 },
  secondaryBtn: { marginTop: 22, backgroundColor: colors.surface2, borderRadius: 12, paddingHorizontal: 22, paddingVertical: 12 },
  secondaryText: { color: colors.text, fontSize: 15, fontWeight: '700' },
  link: { color: colors.accentA, fontSize: 14, fontWeight: '600' },
});
