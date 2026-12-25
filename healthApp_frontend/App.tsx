import Ionicons from '@expo/vector-icons/Ionicons';
import { Grain, ink } from './src/theme';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator, AppState, Platform, Pressable, SafeAreaView, ScrollView,
  StatusBar, StyleSheet, Text, View,
} from 'react-native';
import { BottomBar, ComingSoon, type Tab } from './src/Navigation';
import { ActivitySearch } from './src/ActivitySearch';
import { HourlyCharts } from './src/HourlyCharts';
import { WeekCalendar } from './src/WeekCalendar';
import { Training } from './src/Training';
import { Profile } from './src/Profile';
import { calendar, loadGoal, localKey, readPhone, sample, weeklyStepChange, type History } from './src/activity';

const source = Platform.OS === 'ios' ? 'Apple Health' : 'Health Connect';

function WeekComparison({ change }: { change: number | null }) {
  const percent = change == null ? null : Math.round(change * 10) / 10;
  return (
    <View style={styles.comparison} accessible>
      <View style={styles.percent}>
        {percent != null && percent !== 0 &&
          <Ionicons name={percent > 0 ? 'trending-up' : 'trending-down'} color={ink.black} size={17} />}
        <Text style={styles.percentText}>
          {percent == null ? '—' : (percent > 0 ? '+' : '') + percent.toLocaleString() + '%'}
        </Text>
      </View>
      <Text style={styles.compareLabel}>This week vs last</Text>
    </View>
  );
}

export default function App() {
  const [goal, setGoal] = useState(loadGoal);
  const [tab, setTab] = useState<Tab>('Summary');
  const [weeksAgo, changeWeek] = useState(0);
  const [today, setToday] = useState(() => new Date());
  const [selected, select] = useState(localKey(today));
  const [history, setHistory] = useState<History | null>(Platform.OS === 'ios' ? {} : null);
  const [busy, setBusy] = useState(Platform.OS === 'ios');
  const reading = useRef(false);
  const [error, setError] = useState('');
  const data = history ?? sample(today);
  const day = data[selected];
  const progress = Math.min(100, (day?.steps ?? 0) / goal * 100);
  const isToday = selected === localKey(today);
  const selectedDate = new Date(selected + 'T12:00:00');
  const weeks = calendar(today);
  const selectedWeek = weeks.findIndex(week => localKey(week[6]) >= selected);
  const weekIndex = selectedWeek < 0 ? weeks.length - 1 : selectedWeek;
  const readings = weeks[weekIndex].map(date => data[localKey(date)]?.steps);
  const activeDays = readings.filter(steps => steps != null && steps > 0).length;

  const refresh = useCallback(async (automatic: boolean) => {
    // The system permission sheet can trigger another foreground event.
    if (reading.current) return;
    reading.current = true;
    setBusy(true);
    setError('');
    try {
      setHistory(await readPhone(automatic));
    } catch (reason) {
      setHistory({});
      setError(reason instanceof Error && !('code' in reason)
        ? reason.message : 'Could not read activity. Check access in ' + source + ' and retry.');
    } finally {
      reading.current = false;
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    if (Platform.OS === 'ios') void refresh(true);
    const listener = AppState.addEventListener('change', state => {
      if (state === 'active' && Platform.OS === 'ios') void refresh(true);
    });
    return () => listener.remove();
  }, [refresh]);

  useEffect(() => {
    function updateDate() {
      const now = new Date();
      if (localKey(now) !== localKey(today)) {
        setToday(now);
        changeWeek(0);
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

  const actions = (
    <View style={styles.headerActions}>
      <Pressable accessibilityRole="button"
        accessibilityLabel={(history === null ? 'Connect to ' : 'Refresh from ') + source}
        accessibilityState={{ busy, disabled: busy }}
        disabled={busy} onPress={() => refresh(false)}
        style={({ pressed }) => [styles.reload, pressed && styles.pressed]}>
        {busy ? <ActivityIndicator color={ink.black} /> :
          <Ionicons name="refresh" size={23} color={ink.black} />}
      </Pressable>
      {history === null && <Text style={styles.badge}>Sample data</Text>}
    </View>
  );

  return (
    <SafeAreaView style={styles.page}>
      <StatusBar barStyle="dark-content" />
      <Grain />
      <View style={styles.viewport}>
        {tab === 'Profile' ? (
          <Profile goal={goal} onSave={setGoal} history={data} today={today} preview={history === null} />
        ) : tab === 'Leaderboard' ? (
          <ComingSoon />
        ) : (
          <ScrollView key={tab} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" style={{ flex: 1 }} contentContainerStyle={styles.content}>
            {tab === 'Summary' ? (
              <>
                <View style={styles.row}>
                  <View accessible accessibilityLabel="Stride" style={styles.brand}>
                    <View style={styles.mark}>
                      <Grain dark />
                      <Ionicons name="footsteps" color={ink.card} size={22} />
                    </View>
                    <Text style={styles.wordmark}>Stride</Text>
                  </View>
                  {actions}
                </View>
                <ActivitySearch today={today} history={data} select={select} />
              </>
            ) : (
              <View style={styles.row}>
                <Text style={styles.title}>Training</Text>
                {actions}
              </View>
            )}
            {tab === 'Training' ? (
              <Training today={today} history={data} goal={goal} weeksAgo={weeksAgo} changeWeek={changeWeek}
                openDay={key => {
                  select(key);
                  setTab('Summary');
                }} />
            ) : (
              <>
                <View style={styles.hero}>
                  <Grain dark />
                  <View style={styles.row}>
                    <View style={styles.dayHeading}>
                      <Text style={styles.light}>{isToday ? 'Today' : selectedDate.toLocaleDateString(undefined, {weekday:'short'})} · {selectedDate.toLocaleDateString(undefined, {month:'short', day:'numeric'})}</Text>
                      {!isToday && <Pressable onPress={() => select(localKey(today))} hitSlop={10}>
                        <Text style={styles.light}>Back to today</Text>
                      </Pressable>}
                    </View>
                    <WeekComparison change={weeklyStepChange(today, data)} />
                  </View>
                  <Text style={styles.count}>{day?.steps?.toLocaleString() ?? '—'} <Text style={styles.light}>steps</Text></Text>
                  <View style={styles.track}>
                    <View style={[styles.fill, {width: `${progress}%`}]} />
                  </View>
                  <Text style={styles.light}>Daily goal · {goal.toLocaleString()} steps</Text>
                  <View style={styles.metrics}>
                    <View><Text style={styles.number}>{day?.meters == null ? '—' : (day.meters / 1000).toFixed(2)}</Text><Text style={styles.light}>Distance · km</Text></View>
                    <View><Text style={styles.number}>{day?.kcal == null ? '—' : Math.round(day.kcal)}</Text><Text style={styles.light}>Active kcal</Text></View>
                    <View><Text style={styles.number}>{readings.some(steps => steps != null) ? activeDays : '—'}</Text><Text style={styles.light}>Active days</Text></View>
                  </View>
                </View>
                <WeekCalendar weeks={weeks} index={weekIndex} today={localKey(today)}
                  history={data} selected={selected} select={select} goal={goal} />
                <HourlyCharts date={selected} day={day} busy={busy} preview={history === null} />
              </>
            )}
            {(error || history === null) && (
              <Text style={styles.note}>{error || 'Tap refresh to connect to ' + source + ' and see your activity.'}</Text>
            )}
          </ScrollView>
        )}
        <BottomBar current={tab} onSelect={setTab} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: ink.paper, paddingTop: StatusBar.currentHeight },
  viewport: { flex: 1 },
  content: { padding: 16, paddingBottom: 110, gap: 14, maxWidth: 540, width: '100%', alignSelf: 'center' },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  mark: { backgroundColor: ink.black, width: 34, height: 34, borderRadius: 12, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  wordmark: { fontSize: 26, letterSpacing: -1.2, fontWeight: '800', color: ink.black },
  dayHeading: { flex: 1, gap: 5, paddingRight: 8 },
  comparison: { alignItems: 'flex-end', gap: 4 },
  percent: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 4, paddingHorizontal: 10, backgroundColor: ink.chalk, borderRadius: 16 },
  percentText: { fontSize: 14, fontWeight: '700', color: ink.black, fontVariant: ['tabular-nums'] },
  compareLabel: { fontSize: 11, color: ink.chalk, fontWeight: '500' },
  title: { fontSize: 32, letterSpacing: -1.4, fontWeight: '800', color: ink.black },
  badge: { backgroundColor: ink.soft, paddingVertical: 7, paddingHorizontal: 13, borderRadius: 18, color: ink.black, fontWeight: '600' },
  hero: { overflow: 'hidden', padding: 20, borderRadius: 24, backgroundColor: ink.black },
  light: { fontSize: 13, color: ink.chalk, fontWeight: '500' },
  count: { fontWeight: '700', color: 'white', fontSize: 48, marginVertical: 10, letterSpacing: -1 },
  track: { backgroundColor: ink.muted, borderRadius: 8, height: 8, marginBottom: 8 },
  fill: { backgroundColor: ink.paper, borderRadius: 8, height: 8 },
  metrics: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 18, flexWrap: 'wrap', gap: 8 },
  number: { color: 'white', fontWeight: '600', fontSize: 22, marginBottom: 4 },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  reload: { width: 44, height: 44, borderRadius: 22, backgroundColor: ink.card, borderWidth: 1, borderColor: ink.line, justifyContent: 'center', alignItems: 'center' },
  pressed: { backgroundColor: ink.soft },
  note: { color: ink.muted, textAlign: 'center', lineHeight: 19, paddingHorizontal: 8 },
});
