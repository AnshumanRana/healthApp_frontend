import { Image, StyleSheet, View } from 'react-native';

export const ink = {
  paper: '#f6f6f4',
  card: '#ffffff',
  black: '#191919',
  graphite: '#424242',
  muted: '#606060',
  line: '#d6d6d4',
  soft: '#ebebe9',
  chalk: '#f1f1ef',
};

export function Grain({ dark = false }: { dark?: boolean }) {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Image source={require('../assets/grain.png')} resizeMode="cover"
        accessible={false} style={{ width: '100%', height: '100%', opacity: dark ? 0.27 : 0.065 }} />
    </View>
  );
}
