import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Image, Keyboard, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { defaultGoal, maxGoal, saveGoal, validGoal, type History } from './activity';
import { Grain, ink } from './theme';
import { ProfileCalendar } from './ProfileCalendar';

const person = {
  name: 'Aarav Mehta',
  portrait: require('../assets/profile.png'),
  heightCm: 178,
  weightKg: 72,
};

function StepButton({ delta, steps, onChange }: {
  delta: number;
  steps: number;
  onChange: (value: string) => void;
}) {
  const disabled = !validGoal(steps) || !validGoal(steps + delta);
  return (
    <Pressable accessibilityRole="button" disabled={disabled}
      accessibilityLabel={delta < 0 ? 'Subtract 500 steps' : 'Add 500 steps'}
      onPress={() => onChange(String(steps + delta))}
      style={[styles.circle, disabled && styles.disabled]}>
      <Ionicons name={delta < 0 ? 'remove' : 'add'} size={25} color={ink.black} />
    </Pressable>
  );
}

export function Profile({ goal, onSave, history, today, preview }: {
  goal: number;
  onSave: (steps: number) => void;
  history: History;
  today: Date;
  preview: boolean;
}) {
  const [editing, setEditing] = useState(false);
  return (
    <ScrollView keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets
      contentContainerStyle={styles.content}>
      <Text style={styles.title}>Profile</Text>
      <View style={styles.card}>
        <View style={styles.identity}>
          <Image source={person.portrait} style={styles.portrait} accessible={false} />
          <View style={styles.nameBlock}>
            <Text style={styles.name}>{person.name}</Text>
            <Text style={styles.label}>Walking &amp; running</Text>
          </View>
        </View>
        <View style={styles.stats}>
          <View style={styles.stat}>
            <Text style={styles.label}>Height</Text>
            <Text style={styles.value}>{person.heightCm} <Text style={styles.unit}>cm</Text></Text>
          </View>
          <View style={[styles.stat, styles.middle]}>
            <Text style={styles.label}>Weight</Text>
            <Text style={styles.value}>{person.weightKg} <Text style={styles.unit}>kg</Text></Text>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel="Edit daily step goal"
            accessibilityState={{ expanded: editing }} onPress={() => setEditing(!editing)} style={styles.stat}>
            <View style={styles.goalLabel}>
              <Text style={styles.label}>Step goal</Text>
              <Ionicons name={editing ? 'chevron-up' : 'pencil'} size={13} color={ink.muted} />
            </View>
            <Text style={styles.value}>{goal.toLocaleString()}</Text>
          </Pressable>
        </View>
        {editing && <GoalEditor goal={goal} onSave={value => {
          onSave(value);
          setEditing(false);
        }} />}
      </View>
      <ProfileCalendar today={today} history={history} goal={goal} preview={preview} />
    </ScrollView>
  );
}

function GoalEditor({ goal, onSave }: { goal: number; onSave: (steps: number) => void }) {
  const [draft, setDraft] = useState(String(goal));
  const [message, setMessage] = useState('');
  const steps = Number(draft);
  const valid = /^\d+$/.test(draft) && validGoal(steps);
  const canSave = valid && steps !== goal;

  function edit(text: string) {
    setDraft(text);
    setMessage('');
  }

  function save() {
    if (!canSave) return;
    Keyboard.dismiss();
    try {
      saveGoal(steps);
      onSave(steps);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not save your goal. Try again.');
    }
  }

  return (
    <View style={styles.editor}>
      <Text style={styles.heading}>Daily step goal</Text>
      <View style={styles.controls}>
        <StepButton delta={-500} steps={steps} onChange={edit} />
        <View style={styles.entry}>
          <TextInput accessibilityLabel="Daily step goal" value={draft} onChangeText={edit}
            keyboardType="number-pad" selectTextOnFocus placeholder="—" placeholderTextColor={ink.muted}
            onSubmitEditing={save} style={styles.input} />
          <Text style={styles.caption}>steps per day</Text>
        </View>
        <StepButton delta={500} steps={steps} onChange={edit} />
      </View>
      <View style={styles.choices}>
        {[5000, defaultGoal, 10000].map(value => (
          <Pressable key={value} accessibilityRole="button" accessibilityState={{ selected: steps === value }}
            onPress={() => edit(String(value))} style={[styles.choice, steps === value && styles.selected]}>
            <Text style={styles.choiceText}>{value.toLocaleString()}</Text>
          </Pressable>
        ))}
      </View>
      <Text style={styles.caption}>This goal applies to all days in Summary and Training.</Text>
      <Pressable accessibilityRole="button" accessibilityState={{ disabled: !canSave }}
        disabled={!canSave} onPress={save} style={[styles.save, !canSave && styles.disabled]}>
        <Grain dark />
        <Text style={styles.action}>Save goal</Text>
      </Pressable>
      <Text accessibilityLiveRegion="polite" style={styles.caption}>
        {!valid ? 'Enter a whole number from 1 to ' + maxGoal.toLocaleString() + '.' :
          message || 'Current goal · ' + goal.toLocaleString() + ' steps'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { width: '100%', maxWidth: 540, alignSelf: 'center', padding: 18, paddingBottom: 110, gap: 18 },
  title: { fontSize: 32, fontWeight: '800', letterSpacing: -1.4, color: ink.black },
  card: { backgroundColor: ink.card, borderRadius: 24, padding: 18, gap: 18 },
  identity: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  portrait: { width: 76, height: 76, borderRadius: 38, backgroundColor: ink.soft },
  nameBlock: { flex: 1, gap: 4 },
  name: { fontSize: 24, fontWeight: '700', letterSpacing: -0.8, color: ink.black },
  stats: { flexDirection: 'row', borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: ink.line, paddingTop: 16 },
  stat: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 6, minHeight: 48 },
  middle: { borderLeftWidth: StyleSheet.hairlineWidth, borderRightWidth: StyleSheet.hairlineWidth, borderColor: ink.line },
  value: { fontWeight: '700', fontSize: 19, color: ink.black },
  unit: { color: ink.muted, fontSize: 13, fontWeight: '500' },
  label: { fontSize: 13, color: ink.muted, fontWeight: '500' },
  goalLabel: { flexDirection: 'row', alignItems: 'center', gap: 4, flexWrap: 'wrap', justifyContent: 'center' },
  editor: { gap: 16, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: ink.line, paddingTop: 16 },
  heading: { fontSize: 21, fontWeight: '700', color: ink.black },
  controls: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  circle: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center', backgroundColor: ink.soft },
  entry: { flex: 1, alignItems: 'center', gap: 4 },
  input: { width: '100%', padding: 0, textAlign: 'center', color: ink.black, fontSize: 38, fontWeight: '700', fontVariant: ['tabular-nums'] },
  caption: { color: ink.muted, textAlign: 'center', fontSize: 14, lineHeight: 20 },
  choices: { flexDirection: 'row', gap: 8 },
  choice: { flex: 1, minHeight: 44, justifyContent: 'center', alignItems: 'center', borderRadius: 22, borderColor: ink.line, borderWidth: 1 },
  selected: { backgroundColor: ink.soft, borderColor: ink.black },
  choiceText: { fontSize: 15, fontWeight: '600', color: ink.black },
  save: { padding: 16, borderRadius: 16, backgroundColor: ink.black, alignItems: 'center', overflow: 'hidden' },
  action: { color: ink.card, fontSize: 16, fontWeight: '600' },
  disabled: { opacity: 0.45 },
});
