import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { localKey, type History } from './activity';
import { Grain, ink } from './theme';

const shades = [ink.soft, '#d0d0cf', '#ababaa', '#777776', ink.graphite, ink.black];

function intensity(steps: number, goal: number) {
  if (steps === 0) return 0;
  return Math.min(5, 1 + Math.floor(steps / goal * 4));
}

function shortDate(date: Date) {
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export function ProfileCalendar({ today, history, goal, preview }: {
  today: Date;
  history: History;
  goal: number;
  preview: boolean;
}) {
  const [selection, setSelection] = useState<string>();
  const dates = Array.from({ length: 21 }, (_, index) => {
    const date = new Date(today);
    date.setHours(12, 0, 0, 0);
    date.setDate(date.getDate() - 20 + index);
    const key = localKey(date);
    return { date, key, ...history[key] };
  });
  const day = dates.find(entry => entry.key === selection) ?? dates[20];
  const readings = dates.filter(entry => entry.steps != null);
  const active = readings.filter(entry => (entry.steps ?? 0) > 0).length;
  const goals = readings.filter(entry => (entry.steps ?? 0) >= goal).length;

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Text style={styles.heading}>Last 3 weeks</Text>
        <Text style={styles.caption}>{shortDate(dates[0].date)} – {shortDate(today)}</Text>
      </View>
      <Text style={styles.caption}>{preview ? 'Sample data · ' : ''}
        {readings.length ? active + ' active days  ·  ' + goals + ' days at goal' : 'No step readings yet'}
      </Text>
      <View style={styles.wrapper}>
        <View style={styles.row}>
          {dates.slice(0, 7).map(({ date, key }) => (
            <Text key={key} numberOfLines={1} style={styles.weekday}>
              {date.toLocaleDateString(undefined, { weekday: 'short' })}
            </Text>
          ))}
        </View>
        {[0, 7, 14].map(offset => (
          <View key={offset} style={styles.row}>
            {dates.slice(offset, offset + 7).map(({ key, date, steps }) => {
              const level = steps == null ? null : intensity(steps, goal);
              const selected = day.key === key;
              return (
                <Pressable key={key} accessibilityRole="button" accessibilityState={{ selected }}
                  accessibilityLabel={key + ', ' + (steps == null ? 'No reading' : steps + ' steps')}
                  onPress={() => setSelection(key)} style={styles.cell}>
                  <View style={[styles.frame, selected && styles.selected]}>
                    <View style={[styles.square, level == null ? styles.missing : { backgroundColor: shades[level] }]}>
                      {level != null && level > 0 && <Grain dark />}
                      <Text style={[styles.digit, level != null && level >= 3 && styles.inverse]}>
                        {date.getDate()}
                      </Text>
                    </View>
                  </View>
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>
      <View style={styles.legend}>
        <View style={styles.missingKey} />
        <Text style={styles.small}>No data</Text>
        <View style={styles.spacer} />
        <Text style={styles.small}>0</Text>
        {shades.map(color => <View key={color} style={[styles.key, { backgroundColor: color }]} />)}
        <Text style={styles.small}>Goal+</Text>
      </View>
      <View style={styles.detail} accessibilityLiveRegion="polite">
        <Grain dark />
        <View style={styles.header}>
          <Text style={styles.dayTitle}>{day.key === localKey(today) ? 'Today' :
            day.date.toLocaleDateString(undefined, { weekday: 'short' })} · {shortDate(day.date)}</Text>
          <Text style={styles.percent}>{day.steps == null ? 'No step data' :
            Math.round(day.steps / goal * 100) + '% of goal'}</Text>
        </View>
        <View style={styles.metrics}>
          <View><Text style={styles.value}>{day.steps?.toLocaleString() ?? '—'}</Text><Text style={styles.unit}>Steps</Text></View>
          <View><Text style={styles.value}>{day.meters == null ? '—' : (day.meters / 1000).toFixed(2)}</Text><Text style={styles.unit}>Distance · km</Text></View>
          <View><Text style={styles.value}>{day.kcal == null ? '—' : Math.round(day.kcal)}</Text><Text style={styles.unit}>Active kcal</Text></View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 24, padding: 16, backgroundColor: ink.card, gap: 10 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 5, flexWrap: 'wrap' },
  heading: { fontSize: 21, letterSpacing: -0.6, fontWeight: '700', color: ink.black },
  caption: { fontSize: 13, color: ink.muted, fontWeight: '500' },
  wrapper: { marginHorizontal: -4, marginTop: 6 },
  row: { flexDirection: 'row' },
  weekday: { flex: 1, textAlign: 'center', marginBottom: 6, color: ink.muted, fontWeight: '600', fontSize: 12 },
  cell: { flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  frame: { width: '100%', aspectRatio: 1, maxWidth: 52, padding: 2, borderWidth: 2, borderColor: 'transparent', borderRadius: 13 },
  selected: { borderColor: ink.black },
  square: { flex: 1, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', borderRadius: 9 },
  missing: { borderWidth: 1, borderStyle: 'dashed', borderColor: ink.line },
  digit: { color: ink.black, fontSize: 13, fontWeight: '600', fontVariant: ['tabular-nums'] },
  inverse: { color: ink.card },
  legend: { flexDirection: 'row', gap: 4, alignItems: 'center', marginBottom: 6 },
  key: { width: 12, height: 12, borderRadius: 3 },
  missingKey: { width: 12, height: 12, borderRadius: 3, borderWidth: 1, borderColor: ink.line, borderStyle: 'dashed' },
  spacer: { flex: 1 },
  small: { color: ink.muted, fontSize: 12 },
  detail: { backgroundColor: ink.black, padding: 15, overflow: 'hidden', borderRadius: 18, gap: 16 },
  dayTitle: { color: ink.card, fontSize: 14, fontWeight: '600' },
  percent: { color: ink.chalk, fontSize: 13, fontWeight: '500' },
  metrics: { flexDirection: 'row', gap: 8, justifyContent: 'space-between', flexWrap: 'wrap' },
  value: { fontWeight: '700', fontSize: 20, color: ink.card },
  unit: { color: ink.chalk, fontSize: 12, marginTop: 3 },
});
