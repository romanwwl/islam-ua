import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useThemeSettings } from '../lib/settings';
import { hapticTap } from '../lib/haptics';
import { COLORS, LAYOUTS, THEME_IDS, THEME_NAMES, useTheme } from '../theme/ThemeProvider';
import { FONTS } from '../theme/tokens';
import { Icon } from './Icons';
import { ScreenTop } from './ScreenTop';
import { Toggle } from './Toggle';
import { Ar, Card, SectionHeader, Tap, Txt } from './ui';

const fonts = [
  ['scheherazade', 'Scheherazade', FONTS.arabic],
  ['amiri', 'Amiri', FONTS.amiri],
] as const;

type ChoiceProps = {
  label: string;
  selected: boolean;
  onSelect: () => void;
  children?: React.ReactNode;
};

function Choice({ label, selected, onSelect, children }: ChoiceProps) {
  const { colors } = useTheme();
  return (
    <Tap accessibilityRole="radio" accessibilityLabel={label} aria-checked={selected}
      onPress={() => { hapticTap(); onSelect(); }} style={styles.row}>
      <View style={styles.title}>
        <Txt style={{ fontWeight: selected ? '800' : '600' }}>{label}</Txt>
        {children}
      </View>
      {selected && <Icon name="checkmark" color={colors.accent} size={21} />}
    </Tap>
  );
}

export default function AppearanceSettings() {
  const router = useRouter();
  const { bottom } = useSafeAreaInsets();
  const t = useTheme();
  const settings = useThemeSettings();
  return (
    <View style={{ flex: 1 }}>
      <ScreenTop title="Оформление" onClose={() => router.canGoBack() ? router.back() : router.replace('/')} />
      <ScrollView contentContainerStyle={[styles.body, { paddingBottom: bottom + 32 }]}>
        <View>
          <SectionHeader>Стиль</SectionHeader>
          <Card style={styles.group}>
            {LAYOUTS.map(layout => (
              <Choice key={layout.id} label={layout.name} selected={layout.id === t.style.id} onSelect={() => t.setStyle(layout.id)}>
                <Txt kind="footnote" color="labelSecondary">{layout.desc}</Txt>
              </Choice>
            ))}
          </Card>
        </View>
        <View>
          <SectionHeader>Тема</SectionHeader>
          <View style={styles.grid}>
            {THEME_IDS.map(id => {
              const c = COLORS[id];
              const selected = settings.theme === id;
              return (
                <Tap key={id} accessibilityRole="radio" accessibilityLabel={THEME_NAMES[id]}
                  aria-checked={selected} onPress={() => { hapticTap(); t.setTheme(id); }}
                  style={[styles.swatch, { backgroundColor: c.bg, borderColor: selected ? t.colors.accent : t.colors.separator }]}>
                  <View style={[styles.sample, { backgroundColor: c.card }]}>
                    <View style={[styles.line, { backgroundColor: c.accent, width: '52%' }]} />
                    <View style={[styles.line, { backgroundColor: c.labelSecondary, width: '80%' }]} />
                  </View>
                  <View style={styles.caption}>
                    <Txt kind="subheadline" color={c.label} style={{ flex: 1, fontWeight: '700' }}>{THEME_NAMES[id]}</Txt>
                    {selected && <Icon name="checkmark" color={c.accent} size={18} />}
                  </View>
                </Tap>
              );
            })}
          </View>
        </View>
        <Card style={styles.group}>
          <View style={styles.row}>
            <Txt style={styles.title}>Узор на фоне</Txt>
            <Toggle value={t.pattern} onChange={t.setPattern} label="Узор на фоне" />
          </View>
          <View style={styles.row}>
            <View style={styles.title}>
              <Txt>Ночью — Полночь</Txt>
              <Txt kind="footnote" color="labelSecondary">С 21:00 до 6:00</Txt>
            </View>
            <Toggle value={t.nightMidnight} onChange={t.setNightMidnight} label="Ночью переключать на тему Полночь" />
          </View>
        </Card>
        <View>
          <SectionHeader>Арабский шрифт</SectionHeader>
          <Card style={styles.group}>
            {fonts.map(([key, label, family]) => (
              <Choice key={key} label={label} selected={key === t.arabicFont} onSelect={() => t.setArabicFont(key)}>
                <Ar style={{ fontFamily: family, fontSize: 26, lineHeight: 40, textAlign: 'left' }}>اللُّغَةُ الْعَرَبِيَّةُ</Ar>
              </Choice>
            ))}
          </Card>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  body: { padding: 18, paddingTop: 8, gap: 22, width: '100%', maxWidth: 600, alignSelf: 'center' },
  group: { padding: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 13, paddingVertical: 10, minHeight: 54 },
  title: { flex: 1, gap: 2 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10 },
  swatch: { width: '48.5%', borderWidth: 2, borderRadius: 18, padding: 12, gap: 9 },
  sample: { borderRadius: 10, padding: 10, gap: 6 },
  line: { height: 5, borderRadius: 3, opacity: 0.85 },
  caption: { flexDirection: 'row', alignItems: 'center', gap: 4 },
});
