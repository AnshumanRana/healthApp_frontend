import { Grain, ink } from './theme';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { calendar, localKey, type History } from './activity';

function shortDate(date: Date) {
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export function Training({ today, history, goal, weeksAgo, changeWeek, openDay }: {
  today: Date;
  history: History;
  goal: number;
  weeksAgo: number;
  changeWeek: (offset: number) => void;
  openDay: (key: string) => void;
}) {
  const weeks = calendar(today);
  const week = weeks[weeks.length - 1 - weeksAgo];
  const todayKey = localKey(today);
  const days = week.map(date => {
    const key = localKey(date);
    return { date, key, ...history[key] };
  });
  const readings = days.filter(day => day.key <= todayKey && day.steps != null);
  const steps = readings.reduce((sum, day) => sum + (day.steps ?? 0), 0);
  const goals = readings.filter(day => (day.steps ?? 0) >= goal).length;
  const distance = days.filter(day => day.key <= todayKey && day.meters != null);
  const meters = distance.reduce((sum, day) => sum + (day.meters ?? 0), 0);

  return (
    <>
      <View style={styles.hero}>
        <Grain dark />
        <View style={styles.range}>
          <Pressable accessibilityRole="button" accessibilityLabel="Previous week"
            disabled={weeksAgo === weeks.length - 1} onPress={() => changeWeek(weeksAgo + 1)}
            style={[styles.arrow, weeksAgo === weeks.length - 1 && styles.disabled]}>
            <Ionicons name="chevron-back" size={20} color="white" />
          </Pressable>
          <Text style={styles.period}>{shortDate(week[0])} – {shortDate(week[6])}</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Next week"
            disabled={weeksAgo === 0} onPress={() => changeWeek(weeksAgo - 1)}
            style={[styles.arrow, weeksAgo === 0 && styles.disabled]}>
            <Ionicons name="chevron-forward" size={20} color="white" />
          </Pressable>
        </View>
        <Text style={styles.total}>{readings.length ? steps.toLocaleString() : '—'} <Text style={styles.unit}>steps</Text></Text>
        <Text style={styles.unit}>
          {distance.length ? (meters / 1000).toFixed(2) : '—'} km  ·  {readings.length ? goals : '—'} days at goal
        </Text>
      </View>
      <View style={styles.card}>
        <Text style={styles.heading}>Daily progress</Text>
        <Text style={styles.caption}>Goal · {goal.toLocaleString()} steps per day</Text>
        {days.map(({ date, key, steps }) => {
          const future = key > todayKey;
          const reached = steps != null && steps >= goal;
          const label = key === todayKey ? 'Today' : date.toLocaleDateString(undefined, { weekday: 'short' });
          return (
            <Pressable key={key} disabled={future} onPress={() => openDay(key)}
              accessibilityRole="button" accessibilityState={{ disabled: future }}
              accessibilityLabel={key + ', ' + (future ? 'Upcoming' : steps == null ? 'No reading' : steps + ' steps')}
              style={({ pressed }) => [styles.day, future && styles.disabled, pressed && styles.pressed]}>
              <Text style={styles.dayName}>{label}</Text>
              <View style={styles.track}>
                <View style={[styles.fill, { width: `${Math.min(100, (steps ?? 0) / goal * 100)}%` }]} />
              </View>
              <Text style={styles.value}>{steps?.toLocaleString() ?? '—'}</Text>
              <Ionicons name={reached ? 'checkmark-circle' : 'chevron-forward'} size={18}
                color={reached ? ink.black : future ? 'transparent' : ink.muted} />
            </Pressable>
          );
        })}
        {!readings.length && <Text style={styles.caption}>No step readings for this week.</Text>}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  hero: { overflow: 'hidden', backgroundColor: ink.black, padding: 20, borderRadius: 24, alignItems: 'center', gap: 8 },
  range: { width: '100%', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  arrow: { width: 44, height: 44, borderRadius: 22, backgroundColor: ink.graphite, alignItems: 'center', justifyContent: 'center' },
  disabled: { opacity: 0.4 },
  period: { color: 'white', fontSize: 16, fontWeight: '600' },
  total: { fontSize: 44, fontWeight: '700', letterSpacing: -1, color: 'white' },
  unit: { color: ink.chalk, fontWeight: '500', fontSize: 15, letterSpacing: 0 },
  card: { backgroundColor: 'white', borderRadius: 24, padding: 16, gap: 6 },
  heading: { fontWeight: '700', color: ink.black, fontSize: 19 },
  caption: { fontSize: 13, color: ink.muted, marginBottom: 5 },
  day: { flexDirection: 'row', alignItems: 'center', minHeight: 44, gap: 8 },
  dayName: { fontWeight: '600', fontSize: 14, color: ink.black, width: 48 },
  track: { flex: 1, height: 9, borderRadius: 5, backgroundColor: ink.soft },
  fill: { backgroundColor: ink.graphite, height: 9, borderRadius: 5 },
  value: { fontWeight: '600', fontSize: 14, fontVariant: ['tabular-nums'], color: ink.black, minWidth: 54, textAlign: 'right' },
  pressed: { backgroundColor: ink.paper },
});
