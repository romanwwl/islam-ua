import React, { useEffect, useRef, useState } from 'react';
import { Image, ScrollView, StyleSheet, View, useWindowDimensions, type ScrollViewInstance } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '../components/Icons';
import { Ar, Button, Tap, Txt } from '../components/ui';
import { homeWords, type HomeId } from '../data/homeWords';
import { hapticCorrect, hapticTap, hapticWrong } from '../lib/haptics';
import { missed, newRound, readRound, saveRound, submit } from '../lib/pictures';
import { loadRaw, save } from '../lib/storage';
import { useTheme } from '../theme/ThemeProvider';

const langKey = 'islamua_picture_language';
const copy = {
  ru: { home: 'Дома', close: 'Закрыть', skip: 'Не знаю', next: 'Дальше', result: 'Результат',
    correct: 'Верно', wrong: 'Ошибка', more: 'Новый раунд', retry: 'Повторить ошибки', done: 'Раунд завершён',
    perfect: 'Без ошибок!', review: 'Повторение', goal: 'Выберите картинку', progress: 'Прогресс' },
  en: { home: 'At home', close: 'Close', skip: 'I don’t know', next: 'Next', result: 'Results',
    correct: 'Correct', wrong: 'Incorrect', more: 'New round', retry: 'Retry missed words', done: 'Round complete',
    perfect: 'Perfect round!', review: 'Review', goal: 'Choose the picture', progress: 'Progress' },
};

export default function Pictures() {
  const router = useRouter();
  const { colors, isDark } = useTheme();
  const { width, height } = useWindowDimensions();
  const { top, bottom } = useSafeAreaInsets();
  const [lang, setLang] = useState<'en' | 'ru'>(() => loadRaw<string>(langKey, 'ru') === 'en' ? 'en' : 'ru');
  const t = copy[lang];
  const [round, setRound] = useState(() => readRound() ?? newRound());
  const [pos, setPos] = useState(round.answers.length);
  const locked = useRef(false);
  const scroll = useRef<ScrollViewInstance>(null);
  const total = round.questions.length;
  const errors = missed(round);
  const q = round.questions[pos];
  const word = q && homeWords[q.target];
  const selected = round.answers[pos];
  const answered = pos < round.answers.length;
  const available = height - top - bottom;
  const small = available < 710;
  const gap = small ? 10 : 14;
  const side = Math.floor(Math.min((width - 36 - gap) / 2, 230, Math.max(112, (available - (small ? 328 : 372)) / 2)));
  const fontSize = Math.min(small ? 51 : 64, (Math.min(width, 510) - 48) / Math.max(4.3, (word?.ar.normalize('NFD').replace(/\p{M}/gu, '').length ?? 1) * .55));
  useEffect(() => { if (!round.answers.length) saveRound(round); }, [round]);
  function choose(id: HomeId | null) {
    if (answered || locked.current) return;
    locked.current = true;
    setRound(submit(round, id));
    if (id === q.target) hapticCorrect(); else hapticWrong();
  }
  function advance(next: number) {
    locked.current = false;
    setPos(next);
    scroll.current?.scrollTo({y: 0, animated: false});
  }
  function restart(ids?: HomeId[]) {
    setRound(newRound(ids));
    advance(0);
  }
  const close = () => router.canGoBack() ? router.back() : router.replace('/');
  return (
    <View style={{ flex: 1, paddingTop: top, paddingBottom: bottom }}>
      <View style={s.container}>
        <View style={s.nav}>
          <Tap accessibilityRole="button" accessibilityLabel={t.close} onPress={close}
            style={[s.close, { backgroundColor: colors.card, borderColor: colors.separator }]}>
            <Icon name="xmark" size={21} strokeWidth={2.4}/>
          </Tap>
          <View style={s.title}>
            <Icon name="house" color={colors.accent} size={20}/>
            <Txt numberOfLines={1} adjustsFontSizeToFit style={[s.bold, {flexShrink: 1}]}>{round.review ? t.review : t.home}</Txt>
          </View>
          <View style={[s.toggle, { backgroundColor: colors.fill }]}>
            {(['ru','en'] as const).map(l =>
              <Tap key={l} accessibilityLabel={l === 'ru' ? 'Русский' : 'English'} accessibilityRole="button"
                accessibilityState={{ selected: lang === l }} hitSlop={{ top: 5, bottom: 5 }}
                onPress={() => { hapticTap(); setLang(l); save(langKey, l); }}
                style={[s.language, lang === l && { backgroundColor: colors.card, boxShadow: '0 1px 4px rgba(0,0,40,.1)' }]}>
                <Txt kind="footnote" color={lang === l ? 'accent' : 'labelSecondary'} style={s.bold}>{l.toUpperCase()}</Txt>
              </Tap>)}
          </View>
        </View>
        <View style={s.meter}>
          <View accessibilityRole="progressbar" accessibilityLabel={t.progress}
            accessibilityValue={{ min: 0, max: total, now: Math.min(pos + 1, total) }}
            style={[s.track, { backgroundColor: colors.fill }]}>
            <View style={{ width: `${100 * Math.min(pos + 1, total) / total}%`, height: 8, backgroundColor: colors.accent, borderRadius: 5 }}/>
          </View>
          <Txt kind="footnote" style={s.bold}>{Math.min(pos + 1, total)}<Txt kind="footnote" color="labelSecondary"> / {total}</Txt></Txt>
        </View>
      </View>
      <ScrollView key={q ? 'quiz' : 'results'} ref={scroll} showsVerticalScrollIndicator={false}
        contentContainerStyle={[s.container, { flexGrow: 1, paddingBottom: 12 }]}>
        {q ? <>
          <View style={[s.prompt, { minHeight: small ? 111 : 147 }]}>
            <Ar bold allowFontScaling={false} numberOfLines={1} adjustsFontSizeToFit
              style={{ textAlign: 'center', fontSize, lineHeight: fontSize * 1.65 }}>{word.ar}</Ar>
            <Txt color="labelSecondary" style={s.sound}>{lang === 'en' ? word.latin : word.cyrillic}</Txt>
          </View>
          <View style={{ gap, alignSelf: 'center' }} key={pos}>
            {[0, 2].map(start => (
              <View key={start} style={{ flexDirection: 'row', gap }}>
                {q.options.slice(start, start+2).map(id => {
                  const correct = answered && id === q.target;
                  const wrong = answered && id === selected && !correct;
                  const edge = correct ? '#0BA677' : wrong ? '#E54659' : undefined;
                  const item = homeWords[id];
                  return (
                    <Tap key={id} accessibilityRole="button" accessibilityLabel={item[lang] +
                      (correct ? ', ' + t.correct : wrong ? ', ' + t.wrong : '')}
                      disabled={answered} onPress={() => choose(id)} scale={.94}
                      style={[s.tile, { width: side, height: side, borderWidth: edge ? 3 : 1,
                        borderColor: edge ?? (isDark ? '#FFFFFF' : colors.separator),
                        opacity: answered && !edge ? .52 : 1 }]}>
                      <Image accessible={false} source={item.image} resizeMode="contain" fadeDuration={0}
                        style={{ width: side * .82, height: side * .82 }}/>
                      {edge && <View style={[s.check, { backgroundColor: edge }]}>
                        <Icon name={correct ? 'checkmark' : 'xmark'} color="#fff" size={18} strokeWidth={3}/>
                      </View>}
                    </Tap>
                  );
                })}
              </View>
            ))}
          </View>
          <View style={[s.footer, { minHeight: small ? 87 : 112 }]}>
            {answered ? <View style={s.feedback}>
              <View style={{flex: 1, gap: 3}} accessibilityLiveRegion="polite">
                <Txt kind="footnote" color={selected === q.target ? 'correct' : selected ? 'wrong' : 'labelSecondary'} style={s.bold}>
                  {selected === q.target ? t.correct : selected ? t.wrong : t.skip}
                </Txt>
                <Txt style={[s.bold, {fontSize: 19}]}>{word[lang]}</Txt>
              </View>
              <Tap accessibilityRole="button" onPress={() => advance(pos + 1)} style={[s.next, {backgroundColor: colors.accent}]}>
                <Txt color="onAccent" style={s.bold}>{pos+1 === total ? t.result : t.next}</Txt>
                <Icon name="arrowRight" size={19} color={colors.onAccent}/>
              </Tap>
            </View> : <>
              <Txt color="labelSecondary" kind="subheadline">{t.goal}</Txt>
              <Tap accessibilityRole="button" style={s.skip} onPress={() => choose(null)}>
                <Txt color="accent" style={s.bold}>{t.skip}</Txt>
              </Tap>
            </>}
          </View>
        </> : <View style={s.results}>
          <Txt style={s.score} color="accent">{total - errors.length} / {total}</Txt>
          <Txt style={s.done}>{errors.length ? t.done : t.perfect}</Txt>
          {!!errors.length && <Button title={t.retry} onPress={() => restart(errors)}/>}
          <Button title={t.more} variant={errors.length ? 'gray' : 'filled'} onPress={() => restart()}/>
          {errors.map(id => {
            const item = homeWords[id];
            return (
              <View key={id} style={[s.error, { backgroundColor: colors.card }]}>
                <Image source={item.image} style={{ width: 64, height: 64, borderRadius: 14 }}/>
                <View style={{flex: 1}}>
                  <Ar bold style={{textAlign: 'left', fontSize: 27, lineHeight: 44}}>{item.ar}</Ar>
                  <Txt kind="footnote" color="labelSecondary">{lang === 'en' ? item.latin : item.cyrillic} · {item[lang]}</Txt>
                </View>
              </View>
            );
          })}
        </View>}
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  container: { width: '100%', maxWidth: 510, alignSelf: 'center', paddingHorizontal: 18 },
  nav: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 9, paddingBottom: 10 },
  title: { flexDirection: 'row', alignItems: 'center', gap: 7, flex: 1, paddingLeft: 13 },
  close: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 22, borderWidth: 1 },
  bold: { fontWeight: '800' },
  toggle: { flexDirection: 'row', padding: 3, borderRadius: 20 },
  language: { width: 44, height: 32, alignItems: 'center', justifyContent: 'center', borderRadius: 17 },
  meter: { flexDirection: 'row', gap: 14, alignItems: 'center' },
  track: { flex: 1, height: 8, borderRadius: 5 },
  prompt: { alignItems: 'center', justifyContent: 'center', flexGrow: 1, paddingBottom: 14 },
  sound: { fontWeight: '600', fontSize: 21, lineHeight: 29, textAlign: 'center' },
  tile: { alignItems: 'center', justifyContent: 'center', borderRadius: 26, backgroundColor: '#fff',
    boxShadow: '0 4px 0 rgba(29, 48, 120, .085), 0 8px 18px rgba(35, 57, 125, .055)' },
  check: { position: 'absolute', top: 7, right: 7, width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  footer: { flexGrow: .75, alignItems: 'center', justifyContent: 'center', paddingTop: 14, gap: 4 },
  feedback: { minHeight: 71, width: '100%', flexDirection: 'row', gap: 10, alignItems: 'center', paddingHorizontal: 4 },
  next: { flexDirection: 'row', gap: 8, alignItems: 'center', paddingHorizontal: 17, minHeight: 54, borderRadius: 19 },
  skip: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: 22, minHeight: 46 },
  results: { gap: 12, paddingVertical: 28 },
  score: { textAlign: 'center', fontSize: 48, lineHeight: 66, fontWeight: '800' },
  done: { fontSize: 23, lineHeight: 32, fontWeight: '800', textAlign: 'center', marginBottom: 12 },
  error: { padding: 12, borderRadius: 20, flexDirection: 'row', gap: 14, alignItems: 'center' },
});
