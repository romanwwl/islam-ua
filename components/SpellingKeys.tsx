import React from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { KEYBOARD } from '../lib/spelling';
import { useTheme } from '../theme/ThemeProvider';
import { RADIUS, SIZE } from '../theme/tokens';
import { Ar, Txt } from './ui';

type Props = {
  hardcore: boolean;
  tiles: string[];
  used: number[];
  disabled: boolean;
  onKey: (ch: string, index: number) => void;
};

export function SpellingKeys({ hardcore, tiles, used, disabled, onKey }: Props) {
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  // Leave breathing room around wide letters like ض on compact phones.
  const keySize = Math.min(24, Math.floor(width / 16));
  function key(ch: string, i: number) {
    const taken = !hardcore && used.includes(i);
    return (
      <Pressable key={i} onPress={() => onKey(ch, i)} disabled={taken || disabled}
        accessibilityRole="button" accessibilityLabel={`Буква ${ch}`}
        style={({ pressed }) => [styles.key, hardcore ? styles.compact : styles.tile,
          { backgroundColor: pressed ? colors.fillStrong : colors.card, opacity: taken ? 0.3 : 1 },
          pressed && { transform: [{ scale: 0.94 }] }]}>
        <Ar color="label" allowFontScaling={false} style={{ fontSize: hardcore ? keySize : 32,
          lineHeight: undefined, flexShrink: 0, textAlign: 'center' }}>{ch}</Ar>
      </Pressable>
    );
  }
  if (!hardcore) return <View style={styles.tiles}>{tiles.map(key)}</View>;
  return (
    <View style={{ gap: 5, marginHorizontal: -8 }}>
      {KEYBOARD.map(row => <View key={row} style={styles.row}>{[...row].map(key)}</View>)}
    </View>
  );
}

export function SpellingOrder({ letters }: { letters: string }) {
  const { colors } = useTheme();
  return (
    <View style={styles.order} accessible accessibilityLabel={`Справа налево: ${[...letters].join(', ')}`}>
      {[...letters].map((ch, i) => (
        <View key={i} style={[styles.step, { backgroundColor: colors.card }]}>
          <Txt color="accent" kind="caption" style={{ fontWeight: '800' }}>{i + 1}</Txt>
          <Ar allowFontScaling={false} color="label" style={{ fontSize: 27, lineHeight: undefined }}>{ch}</Ar>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  tiles: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 10 },
  row: { direction: 'ltr', flexDirection: 'row', justifyContent: 'center', gap: 3 },
  key: { alignItems: 'center', justifyContent: 'center' },
  compact: { flex: 1, maxWidth: 52, height: 51, borderRadius: 8 },
  tile: { width: SIZE['letter-tile'], height: SIZE['letter-tile'], borderRadius: RADIUS.tile + 4 },
  order: { direction: 'ltr', flexDirection: 'row-reverse', justifyContent: 'center', gap: 6 },
  step: { flex: 1, maxWidth: 54, alignItems: 'center', paddingVertical: 8, borderRadius: 12 },
});
