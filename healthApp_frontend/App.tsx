import { useEffect, useState } from 'react';
import {
  ActivityIndicator, AppState, Platform, Pressable, SafeAreaView, ScrollView,
  StatusBar, StyleSheet, Text, View,
} from 'react-native';
import { calendar, localKey, readPhone, sample, type History } from './src/activity';

const colors = ['#e4ebe6', '#c4efaa', '#81d18d', '#37a475', '#11654f'];
const source = Platform.OS === 'ios' ? 'Apple Health' : 'Health Connect';
const goal = 8000;

function shade(steps?: number) {
  if (steps === undefined) return 'transparent';
  if (steps === 0) return colors[0];
  return colors[Math.min(4, 1 + Math.floor(steps / (goal / 4)))];
}

function Heatmap({ today, history, selected, select }: {
  today: Date;
  history: History;
  selected: string;
  select: (day: string) => void;
}) {
  const weeks = calendar(today);
  const last = localKey(today);
  return (
    <View style={styles.card}>
      <Text style={styles.heading}>Last 13 weeks</Text>
      <View style={styles.grid}>
        <View style={{ width: 26 }}>
          {['', 'M', '', 'W', '', 'F', '', 'S'].map((label, index) =>
            <View key={index} style={styles.label}><Text style={styles.small}>{label}</Text></View>
          )}
        </View>
        {weeks.map((week, index) => (
          <View key={localKey(week[0])} style={{ flex: 1 }}>
            <View style={styles.label}>
              <Text numberOfLines={1} style={styles.small}>
                {index % 3 === 0 ? week[0].getDate() : ''}
              </Text>
            </View>
            {week.map(date => {
              const key = localKey(date);
              const steps = history[key]?.steps;
              return (
                <Pressable key={key} disabled={key > last}
                  accessibilityRole="button" accessibilityState={{ selected: selected === key }}
                  accessibilityLabel={key + ', ' + (steps === undefined ? 'No reading' : steps + ' steps')}
                  onPress={() => select(key)} style={styles.cell}>
                  {key <= last && <View style={[
                    styles.square, { backgroundColor: shade(steps) },
                    steps === undefined && styles.empty, selected === key && styles.selected,
                  ]} />}
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>
      <View style={styles.row}>
        <Text style={styles.small}>{weeks[0][0].toLocaleDateString(undefined, {month:'short',day:'numeric'})} – Today</Text>
        <View style={styles.legend}>
          <Text style={styles.small}>0</Text>
          {colors.map(color => <View key={color} style={[styles.swatch, { backgroundColor: color }]} />)}
          <Text style={styles.small}>8k+</Text>
        </View>
      </View>
      <Text style={styles.hint}>Active days count days with steps in this calendar. Outlined days have no step reading.</Text>
    </View>
  );
}

export default function App() {
  const [today, setToday] = useState(() => new Date());
  const [selected, select] = useState(localKey(today));
  const [history, setHistory] = useState<History | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const data = history ?? sample(today);
  const day = data[selected];
  const progress = Math.min(100, (day?.steps ?? 0) / goal * 100);
  const isToday = selected === localKey(today);
  const selectedDate = new Date(selected + 'T12:00:00');
  const activeDays = calendar(today).flat().filter(date =>
    (data[localKey(date)]?.steps ?? 0) > 0
  ).length;

  useEffect(() => {
    function updateDate() {
      const now = new Date();
      if (localKey(now) !== localKey(today)) {
        setToday(now);
        select(localKey(now));
      }
    }
    const timer = setInterval(updateDate, 60000);
    const listener = AppState.addEventListener('change', state => {
      if (state === 'active') updateDate();
    });
    return () => {
      clearInterval(timer);
      listener.remove();
    };
  }, [today]);

  async function connect() {
    setBusy(true);
    setError('');
    setHistory({});
    select(localKey(new Date()));
    try {
      setHistory(await readPhone());
    } catch (reason) {
      setError(reason instanceof Error && !('code' in reason)
        ? reason.message : 'Could not read activity. Check access in ' + source + ' and retry.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <SafeAreaView style={styles.page}>
      <StatusBar barStyle="dark-content" />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.row}>
          <Text style={styles.title}>Stride</Text>
          <Text style={styles.badge}>{history === null ? 'Sample data' : source}</Text>
        </View>
        <View style={styles.hero}>
          <View style={styles.row}>
            <Text style={styles.light}>{isToday ? 'Today' : selectedDate.toLocaleDateString(undefined, {weekday:'short'})} · {selectedDate.toLocaleDateString(undefined, {month:'short', day:'numeric'})}</Text>
            {!isToday && <Pressable onPress={() => select(localKey(today))} hitSlop={10}>
              <Text style={styles.light}>Back to today</Text>
            </Pressable>}
          </View>
          <Text style={styles.count}>{day?.steps?.toLocaleString() ?? '—'} <Text style={styles.light}>steps</Text></Text>
          <View style={styles.track}>
            <View style={[styles.fill, {width: `${progress}%`}]} />
          </View>
          <Text style={styles.light}>Daily goal · {goal.toLocaleString()} steps</Text>
          <View style={styles.metrics}>
            <View><Text style={styles.number}>{day?.meters == null ? '—' : (day.meters / 1000).toFixed(2)}</Text><Text style={styles.light}>Distance · km</Text></View>
            <View><Text style={styles.number}>{day?.kcal == null ? '—' : Math.round(day.kcal)}</Text><Text style={styles.light}>Active kcal</Text></View>
            <View><Text style={styles.number}>{activeDays || (Object.values(data).some(entry => entry.steps != null) ? 0 : '—')}</Text><Text style={styles.light}>Active days</Text></View>
          </View>
        </View>
        <Heatmap today={today} history={data} selected={selected} select={select} />
        <Pressable accessibilityRole="button" disabled={busy} onPress={connect} style={styles.button}>
          {busy ? <ActivityIndicator color="white" /> :
            <Text style={styles.action}>{history === null ? 'Connect to ' : 'Refresh from '}{source}</Text>}
        </Pressable>
        <Text style={styles.note}>{error || (history === null
          ? 'Previewing sample walks and runs. Connect to see your own activity on this device.'
          : 'Daily totals stay on this phone. Missing values may need more records or read access.' +
            (Platform.OS === 'android' ? ' Reads the last 30 days from Health Connect.' : ''))}</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#f4f6f0', paddingTop: StatusBar.currentHeight },
  content: { padding: 18, paddingBottom: 56, gap: 16, maxWidth: 540, width: '100%', alignSelf: 'center' },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontSize: 32, letterSpacing: -1.4, fontWeight: '800', color: '#103f34' },
  badge: { backgroundColor: '#e0ecdf', paddingVertical: 7, paddingHorizontal: 13, borderRadius: 18, color: '#245942', fontWeight: '600' },
  hero: { padding: 20, borderRadius: 24, backgroundColor: '#103f34' },
  light: { fontSize: 13, color: '#d3e9d9', fontWeight: '500' },
  count: { fontWeight: '700', color: 'white', fontSize: 48, marginVertical: 10, letterSpacing: -1 },
  track: { backgroundColor: '#366155', borderRadius: 8, height: 8, marginBottom: 8 },
  fill: { backgroundColor: '#b9f887', borderRadius: 8, height: 8 },
  metrics: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 22, flexWrap: 'wrap', gap: 8 },
  number: { color: 'white', fontWeight: '600', fontSize: 22, marginBottom: 4 },
  card: { backgroundColor: '#fff', padding: 16, borderRadius: 24, gap: 12 },
  heading: { fontWeight: '700', fontSize: 19, color: '#153f32' },
  grid: { flexDirection: 'row' },
  label: { height: 24, justifyContent: 'center' },
  cell: { height: 24, padding: 2 },
  square: { flex: 1, borderRadius: 4 },
  empty: { borderColor: '#d5ded8', borderWidth: 1 },
  selected: { borderColor: '#102d22', borderWidth: 2 },
  legend: { flexDirection: 'row', gap: 4, alignItems: 'center' },
  swatch: { width: 12, height: 12, borderRadius: 3 },
  small: { fontSize: 12, color: '#476454' },
  hint: { fontSize: 12, lineHeight: 17, color: '#52675e' },
  button: { alignItems: 'center', padding: 16, backgroundColor: '#176b50', borderRadius: 16 },
  action: { color: 'white', fontSize: 16, fontWeight: '600' },
  note: { color: '#465f53', textAlign: 'center', lineHeight: 19, paddingHorizontal: 8 },
});
