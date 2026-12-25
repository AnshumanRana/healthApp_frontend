import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Keyboard, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { calendar, localKey, type History } from './activity';
import { ink } from './theme';

export function ActivitySearch({ today, history, select }: {
  today: Date;
  history: History;
  select: (key: string) => void;
}) {
  const [text, setText] = useState('');
  const query = text.trim().toLowerCase();
  const matches: { key: string; label: string; detail: string }[] = [];
  if (query) {
    const todayKey = localKey(today);
    for (const date of calendar(today).flat().reverse()) {
      const key = localKey(date);
      if (key > todayKey) continue;
      const day = history[key];
      const label = date.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
      const values = [];
      if (day?.steps != null) values.push(day.steps.toLocaleString() + ' steps');
      if (day?.meters != null) values.push((day.meters / 1000).toFixed(2) + ' km');
      if (day?.kcal != null) values.push(Math.round(day.kcal) + ' kcal');
      const shortDate = date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
      const terms = [key, label, shortDate, ...values, day?.steps, day?.meters != null ? 'distance' : '',
        day?.kcal != null ? 'calories' : '', key === todayKey ? 'today' : ''].join(' ').toLowerCase();
      if (terms.includes(query)) matches.push({ key, label, detail: values.join(' · ') });
      if (matches.length === 5) break;
    }
  }

  function choose(key: string) {
    Keyboard.dismiss();
    setText('');
    select(key);
  }

  return (
    <View style={styles.container}>
      <View style={styles.field}>
        <Ionicons name="search-outline" size={20} color={ink.muted} />
        <TextInput accessibilityLabel="Search activity by date or metric" placeholder="Search activity"
          placeholderTextColor={ink.muted} value={text} onChangeText={setText}
          returnKeyType="search" autoCorrect={false} style={styles.input}
          onSubmitEditing={() => { if (matches.length) choose(matches[0].key); }} />
        {!!text && <Pressable accessibilityRole="button" accessibilityLabel="Clear search"
          hitSlop={8} onPress={() => setText('')}>
          <Ionicons name="close-circle" color={ink.muted} size={19} />
        </Pressable>}
      </View>
      {!!query && <View style={styles.results}>
        {matches.length === 0 && <Text style={styles.detail}>No matches. Try a date, steps or distance.</Text>}
        {matches.map(({ key, label, detail }) => (
          <Pressable accessibilityRole="button" key={key} onPress={() => choose(key)} style={styles.result}>
            <Text style={styles.label}>{label}</Text>
            <Text style={styles.detail}>{detail || 'No reading'}</Text>
          </Pressable>
        ))}
      </View>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 8 },
  field: { flexDirection: 'row', backgroundColor: ink.card, alignItems: 'center',
    paddingHorizontal: 14, gap: 8, borderRadius: 26, borderWidth: 1, borderColor: ink.line },
  input: { flex: 1, minHeight: 46, padding: 0, color: ink.black, fontSize: 16 },
  results: { backgroundColor: ink.card, paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20 },
  result: { paddingVertical: 8, gap: 3 },
  label: { color: ink.black, fontSize: 15, fontWeight: '600' },
  detail: { color: ink.muted, fontSize: 13 },
});
