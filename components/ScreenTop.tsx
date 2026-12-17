import React from 'react';
import { View, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Txt, Tap } from './ui';
import { Icon } from './Icons';
import { useTheme } from '../theme/ThemeProvider';

type Props = { title: string; counter?: string; onClose: () => void; progress?: number };

export function ScreenTop({ title, counter, onClose, progress }: Props) {
  const { top } = useSafeAreaInsets();
  const { colors } = useTheme();
  const percent = Math.max(0, Math.min(100, progress ?? 0));
  return (
    <View style={{ paddingTop: top }}>
      <View style={styles.row}>
        <Tap onPress={onClose} accessibilityRole="button" accessibilityLabel="Закрыть"
          style={[styles.close, { backgroundColor: colors.card, borderColor: colors.separator }]}>
          <Icon name={counter ? 'xmark' : 'chevronLeft'} size={19} />
        </Tap>
        <Txt kind="headline" style={styles.title} numberOfLines={1} adjustsFontSizeToFit>{title}</Txt>
        {counter && <Txt kind="footnote" color="labelSecondary" style={styles.count}>{counter}</Txt>}
      </View>
      {progress !== undefined && (
        <View accessibilityRole="progressbar" accessibilityLabel="Прогресс" accessibilityValue={{min: 0, max: 100, now: Math.round(percent)}}
          style={[styles.bar, { backgroundColor: colors.fill }]}>
          <View style={{ height: 7, borderRadius: 4, backgroundColor: colors.accent, width: `${percent}%` }} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, gap: 12 },
  title: { flex: 1, fontWeight: '800', fontSize: 19, lineHeight: 26 },
  count: { fontWeight: '700', fontVariant: ['tabular-nums'] },
  close: { width: 44, height: 44, borderRadius: 16, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  bar: { height: 7, marginHorizontal: 18, borderRadius: 4, overflow: 'hidden', marginBottom: 6 },
});
