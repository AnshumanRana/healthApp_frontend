import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { readHours, sampleHours, type Day } from './activity';
import { Grain, ink } from './theme';

function Chart({ metric, total, hours, status }: {
  metric: 'steps' | 'meters';
  total?: number;
  hours: Day[];
  status: string;
}) {
  const distance = metric === 'meters';
  const values = hours.map(hour => hour[metric]);
  const peak = Math.max(0, ...values.map(value => value ?? 0));
  const amount = total == null ? '—' : distance ? (total / 1000).toFixed(2) : total.toLocaleString();
  const title = distance ? 'Distance' : 'Steps';
  const message = status || (values.some(value => value != null) ? '' : 'No hourly data');
  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Ionicons name={distance ? 'map-outline' : 'footsteps-outline'} size={17} color={ink.graphite} />
        <Text style={styles.title}>{title}</Text>
      </View>
      <Text style={styles.amount} numberOfLines={1} adjustsFontSizeToFit>
        {amount}{distance && <Text style={styles.unit}> km</Text>}
      </Text>
      <View style={styles.plot} accessibilityLabel={title + ' by hour'}>
        {[0, 33, 66, 100].map(level => (
          <View key={level} style={[styles.line, { bottom: `${level}%` }]} />
        ))}
        {message ? <Text style={styles.message}>{message}</Text> :
          values.map((value, hour) => {
            const time = (hour % 12 || 12) + (hour < 12 ? ' AM' : ' PM');
            const label = value == null ? 'No reading' : distance
              ? Math.round(value) + ' meters' : Math.round(value) + ' steps';
            return (
              <View key={hour} accessible accessibilityLabel={time + ', ' + label} style={styles.slot}>
                {value != null && value > 0 && (
                  <View style={[styles.bar, { height: `${value / peak * 100}%` }]}>
                    <Grain dark />
                  </View>
                )}
              </View>
            );
          })}
      </View>
      <View style={styles.axis}>
        {['12 AM', '6 AM', '12 PM', '6 PM'].map(time =>
          <Text key={time} adjustsFontSizeToFit numberOfLines={1} style={styles.tick}>{time}</Text>
        )}
      </View>
    </View>
  );
}

export function HourlyCharts({ date, day, busy, preview }: {
  date: string;
  day?: Day;
  busy: boolean;
  preview: boolean;
}) {
  const [result, setResult] = useState<{ date: string; hours: Day[]; error: string }>();
  const available = day?.steps != null || day?.meters != null;
  useEffect(() => {
    if (preview || busy || !available) return;
    let current = true;
    readHours(date).then(hours => {
      if (current) setResult({ date, hours, error: '' });
    }).catch(() => {
      if (current) setResult({ date, hours: [], error: 'Couldn’t load hours' });
    });
    return () => { current = false; };
  }, [date, busy, preview, available, day]);

  const reading = result?.date === date ? result : undefined;
  let status = '';
  if (busy) status = 'Loading…';
  else if (!available) status = 'No hourly data';
  else if (!preview) status = reading?.error ?? (reading ? '' : 'Loading…');
  const hours = preview && day ? sampleHours(day) : reading?.hours ?? [];

  return (
    <View style={styles.row}>
      <Chart metric="steps" total={day?.steps} hours={hours} status={status} />
      <Chart metric="meters" total={day?.meters} hours={hours} status={status} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 12 },
  card: { backgroundColor: ink.card, flex: 1, borderRadius: 22, paddingHorizontal: 12, paddingVertical: 16 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  title: { color: ink.graphite, fontSize: 15, fontWeight: '600' },
  amount: { color: ink.black, fontSize: 26, fontWeight: '700', letterSpacing: -0.6, marginTop: 5 },
  unit: { fontSize: 14, color: ink.muted, letterSpacing: 0 },
  plot: { height: 92, flexDirection: 'row', alignItems: 'flex-end', marginTop: 16, gap: 1 },
  line: { position: 'absolute', height: StyleSheet.hairlineWidth, backgroundColor: ink.line, width: '100%' },
  slot: { flex: 1, height: '100%', justifyContent: 'flex-end' },
  bar: { backgroundColor: ink.black, borderRadius: 3, minHeight: 3, overflow: 'hidden' },
  axis: { flexDirection: 'row', marginTop: 7 },
  tick: { flex: 1, color: ink.muted, fontSize: 10, fontWeight: '500' },
  message: { flex: 1, textAlign: 'center', alignSelf: 'center', color: ink.muted, backgroundColor: ink.card, fontSize: 12, paddingVertical: 4 },
});
