import Slider from '@react-native-community/slider';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useEffect, useRef, useState, type ComponentProps, type ReactNode } from 'react';
import { Animated, Platform, Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { colors, radius } from '@/lib/theme';
import { useThrottled } from '@/lib/useRemote';

export type IconName = ComponentProps<typeof Ionicons>['name'];

export const tap = () => {
  if (Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {});
};

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function SectionTitle({ title, hint }: { title: string; hint?: string }) {
  return (
    <View style={styles.sectionRow}>
      <Text style={styles.section}>{title}</Text>
      {hint ? <Text style={styles.sectionHint}>{hint}</Text> : null}
    </View>
  );
}

export function Label({ children }: { children: ReactNode }) {
  return <Text style={styles.label}>{children}</Text>;
}

/** A slider that stays smooth while you drag (ignores server updates until you let go). */
export function VolumeRow(props: {
  value: number;
  onChange: (v: number) => void;
  max?: number;
  step?: number;
  suffix?: string;
  color?: string;
  icon?: IconName;
  muted?: boolean;
  onToggleMute?: () => void;
  disabled?: boolean;
  big?: boolean;
}) {
  const { value, onChange, max = 100, step = 1, suffix = '%', color = colors.accentA, icon, muted, onToggleMute, disabled, big } = props;
  const [local, setLocal] = useState(value);
  const dragging = useRef(false);
  const send = useThrottled(onChange, 120);

  useEffect(() => {
    if (!dragging.current) setLocal(value);
  }, [value]);

  const glyph: IconName = muted || local === 0 ? 'volume-mute' : local < 34 ? 'volume-low' : local < 67 ? 'volume-medium' : 'volume-high';

  return (
    <View style={styles.volumeRow}>
      {icon || onToggleMute ? (
        <Pressable
          onPress={() => {
            tap();
            onToggleMute?.();
          }}
          disabled={!onToggleMute}
          hitSlop={10}
          style={[styles.iconBtn, big && styles.iconBtnBig, muted && { backgroundColor: '#3A1D22' }]}
          accessibilityRole="button"
          accessibilityLabel={muted ? 'Unmute' : 'Mute'}
        >
          <Ionicons name={icon ?? glyph} size={big ? 22 : 17} color={muted ? colors.bad : colors.text} />
        </Pressable>
      ) : null}
      <Slider
        style={styles.slider}
        value={local}
        minimumValue={0}
        maximumValue={max}
        step={step}
        disabled={disabled}
        minimumTrackTintColor={muted ? colors.textFaint : color}
        maximumTrackTintColor={colors.surface3}
        thumbTintColor="#FFFFFF"
        onSlidingStart={() => {
          dragging.current = true;
        }}
        onValueChange={(v) => {
          setLocal(v);
          if (dragging.current) send(Math.round(v));
        }}
        onSlidingComplete={(v) => {
          dragging.current = false;
          setLocal(v);
          onChange(Math.round(v));
        }}
      />
      <Text style={[styles.value, big && styles.valueBig]}>
        {Math.round(local)}
        {suffix}
      </Text>
    </View>
  );
}

export function Segmented<T extends string>(props: {
  options: { value: T; label: string; color: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <View style={styles.segmented}>
      {props.options.map((o) => {
        const on = o.value === props.value;
        return (
          <Pressable
            key={o.value}
            onPress={() => {
              if (!on) {
                tap();
                props.onChange(o.value);
              }
            }}
            style={[styles.segment, on && { backgroundColor: o.color }]}
            accessibilityRole="radio"
            accessibilityState={{ selected: on }}
          >
            <Text style={[styles.segmentText, on && { color: '#FFFFFF' }]}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Meter({ level }: { level: number }) {
  const [anim] = useState(() => new Animated.Value(0));
  useEffect(() => {
    Animated.timing(anim, { toValue: Math.max(0, Math.min(1, level)), duration: 280, useNativeDriver: false }).start();
  }, [level, anim]);
  return (
    <View style={styles.meterTrack}>
      <Animated.View
        style={[styles.meterFill, { width: anim.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }) }]}
      />
    </View>
  );
}

export function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <Pressable
      style={styles.toggleRow}
      onPress={() => {
        tap();
        onChange(!value);
      }}
      accessibilityRole="switch"
      accessibilityState={{ checked: value }}
    >
      <Text style={styles.toggleLabel}>{label}</Text>
      <View style={[styles.switchTrack, value && { backgroundColor: colors.accentA }]}>
        <View style={[styles.switchKnob, value && { alignSelf: 'flex-end', backgroundColor: '#FFFFFF' }]} />
      </View>
    </Pressable>
  );
}

export function Dot({ color }: { color: string }) {
  return <View style={[styles.dot, { backgroundColor: color }]} />;
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.line,
    borderWidth: 1,
    borderRadius: radius.card,
    padding: 18,
  },
  sectionRow: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginTop: 26, marginBottom: 12 },
  section: { color: colors.text, fontSize: 19, fontWeight: '700' },
  sectionHint: { color: colors.textFaint, fontSize: 13 },
  label: { color: colors.textFaint, fontSize: 11, fontWeight: '700', letterSpacing: 0.8, marginBottom: 6 },
  volumeRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.surface2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBtnBig: { width: 46, height: 46, borderRadius: 23 },
  slider: { flex: 1, height: 40 },
  value: { color: colors.textDim, fontSize: 14, fontWeight: '600', minWidth: 48, textAlign: 'right', fontVariant: ['tabular-nums'] },
  valueBig: { color: colors.text, fontSize: 20, fontWeight: '700', minWidth: 60 },
  segmented: { flexDirection: 'row', backgroundColor: colors.surface2, borderRadius: 12, padding: 3 },
  segment: { flex: 1, height: 38, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  segmentText: { color: colors.textDim, fontSize: 14, fontWeight: '700' },
  meterTrack: { height: 6, borderRadius: 3, backgroundColor: colors.surface3, overflow: 'hidden' },
  meterFill: { height: 6, borderRadius: 3, backgroundColor: colors.good },
  toggleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 6 },
  toggleLabel: { color: colors.textDim, fontSize: 14, flex: 1, marginRight: 12 },
  switchTrack: { width: 46, height: 28, borderRadius: 14, backgroundColor: colors.surface3, padding: 3, justifyContent: 'center' },
  switchKnob: { width: 22, height: 22, borderRadius: 11, backgroundColor: '#C9CED8' },
  dot: { width: 8, height: 8, borderRadius: 4 },
});
