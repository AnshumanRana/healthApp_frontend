import { Grain, ink } from './theme';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

const tabs = [
  { label: 'Summary', icon: 'grid', outline: 'grid-outline' },
  { label: 'Training', icon: 'walk', outline: 'walk-outline' },
  { label: 'Leaderboard', icon: 'trophy', outline: 'trophy-outline' },
  { label: 'Profile', icon: 'person', outline: 'person-outline' },
] as const;

export type Tab = typeof tabs[number]['label'];

export function BottomBar({ current, onSelect }: {
  current: Tab;
  onSelect: (tab: Tab) => void;
}) {
  return (
    <View style={styles.bar} accessibilityRole="tablist">
      {tabs.map(({ label, icon, outline }) => {
        const active = current === label;
        return (
          <Pressable key={label} accessibilityRole="tab" accessibilityLabel={label}
            accessibilityState={{ selected: active }} onPress={() => onSelect(label)}
            style={styles.tab}>
            <View style={[styles.icon, active && styles.activeIcon]}>
              {active && <Grain dark />}
              <Ionicons name={active ? icon : outline} size={23} color={active ? ink.card : ink.muted} />
            </View>
            <Text numberOfLines={1} adjustsFontSizeToFit style={[styles.label, active && styles.activeLabel]}>
              {label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function ComingSoon() {
  return (
    <View style={styles.placeholder}>
      <Grain />
      <View style={styles.circle}>
        <Grain dark />
        <Ionicons name="trophy-outline" size={44} color={ink.card} />
      </View>
      <Text style={styles.title}>Leaderboard</Text>
      <Text style={styles.subtitle}>Coming soon</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: 'absolute', bottom: 8, alignSelf: 'center', width: '90%', maxWidth: 360,
    shadowColor: ink.black, shadowOpacity: 0.14, shadowRadius: 12, shadowOffset: { width: 0, height: 4 },
    elevation: 6,
    flexDirection: 'row', backgroundColor: ink.card, paddingVertical: 9, paddingHorizontal: 6,
    borderRadius: 36, borderWidth: 1, borderColor: ink.line,
  },
  tab: { flex: 1, alignItems: 'center', gap: 4, paddingHorizontal: 2 },
  icon: { overflow: 'hidden', width: 56, height: 32, alignItems: 'center', justifyContent: 'center', borderRadius: 18 },
  activeIcon: { backgroundColor: ink.black },
  label: { fontSize: 12, color: ink.muted, fontWeight: '500' },
  activeLabel: { color: ink.black, fontWeight: '700' },
  placeholder: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 8 },
  circle: { overflow: 'hidden', width: 94, height: 94, borderRadius: 47, backgroundColor: ink.black, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  title: { fontSize: 30, fontWeight: '800', color: ink.black, letterSpacing: -1 },
  subtitle: { fontSize: 17, color: ink.muted },
});
