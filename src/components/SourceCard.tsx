import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { FlatList, Image, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { iconUrl, type AppInfo, type Connection, type Source } from '@/lib/api';
import { colors } from '@/lib/theme';
import { Card, Meter, tap } from './ui';

const slotColor = (slot: number) => (slot === 0 ? colors.accentA : colors.accentB);

function AppIcon({ app, conn, size = 34 }: { app?: AppInfo; conn: Connection; size?: number }) {
  const box = { width: size, height: size, borderRadius: size * 0.26 };
  if (app?.kind === 'app' && app.hasIcon) {
    return (
      <View style={[styles.iconBox, box]}>
        <Image source={{ uri: iconUrl(conn, app.key) }} style={{ width: size * 0.72, height: size * 0.72 }} />
      </View>
    );
  }
  const name = app?.kind === 'everything' ? 'desktop-outline' : app?.kind === 'app' ? 'apps-outline' : 'close';
  return (
    <View style={[styles.iconBox, box]}>
      <Ionicons name={name} size={size * 0.5} color={colors.textDim} />
    </View>
  );
}

export function SourceCard(props: {
  source: Source;
  apps: AppInfo[];
  conn: Connection;
  onPick: (key: string) => void;
}) {
  const { source, apps, conn, onPick } = props;
  const [open, setOpen] = useState(false);
  const insets = useSafeAreaInsets();
  const current = apps.find((a) => a.key === source.key);

  return (
    <Card style={styles.card}>
      <View style={styles.header}>
        <View style={[styles.chip, { backgroundColor: slotColor(source.slot) }]}>
          <Text style={styles.chipText}>Source {source.letter}</Text>
        </View>
        <Text style={styles.summary}>{source.summary}</Text>
      </View>

      <Pressable
        style={styles.picker}
        onPress={() => {
          tap();
          setOpen(true);
        }}
        accessibilityRole="button"
        accessibilityLabel={`Source ${source.letter}: ${source.name}. Tap to change.`}
      >
        <AppIcon app={current} conn={conn} />
        <View style={{ flex: 1 }}>
          <Text style={styles.appName} numberOfLines={1}>
            {source.name}
          </Text>
          {current?.kind === 'app' && !current.running ? <Text style={styles.sub}>Not open on the PC</Text> : null}
        </View>
        {current?.playing ? <PlayingBadge /> : null}
        <Ionicons name="chevron-down" size={16} color={colors.textDim} />
      </Pressable>

      <View style={{ marginTop: 14 }}>
        <Meter level={source.level} />
      </View>
      {source.error ? <Text style={styles.error}>{source.error}</Text> : null}

      <Modal visible={open} animationType="slide" transparent onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)} />
        <View style={[styles.sheet, { paddingBottom: insets.bottom + 16 }]}>
          <View style={styles.grabber} />
          <Text style={styles.sheetTitle}>What should Source {source.letter} play?</Text>
          <FlatList
            data={apps}
            keyExtractor={(a) => a.key}
            renderItem={({ item }) => {
              const selected = item.key === source.key;
              return (
                <Pressable
                  style={[styles.row, selected && { backgroundColor: '#2D2650' }]}
                  onPress={() => {
                    tap();
                    setOpen(false);
                    if (!selected) onPick(item.key);
                  }}
                >
                  <AppIcon app={item} conn={conn} size={38} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.appName} numberOfLines={1}>
                      {item.name}
                    </Text>
                    {item.kind === 'everything' ? <Text style={styles.sub}>Every sound on the PC</Text> : null}
                    {item.kind === 'app' && !item.running ? <Text style={styles.sub}>Not open right now</Text> : null}
                  </View>
                  {item.playing ? <PlayingBadge /> : null}
                  {selected ? <Ionicons name="checkmark" size={20} color={colors.accentA} /> : null}
                </Pressable>
              );
            }}
          />
        </View>
      </Modal>
    </Card>
  );
}

function PlayingBadge() {
  return (
    <View style={styles.badge}>
      <Ionicons name="musical-notes" size={11} color={colors.good} />
      <Text style={styles.badgeText}>Playing</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { marginBottom: 12 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  chip: { borderRadius: 8, paddingHorizontal: 10, paddingVertical: 4 },
  chipText: { color: '#FFFFFF', fontSize: 12, fontWeight: '800' },
  summary: { color: colors.textDim, fontSize: 13, fontWeight: '600' },
  picker: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.surface2,
    borderColor: colors.line,
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
  },
  iconBox: { backgroundColor: colors.surface3, alignItems: 'center', justifyContent: 'center' },
  appName: { color: colors.text, fontSize: 16, fontWeight: '600' },
  sub: { color: colors.textFaint, fontSize: 12, marginTop: 1 },
  error: { color: colors.bad, fontSize: 12, marginTop: 10 },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#1A3A2F', borderRadius: 9, paddingHorizontal: 8, paddingVertical: 3 },
  badgeText: { color: colors.good, fontSize: 11, fontWeight: '600' },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)' },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 14,
    paddingTop: 10,
    maxHeight: '75%',
  },
  grabber: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: colors.surface3, marginBottom: 12 },
  sheetTitle: { color: colors.text, fontSize: 18, fontWeight: '700', marginBottom: 10, marginLeft: 6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 10, borderRadius: 12, marginBottom: 2 },
});
