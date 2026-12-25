import { requireOptionalNativeModule } from 'expo';
import { PermissionsAndroid, Platform, type Permission } from 'react-native';

export type Day = { steps?: number; meters?: number; kcal?: number };
export type History = Record<string, Day>;
const reader = requireOptionalNativeModule<{
  getStepGoal(): number;
  setStepGoal(steps: number): void;
  needsAuthorization(): Promise<boolean>;
  requestAccess(): Promise<void>;
  read(days: number): Promise<History>;
  readHours(date: string): Promise<History>;
}>('ActivityReader');

export const defaultGoal = 8000;
export const maxGoal = 99999;

export function validGoal(value: number) {
  return Number.isInteger(value) && value > 0 && value <= maxGoal;
}

export function loadGoal() {
  const saved = reader?.getStepGoal?.() ?? 0;
  return validGoal(saved) ? saved : defaultGoal;
}

export function saveGoal(steps: number) {
  if (!validGoal(steps)) throw new Error('Invalid step goal.');
  if (!reader?.setStepGoal) throw new Error('Install the updated Stride build to save your goal.');
  reader.setStepGoal(steps);
}

export function localKey(date: Date) {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map(value => String(value).padStart(2, '0')).join('-');
}

export function calendar(today: Date) {
  const monday = new Date(today);
  monday.setHours(12, 0, 0, 0);
  monday.setDate(monday.getDate() - (monday.getDay() + 6) % 7);
  return Array.from({ length: 13 }, (_, week) =>
    Array.from({ length: 7 }, (_, day) => {
      const date = new Date(monday);
      date.setDate(date.getDate() + (week - 12) * 7 + day);
      return date;
    })
  );
}

// Compare Monday through today with the same weekdays in the preceding week.
export function weeklyStepChange(today: Date, history: History): number | null {
  const [previous, current] = calendar(today).slice(-2);
  const weekday = (today.getDay() + 6) % 7;
  let thisWeek = 0;
  let lastWeek = 0;
  for (let i = 0; i <= weekday; i++) {
    const steps = history[localKey(current[i])]?.steps;
    const prior = history[localKey(previous[i])]?.steps;
    if (steps == null || prior == null) return null;
    thisWeek += steps;
    lastWeek += prior;
  }
  return lastWeek > 0 ? (thisWeek - lastWeek) / lastWeek * 100 : null;
}

export function sample(today: Date): History {
  const data: History = {};
  calendar(today).flat().forEach((date, index) => {
    if (date > today && localKey(date) !== localKey(today)) return;
    const steps = 850 + ((index * 3719 + index * index * 71) % 12200);
    data[localKey(date)] = { steps, meters: steps * 0.74, kcal: steps * 0.043 };
  });
  return data;
}

// Only the labeled preview uses example morning and evening walks.
export function sampleHours(day: Day): Day[] {
  const walks = [0, 0, 0, 0, 0, 0, 3, 12, 8, 2, 1, 3, 9, 4, 3, 2, 4, 6, 16, 19, 5, 2, 1, 0];
  const total = walks.reduce((sum, weight) => sum + weight, 0);
  let cumulative = 0;
  const steps = day.steps ?? 0;
  return walks.map(weight => {
    const before = Math.round(cumulative * steps / total);
    cumulative += weight;
    return {
      steps: Math.round(cumulative * steps / total) - before,
      meters: (day.meters ?? 0) * weight / total,
    };
  });
}

export async function readPhone(automatic = false): Promise<History | null> {
  if (automatic && (Platform.OS !== 'ios' || !reader)) return null;
  if (!reader) throw new Error('Install the native Stride build to read phone activity.');
  if (Platform.OS === 'ios' && await reader.needsAuthorization()) {
    if (automatic) return null;
    await reader.requestAccess();
  }
  if (Platform.OS === 'android') {
    if (Number(Platform.Version) < 34) throw new Error('Phone activity requires Android 14 or later.');
    const permissions = ['READ_STEPS', 'READ_DISTANCE', 'READ_ACTIVE_CALORIES_BURNED']
      .map(name => ('android.permission.health.' + name) as Permission);
    const results = await PermissionsAndroid.requestMultiple(permissions);
    if (!Object.values(results).includes('granted')) {
      throw new Error('Allow activity access in Health Connect to view daily totals.');
    }
  }
  const history = await reader.read(Platform.OS === 'android' ? 30 : 91);
  for (const day of Object.values(history)) {
    if (day.steps != null) day.steps = Math.round(day.steps);
  }
  return history;
}

export async function readHours(key: string): Promise<Day[]> {
  if (!reader?.readHours) throw new Error('Rebuild Stride for hourly activity.');
  const hours = await reader.readHours(key);
  return Array.from({ length: 24 }, (_, hour) => hours[String(hour)] ?? {});
}
