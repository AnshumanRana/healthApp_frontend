import { requireOptionalNativeModule } from 'expo';
import { PermissionsAndroid, Platform, type Permission } from 'react-native';

export type Day = { steps?: number; meters?: number; kcal?: number };
export type History = Record<string, Day>;
const reader = requireOptionalNativeModule<{ read(days: number): Promise<History> }>('ActivityReader');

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

export function sample(today: Date): History {
  const data: History = {};
  calendar(today).flat().forEach((date, index) => {
    if (date > today && localKey(date) !== localKey(today)) return;
    const steps = 850 + ((index * 3719 + index * index * 71) % 12200);
    data[localKey(date)] = { steps, meters: steps * 0.74, kcal: steps * 0.043 };
  });
  return data;
}

export async function readPhone() {
  if (!reader) throw new Error('Install the native Stride build to read phone activity.');
  if (Platform.OS === 'android') {
    if (Number(Platform.Version) < 34) throw new Error('Phone activity requires Android 14 or later.');
    const permissions = ['READ_STEPS', 'READ_DISTANCE', 'READ_ACTIVE_CALORIES_BURNED']
      .map(name => ('android.permission.health.' + name) as Permission);
    const results = await PermissionsAndroid.requestMultiple(permissions);
    if (!Object.values(results).includes('granted')) {
      throw new Error('Allow activity access in Health Connect to view daily totals.');
    }
  }
  return reader.read(Platform.OS === 'android' ? 30 : 91);
}
