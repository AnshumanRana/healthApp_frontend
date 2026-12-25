import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, useRef, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { localKey, type History } from './activity';
import { Grain, ink } from './theme';

function range(week: Date[]) {
  const start = week[0];
  const end = week[6];
  const differentYear = start.getFullYear() !== end.getFullYear();
  const first = start.toLocaleDateString(undefined, {
    month: 'long', day: 'numeric', year: differentYear ? 'numeric' : undefined,
  });
  const last = start.getMonth() === end.getMonth()
    ? end.getDate() + ', ' + end.getFullYear()
    : end.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  return first + ' – ' + last;
}

export function WeekCalendar({ weeks, index, today, history, selected, select, goal }: {
  weeks: Date[][];
  index: number;
  today: string;
  history: History;
  selected: string;
  select: (date: string) => void;
  goal: number;
}) {
  const [width, setWidth] = useState(0);
  const list = useRef<FlatList<Date[]>>(null);

  useEffect(() => {
    if (width) list.current?.scrollToOffset({ offset: index * width, animated: false });
  }, [index, width]);

  function showWeek(next: number) {
    if (next < 0 || next >= weeks.length || next === index) return;
    const weekday = weeks[index].findIndex(date => localKey(date) === selected);
    const key = localKey(weeks[next][Math.max(0, weekday)]);
    select(key > today ? today : key);
  }

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Pressable accessibilityRole="button" accessibilityLabel="Previous week"
          disabled={index === 0} onPress={() => showWeek(index - 1)} style={styles.arrow}>
          <Ionicons name="chevron-back" size={19} color={index ? ink.black : ink.line} />
        </Pressable>
        <Text adjustsFontSizeToFit numberOfLines={1} style={styles.range}>{range(weeks[index])}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Next week"
          disabled={index === weeks.length - 1} onPress={() => showWeek(index + 1)} style={styles.arrow}>
          <Ionicons name="chevron-forward" size={19} color={index === weeks.length - 1 ? ink.line : ink.black} />
        </Pressable>
      </View>
      <View onLayout={event => setWidth(event.nativeEvent.layout.width)}>
        {width > 0 && (
          <FlatList ref={list} key={width} horizontal pagingEnabled showsHorizontalScrollIndicator={false}
            data={weeks} keyExtractor={week => localKey(week[0])} initialScrollIndex={index}
            getItemLayout={(_, i) => ({ index: i, length: width, offset: i * width })}
            onMomentumScrollEnd={event => showWeek(Math.round(event.nativeEvent.contentOffset.x / width))}
            renderItem={({ item: week }) => (
              <View style={[styles.week, { width }]}>
                {week.map(date => {
                  const key = localKey(date);
                  const steps = history[key]?.steps;
                  const future = key > today;
                  const current = key === selected;
                  const reached = steps != null && steps >= goal;
                  const reading = steps == null ? 'No reading' : steps.toLocaleString() + ' steps';
                  return (
                    <Pressable key={key} accessibilityRole="button" disabled={future}
                      accessibilityState={{ selected: current, disabled: future }}
                      accessibilityLabel={key + ', ' + (future ? 'Upcoming' : reading)}
                      style={styles.cell} onPress={() => select(key)}>
                      <Text style={[styles.weekday, current && styles.bold]}>
                        {date.toLocaleDateString(undefined, { weekday: 'short' }).slice(0, 3)}
                      </Text>
                      <View style={[styles.dot, !future && steps == null && styles.missing,
                        future && styles.future, current && styles.selected]}>
                        {current && <Grain dark />}
                        <Text style={[styles.date, future && styles.faded, current && styles.inverse]}>
                          {date.getDate()}
                        </Text>
                      </View>
                      <View style={styles.indicator}>
                        {reached ? <Ionicons name="checkmark" size={15} color={ink.black} /> :
                          !future && steps != null && <View style={styles.track}>
                            <View style={[styles.fill, { width: `${Math.min(100, steps / goal * 100)}%` }]} />
                          </View>}
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            )} />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: ink.card, borderRadius: 24, paddingHorizontal: 10, paddingVertical: 8 },
  header: { flexDirection: 'row', alignItems: 'center', marginBottom: 5 },
  range: { flex: 1, textAlign: 'center', fontSize: 17, fontWeight: '700', color: ink.black },
  arrow: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  week: { flexDirection: 'row' },
  cell: { flex: 1, alignItems: 'center', gap: 5 },
  weekday: { fontSize: 12, fontWeight: '500', color: ink.muted },
  bold: { fontWeight: '700', color: ink.black },
  dot: { width: '92%', maxWidth: 40, aspectRatio: 1, alignItems: 'center', justifyContent: 'center',
    backgroundColor: ink.soft, borderRadius: 24, overflow: 'hidden' },
  date: { fontSize: 15, fontWeight: '600', color: ink.black },
  missing: { backgroundColor: ink.card, borderColor: ink.line, borderStyle: 'dashed', borderWidth: 1 },
  future: { backgroundColor: ink.paper },
  selected: { backgroundColor: ink.black, borderWidth: 0 },
  faded: { color: '#a1a1a1' },
  inverse: { color: ink.card },
  indicator: { height: 16, alignItems: 'center', justifyContent: 'center', width: '100%' },
  track: { width: '60%', height: 4, borderRadius: 3, backgroundColor: ink.soft },
  fill: { height: 4, borderRadius: 3, backgroundColor: ink.graphite },
});
