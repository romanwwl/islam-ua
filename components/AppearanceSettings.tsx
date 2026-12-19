import React from 'react';
import { Alert, Platform, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { Redirect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useThemeSettings } from '../lib/settings';
import { hapticTap } from '../lib/haptics';
import { resetProgress } from '../lib/progress';
import { COLORS, LAYOUTS, THEME_IDS, THEME_NAMES, useTheme } from '../theme/ThemeProvider';
import { FONTS } from '../theme/tokens';
import { Icon } from './Icons';
import { TAB_BAR_SPACE } from './TabBar';
import { Toggle } from './Toggle';
import { Ar, Button, Card, Row, SectionHeader, Tap, Txt } from './ui';

// Старые ссылки ведут прямо на вкладку с настройками.
export function AppearanceRedirect() {
  return <Redirect href="/profile" />;
}

const fonts = [
  ['scheherazade', 'Scheherazade', FONTS.arabic],
  ['amiri', 'Amiri', FONTS.amiri],
] as const;

function confirmReset() {
  Alert.alert('Сбросить прогресс?', 'Все ответы и выученные слова будут удалены. Это нельзя отменить.', [
    { text: 'Отмена', style: 'cancel' },
    { text: 'Сбросить', style: 'destructive', onPress: resetProgress },
  ]);
}

function LayoutPreview({ id }: { id: string }) {
  const { colors } = useTheme();
  return (
    <View style={styles.preview} accessible={false}>
      {id === 'focus' && <View style={styles.banner} />}
      <View style={styles.tiles}>
        {['#5687FA', '#F4AB51', '#26B699', '#9E76EF'].map(color => (
          <View key={color} style={[styles.tile, { height: id === 'focus' ? 8 : 13,
            backgroundColor: id === 'focus' ? colors.fillStrong : color }]} />
        ))}
      </View>
      {id === 'dial' ? <View style={styles.dots}>
        <View style={[styles.dot, { backgroundColor: colors.accent }]} />
        <View style={[styles.dot, { backgroundColor: colors.labelSecondary }]} />
      </View> : <View style={[styles.pill, { backgroundColor: colors.fillStrong }]}>
        <View style={[styles.pillFill, { backgroundColor: colors.accent }]} />
      </View>}
    </View>
  );
}

export default function AppearanceSettings() {
  const { top, bottom } = useSafeAreaInsets();
  const { width, fontScale } = useWindowDimensions();
  const t = useTheme();
  const settings = useThemeSettings();
  const backgroundLabel = t.id === 'sapphire' ? 'Свечение фона' : 'Узор на фоне';
  const wideText = width / fontScale < 315;
  const choice = (selected: boolean) => ({
    backgroundColor: t.colors.card, borderColor: selected ? t.colors.accent : t.colors.separator,
  });
  return (
    <ScrollView contentContainerStyle={[styles.body, { paddingTop: top + 12, paddingBottom: bottom + TAB_BAR_SPACE }]}>
      <Txt style={styles.heading} accessibilityRole="header">Оформление</Txt>
      <View>
        <SectionHeader>Стиль</SectionHeader>
        <View style={[styles.grid, wideText && styles.stack]}>
          {LAYOUTS.map(layout => {
            const selected = layout.id === t.style.id;
            return (
              <Tap key={layout.id} accessibilityRole="radio" accessibilityLabel={layout.name} aria-checked={selected}
                onPress={() => { hapticTap(); t.setStyle(layout.id); }}
                style={[styles.option, choice(selected), wideText && styles.horizontal]}>
                <LayoutPreview id={layout.id} />
                <Txt kind="footnote" style={styles.name}>{layout.name}</Txt>
              </Tap>
            );
          })}
        </View>
      </View>
      <View>
        <SectionHeader>Тема</SectionHeader>
        <View style={styles.swatches}>
          {THEME_IDS.map(id => {
            const c = COLORS[id];
            const selected = settings.theme === id;
            return (
              <Tap key={id} accessibilityRole="radio" accessibilityLabel={THEME_NAMES[id]}
                aria-checked={selected} onPress={() => { hapticTap(); t.setTheme(id); }}
                style={[styles.swatch, { width: wideText ? '100%' : '48.7%', backgroundColor: c.bg,
                  borderColor: selected ? t.colors.accent : t.colors.separator }]}>
                <View style={[styles.badge, { backgroundColor: c.accent }]}>
                  {selected && <Icon name="checkmark" color={c.onAccent} size={17} strokeWidth={3} />}
                </View>
                <Txt kind="subheadline" color={c.label} style={styles.name}>{THEME_NAMES[id]}</Txt>
              </Tap>
            );
          })}
        </View>
      </View>
      <View>
        <SectionHeader>Арабский шрифт</SectionHeader>
        <View style={[styles.grid, wideText && styles.stack]}>
          {fonts.map(([key, label, family]) => (
            <Tap key={key} accessibilityRole="radio" accessibilityLabel={label} aria-checked={key === t.arabicFont}
              onPress={() => { hapticTap(); t.setArabicFont(key); }} style={[styles.option, choice(key === t.arabicFont), wideText && styles.horizontal]}>
              <Ar style={{ fontFamily: family, fontSize: 26, lineHeight: 38, textAlign: 'center' }}>العَرَبِيَّة</Ar>
              <Txt kind="footnote" style={styles.name}>{label}</Txt>
            </Tap>
          ))}
        </View>
      </View>
      <Card style={{ paddingVertical: 4 }}>
        <View style={styles.row}>
          <Txt style={{ flex: 1 }}>{backgroundLabel}</Txt>
          <Toggle value={t.pattern} onChange={t.setPattern} label={backgroundLabel} />
        </View>
        <View style={[styles.row, { borderTopWidth: StyleSheet.hairlineWidth, borderColor: t.colors.separator }]}>
          <View style={{ flex: 1 }}>
            <Txt>Ночью — Полночь</Txt>
            <Txt kind="footnote" color="labelSecondary">С 21:00 до 6:00</Txt>
          </View>
          <Toggle value={t.nightMidnight} onChange={t.setNightMidnight} label="Ночью переключать на тему Полночь" />
        </View>
      </Card>
      {/* Аккаунт и справка */}
      <View>
        <SectionHeader>Аккаунт</SectionHeader>
        <Card style={{ padding: 0 }}>
          <Row first title="Вход и синхронизация" detail="Скоро" />
        </Card>
        <Txt kind="footnote" color="labelSecondary" style={styles.note}>Прогресс хранится на этом устройстве. С появлением аккаунта он будет синхронизироваться между телефоном и сайтом.</Txt>
      </View>

      <View>
        <SectionHeader>Справка</SectionHeader>
        <Card style={{ gap: 8 }}>
          <Txt kind="callout">Элемент считается выученным после верных ответов в три разных дня — приложение само предложит, что повторить.</Txt>
          <Txt kind="callout" color="labelSecondary">Транскрипция: қ — ق, з̃ — ذ, с̃ — ث, ж — ج, ` — ع, ' — хамза; долгие «ии», «уу» удваиваются.</Txt>
        </Card>
        <View style={{ alignItems: 'center', paddingTop: 12 }}>
          <Button variant="plain" title="Сбросить прогресс" onPress={confirmReset} />
          <Txt kind="caption" color="labelTertiary">Kalimo 2.0 · {Platform.OS === 'ios' ? 'iOS' : Platform.OS}</Txt>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  body: { paddingHorizontal: 16, gap: 12, width: '100%', maxWidth: 600, alignSelf: 'center' },
  heading: { fontSize: 26, lineHeight: 34, letterSpacing: -0.7, fontWeight: '800' },
  grid: { flexDirection: 'row', gap: 8 },
  stack: { flexDirection: 'column' },
  horizontal: { flexDirection: 'row', flex: 0, gap: 16 },
  option: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 5, paddingVertical: 9, paddingHorizontal: 3, borderRadius: 17, borderWidth: 2 },
  name: { fontWeight: '700', flexShrink: 1, textAlign: 'center' },
  preview: { width: 52, gap: 3 },
  banner: { height: 7, borderRadius: 3, backgroundColor: '#3253FC' },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: 3 },
  tile: { width: 24, borderRadius: 3 },
  dots: { flexDirection: 'row', alignSelf: 'center', gap: 16, height: 6 },
  dot: { width: 6, height: 6, borderRadius: 3 },
  pill: { borderRadius: 6, width: 42, height: 6, alignSelf: 'center' },
  pillFill: { borderRadius: 6, width: '50%', height: 6 },
  swatches: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 8 },
  swatch: { minHeight: 46, flexDirection: 'row', alignItems: 'center', gap: 9, paddingHorizontal: 11, paddingVertical: 6, borderRadius: 16, borderWidth: 2 },
  badge: { width: 23, height: 23, alignItems: 'center', justifyContent: 'center', borderRadius: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 7, minHeight: 48 },
  note: { paddingHorizontal: 16, paddingTop: 6 },
});
