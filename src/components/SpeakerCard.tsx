import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import type { Assignment, Speaker } from '@/lib/api';
import { colors, gradient } from '@/lib/theme';
import { Card, Dot, Segmented, VolumeRow, tap } from './ui';

const choices: { value: Assignment; label: string; color: string }[] = [
  { value: 'Off', label: 'Off', color: colors.surface3 },
  { value: 'A', label: 'A', color: colors.accentA },
  { value: 'B', label: 'B', color: colors.accentB },
  { value: 'Both', label: 'A + B', color: '#5B7BE8' },
];

const borderFor = (a: Assignment) =>
  a === 'A' ? '#6D4BD8' : a === 'B' ? colors.accentB : a === 'Both' ? '#5B7BE8' : colors.line;

export function SpeakerCard(props: {
  speaker: Speaker;
  onAssign: (a: Assignment) => void;
  onVolume: (v: number) => void;
  onDelay: (v: number) => void;
  onConnect: () => void;
}) {
  const { speaker: s, onAssign, onVolume, onDelay, onConnect } = props;
  const [showSync, setShowSync] = useState(false);
  const statusColor = s.connecting ? colors.warn : s.live ? colors.good : s.connected ? colors.good : colors.textFaint;
  const active = s.assignment !== 'Off';

  return (
    <Card style={[styles.card, { borderColor: borderFor(s.assignment), opacity: s.connected || s.connecting ? 1 : 0.8 }]}>
      <View style={styles.header}>
        {active ? (
          <LinearGradient
            colors={s.assignment === 'Both' ? gradient : [borderFor(s.assignment), borderFor(s.assignment)]}
            style={styles.icon}
          >
            <Ionicons name={s.bluetooth ? 'bluetooth' : 'volume-high'} size={20} color="#FFFFFF" />
          </LinearGradient>
        ) : (
          <View style={[styles.icon, { backgroundColor: colors.surface3 }]}>
            <Ionicons name={s.bluetooth ? 'bluetooth' : 'volume-high'} size={20} color={s.connected ? colors.text : colors.textDim} />
          </View>
        )}
        <View style={{ flex: 1 }}>
          <Text style={styles.name} numberOfLines={1}>
            {s.name}
          </Text>
          <View style={styles.statusRow}>
            <Dot color={statusColor} />
            <Text style={[styles.status, s.live && { color: colors.good }]}>{s.status}</Text>
          </View>
        </View>
        {s.live ? <Ionicons name="pulse" size={22} color={colors.good} /> : null}
      </View>

      {s.connected ? (
        <>
          <View style={{ marginTop: 16 }}>
            <Segmented options={choices} value={s.assignment} onChange={onAssign} />
          </View>
          <View style={{ marginTop: 10 }}>
            <VolumeRow value={s.volume} onChange={onVolume} color={colors.accentA} />
          </View>
          <Pressable
            style={styles.syncToggle}
            onPress={() => {
              tap();
              setShowSync((v) => !v);
            }}
            hitSlop={6}
          >
            <Ionicons name="timer-outline" size={14} color={colors.textFaint} />
            <Text style={styles.syncText}>Sync delay {Math.round(s.delay)} ms</Text>
            <Ionicons name={showSync ? 'chevron-up' : 'chevron-down'} size={14} color={colors.textFaint} />
          </Pressable>
          {showSync ? (
            <View>
              <VolumeRow value={s.delay} onChange={onDelay} max={600} step={10} suffix=" ms" color={colors.textFaint} />
              <Text style={styles.hint}>If this speaker plays ahead of the others, add delay to line them up.</Text>
            </View>
          ) : null}
        </>
      ) : s.bluetooth ? (
        <Pressable
          style={styles.connectBtn}
          disabled={s.connecting}
          onPress={() => {
            tap();
            onConnect();
          }}
        >
          {s.connecting ? <ActivityIndicator color={colors.text} size="small" /> : <Ionicons name="bluetooth" size={16} color={colors.text} />}
          <Text style={styles.connectText}>{s.connecting ? 'Connecting…' : 'Connect'}</Text>
        </Pressable>
      ) : null}

      {s.error ? <Text style={styles.error}>{s.error}</Text> : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { marginBottom: 12, borderWidth: 1.5 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  icon: { width: 44, height: 44, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  name: { color: colors.text, fontSize: 16, fontWeight: '700' },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 3 },
  status: { color: colors.textDim, fontSize: 13 },
  syncToggle: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4, alignSelf: 'flex-start', paddingVertical: 4 },
  syncText: { color: colors.textFaint, fontSize: 12, fontWeight: '600' },
  hint: { color: colors.textFaint, fontSize: 12, marginTop: 2 },
  connectBtn: {
    marginTop: 14,
    height: 44,
    borderRadius: 12,
    backgroundColor: colors.surface2,
    borderColor: colors.line,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  connectText: { color: colors.text, fontSize: 15, fontWeight: '700' },
  error: { color: colors.bad, fontSize: 12, marginTop: 10 },
});
