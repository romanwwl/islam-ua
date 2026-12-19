import React, { useCallback, useState } from 'react';
import { AppState, Image, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect, useRouter } from 'expo-router';
import { SafeAreaInsetsContext, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../theme/ThemeProvider';
import { MODE_KEYS, MODES, pendingSession, statsOf, type ModeKey } from '../lib/quiz';
import { dueAcross, getName, onProgress, streakDays } from '../lib/progress';
import { loadRaw, save } from '../lib/storage';
import { MIX_SIZE, points, readMix } from '../lib/mix';
import { hapticTap } from '../lib/haptics';
import { TAB_BAR_SPACE } from './TabBar';
import { Ar, Tap, Txt } from './ui';
import { Icon } from './Icons';
import { SymbolMark } from './OrbitArt';
import { PictureEntry } from './PictureEntry';
import { Flame, LayoutIcon, PracticeArt } from './PracticeArt';

// Retain the original layout picker while the two designs are being compared.
const ClassicLearn = require('../app/(tabs)/index.tsx').default as React.ComponentType;
export default function LearnTab() {
  const insets = useSafeAreaInsets();
  if (useTheme().style.id === 'focus') return <PracticeHome/>;
  return (<>
    <View style={{ paddingHorizontal: 16, paddingTop: insets.top + 10, marginBottom: 8 }}><GameEntries compact/></View>
    <SafeAreaInsetsContext.Provider value={{ ...insets, top: 0 }}>
      <View style={{ flex: 1, overflow: 'hidden' }}><ClassicLearn/></View>
    </SafeAreaInsetsContext.Provider>
  </>);
}

function GameEntries({ compact }: {compact?: boolean}) {
  const router = useRouter();
  return <View style={{gap: 9}}>
    <PictureEntry/>
    <Tap accessibilityRole="button" accessibilityLabel="Орбита слов. Категории за 60 секунд"
      onPress={() => { hapticTap(); router.push('/orbit'); }}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 18,
        minHeight: compact ? 54 : 78, borderRadius: 22, backgroundColor: '#101855', overflow: 'hidden' }}>
      <Image accessible={false} source={require('../assets/orbit.jpg')} resizeMode="stretch"
        style={{position:'absolute', left:0, bottom:'-30%', width:'100%', aspectRatio:1, opacity:.64}}/>
      <View style={{width: compact ? 34 : 52, alignItems: 'center'}}>
        <SymbolMark name="star" color="#FFDA87" size={compact ? 22 : 32}/>
      </View>
      <View style={{flex: 1, gap: 2}}>
        <Txt color="#FFFFFF" style={styles.bold}>Орбита слов</Txt>
        {!compact && <Txt kind="footnote" color="#CEDAFF">Категории · 60 секунд</Txt>}
      </View>
      <Icon name="chevronRight" size={18} color="#FFF"/>
    </Tap>
  </View>;
}

const lessons: Record<ModeKey, [string, string, string]> = {
  alphabet: ['ب', '#DEE6FF', '#2649DC'],
  numbers: ['١٢', '#FFEBCC', '#AC5700'],
  dict: ['بَيْت', '#D4F6ED', '#007761'],
  spell: ['ك+ت', '#F0E3FF', '#7940CE'],
  missing: ['ـ؟ـ', '#FFE1E8', '#BF305B'],
  harakat: ['بَ', '#D7F1FF', '#0873AD'],
};
const listKey = 'islamua_practice_list';

function PracticeHome() {
  const { width, height, fontScale } = useWindowDimensions();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useTheme();
  const [list, setList] = useState(() => loadRaw(listKey, false));
  const rows = list || width < 345 || fontScale > 1.2;
  const [, refresh] = useState(0);
  useFocusEffect(useCallback(() => {
    const update = () => refresh(n => n + 1);
    update();
    const stop = onProgress(update);
    const sub = AppState.addEventListener('change', state => { if (state === 'active') update(); });
    const timer = setInterval(update, 60000);
    return () => { stop(); sub.remove(); clearInterval(timer); };
  }, []));
  const mix = readMix();
  const count = mix?.choices.length ?? 0;
  const complete = count === MIX_SIZE;
  const name = getName();
  const pending = pendingSession('review');
  const source = Object.fromEntries(MODE_KEYS.map(m => [m, { items: MODES[m].data, idOf: MODES[m].id }]));
  const due = pending ? pending.total - pending.pos : dueAcross(source).length;
  const streak = streakDays();
  function open(mode: ModeKey | 'review') {
    hapticTap();
    if (mode === 'spell') router.push('/spell');
    else router.push({ pathname: '/quiz', params: { mode } });
  }
  const compact = !rows && height - insets.top - insets.bottom < 815;
  const artSize = Math.min(compact ? 142 : 189, width * (width < 355 || fontScale > 1.15 ? .32 : .43));
  return (
    <ScrollView contentContainerStyle={[styles.body, compact && { gap: 10 }, { paddingTop: insets.top + 14, paddingBottom: TAB_BAR_SPACE + insets.bottom + 8 }]} showsVerticalScrollIndicator={false}>
      <View style={styles.top}>
        <Image source={require('../assets/icon.png')} style={styles.logo} />
        <Txt style={styles.brand}>Kalimo</Txt>
        <Tap accessibilityRole="button" accessibilityLabel={`Серия дней: ${streak}. Профиль`} onPress={() => router.navigate('/profile')}
          style={[styles.streak, { backgroundColor: colors.card, borderColor: colors.separator }]}>
          <Flame/><Txt style={styles.bold}>{streak}</Txt>
        </Tap>
        <Tap accessibilityRole="button" accessibilityLabel="Оформление" onPress={() => router.navigate('/profile')} style={styles.icon}>
          <Icon name="sliders" size={24}/>
        </Tap>
      </View>
      {!!name && <Txt kind="title" style={styles.bold} numberOfLines={2}>Мархаба, {name}!</Txt>}
      <Tap accessibilityRole="button" accessibilityLabel={complete ? 'Результат микса дня' : count ? 'Продолжить микс дня' : 'Начать микс дня'}
        onPress={() => { hapticTap(); router.push('/mix'); }} scale={0.985} style={styles.hero}>
        <LinearGradient colors={['#202FD8','#304EFF','#357AF7']} start={{ x: 0, y: 1 }} end={{ x: 1, y: 0 }} style={[styles.banner, compact && { minHeight: 142 }]}>
          <View style={{ flex: 1, gap: 4, paddingVertical: 14 }}>
            <Txt color="#FFFFFF" style={styles.heroTitle}>Микс дня</Txt>
            <Txt color="#EDF1FF" kind="footnote" style={{fontWeight: '600'}}>
              {complete && mix ? `Верно: ${points(mix)} из ${MIX_SIZE}` : count ? `Пройдено ${count} из ${MIX_SIZE}` : `${MIX_SIZE} вопросов`}
            </Txt>
            <View style={styles.action}>
              <Txt kind="subheadline" color="#2038CD" style={[styles.bold, { flexShrink: 1 }]} numberOfLines={1} adjustsFontSizeToFit>{complete ? 'Результат' : count ? 'Продолжить' : 'Начать'}</Txt>
              <Icon name="arrowRight" size={18} color="#2038CD" strokeWidth={2.5}/>
            </View>
          </View>
          <View pointerEvents="none" style={{marginRight: -12}}><PracticeArt size={artSize}/></View>
        </LinearGradient>
      </Tap>
      {due > 0 && <Tap style={[styles.review, {backgroundColor: colors.card, borderColor: colors.separator}]} accessibilityRole="button" onPress={() => open('review')}>
        <Icon name="calendar" color={colors.accent}/>
        <Txt kind="subheadline" style={[styles.bold, { flex: 1 }]}>{pending ? 'Продолжить повторение' : 'К повторению'} · {due}</Txt>
        <Icon name="chevronRight" color={colors.accent} size={16}/>
      </Tap>}
      <View style={styles.heading}>
        <Txt kind="title" style={[styles.bold, { flex: 1 }]}>Упражнения</Txt>
        {width >= 345 && fontScale <= 1.2 && <Tap accessibilityRole="button" accessibilityLabel={list ? 'Показать сеткой' : 'Показать списком'} style={styles.icon}
          onPress={() => { hapticTap(); save(listKey, !list); setList(!list); }}>
          <LayoutIcon rows={!list} color={colors.labelSecondary}/>
        </Tap>}
      </View>
      <GameEntries/>
      <View style={styles.grid}>
        {MODE_KEYS.map(mode => {
          const [glyph, bg, fg] = lessons[mode] ?? [MODES[mode].glyph, '#dee6ff', '#2649dc'];
          const stat = statsOf(mode);
          const paused = pendingSession(mode);
          const progress = stat.total ? stat.seen / stat.total : 0;
          const caption = paused ? `Продолжить · ${paused.pos}/${paused.total}` : `${stat.seen} из ${stat.total}`;
          return (
            <Tap key={mode} onPress={() => open(mode)} accessibilityRole="button" accessibilityLabel={`${MODES[mode].title}, ${caption}`}
              style={[styles.tile, rows ? styles.row : styles.cell, compact && { padding: 10, gap: 6 }, { backgroundColor: colors.card, borderColor: colors.separator }]}>
              <View style={[styles.mark, { backgroundColor: bg }]}>
                <Ar bold color={fg} style={[styles.glyph, {fontSize: mode === 'spell' ? 17 : mode === 'dict' ? 22 : 30}]} allowFontScaling={false} numberOfLines={1} adjustsFontSizeToFit>{glyph}</Ar>
              </View>
              <View style={rows ? {flex: 1} : undefined}>
                <Txt kind="subheadline" style={styles.mode}>{MODES[mode].title}</Txt>
                <Txt kind="caption" color={paused ? 'accent' : 'labelSecondary'} style={{fontWeight: '600'}}>{caption}</Txt>
                <View style={[styles.track, {backgroundColor: colors.fill}]}>
                  <View style={{width: `${progress * 100}%`, backgroundColor: isDark ? bg : fg, height: 4, borderRadius: 2}}/>
                </View>
              </View>
              <View style={rows ? undefined : styles.arrow}><Icon name="chevronRight" size={15} color={colors.labelTertiary}/></View>
            </Tap>
          );
        })}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  body: { width: '100%', maxWidth: 600, alignSelf: 'center', paddingHorizontal: 18, gap: 14 },
  top: { flexDirection: 'row', gap: 9, alignItems: 'center', marginBottom: 4 },
  logo: { width: 39, height: 39, borderRadius: 12 },
  brand: { flex: 1, fontSize: 27, lineHeight: 36, letterSpacing: -1.4, fontWeight: '800' },
  bold: { fontWeight: '800' },
  streak: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 13, minHeight: 44, borderRadius: 23, borderWidth: 1 },
  icon: { alignItems: 'center', justifyContent: 'center', width: 44, height: 44, marginRight: -8 },
  hero: { borderRadius: 26, backgroundColor: '#283eef', boxShadow: '0 7px 15px rgba(37, 64, 222, 0.16)' },
  banner: { paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center', borderRadius: 26, overflow: 'hidden', minHeight: 160 },
  heroTitle: { fontSize: 26, lineHeight: 35, letterSpacing: -1, fontWeight: '800' },
  action: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, maxWidth: '100%', minHeight: 42, marginTop: 14, borderRadius: 15, backgroundColor: '#fff' },
  review: { borderRadius: 19, minHeight: 60, flexDirection: 'row', alignItems: 'center', padding: 15, gap: 12, borderWidth: 1 },
  heading: { flexDirection: 'row', alignItems: 'center', marginBottom: -6 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  tile: { padding: 13, borderWidth: 1, borderRadius: 21, gap: 9, boxShadow: '0 3px 6px rgba(38, 54, 114, .04)' },
  cell: { flexBasis: '45%', flexGrow: 1 },
  row: { width: '100%', flexDirection: 'row', alignItems: 'center', gap: 14 },
  mark: { width: 46, height: 44, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  glyph: { textAlign: 'center', lineHeight: 44 },
  mode: { fontSize: 16, fontWeight: '800', lineHeight: 22, marginBottom: 4 },
  arrow: { position: 'absolute', top: 26, right: 14 },
  track: { overflow: 'hidden', marginTop: 10, height: 4, borderRadius: 4 },
});
