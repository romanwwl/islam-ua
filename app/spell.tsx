/* «Собери слово»: по переводу и транскрипции собрать слово из плиток или на арабской клавиатуре. */
import React, { useState } from 'react';
import { ScrollView, View, StyleSheet } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ScreenTop } from '../components/ScreenTop';
import { Card, Txt, Ar, Button, Tap } from '../components/ui';
import { Icon } from '../components/Icons';
import { useTheme } from '../theme/ThemeProvider';
import { MODES } from '../lib/quiz';
import { tilesFor, type SpellWord } from '../lib/spelling';
import { pickDeck, record } from '../lib/progress';
import { hapticCorrect, hapticWrong, hapticTap } from '../lib/haptics';
import { loadRaw, save } from '../lib/storage';
import { SpellingKeys, SpellingOrder } from '../components/SpellingKeys';
import { SPACE } from '../theme/tokens';

const cfg = MODES.spell;
const modeKey = 'islamua_spell_hardcore';
const newDeck = () => pickDeck('spell', cfg.data as SpellWord[], cfg.id, cfg.round);

export default function Spell() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const [deck, setDeck] = useState<SpellWord[]>(newDeck);
  const [pos, setPos] = useState(0);
  const [hardcore, setHardcore] = useState(() => loadRaw<boolean>(modeKey, false) === true);
  const [built, setBuilt] = useState<{ ch: string; index: number }[]>([]);
  const [state, setState] = useState<'build' | 'ok' | 'wrong' | 'reveal'>('build');
  const [results, setResults] = useState<boolean[]>([]);
  const [finished, setFinished] = useState(false);

  const w = deck[pos];
  const word = built.map(key => key.ch).join('');
  const target = w?.sk ?? '';
  const score = results.filter(Boolean).length;
  const revealed = state === 'reveal';
  const solution = revealed || state === 'ok';

  // Record only the first attempt. Viewing the answer makes this a review word.
  function firstAttempt(correct: boolean) {
    if (results[pos] !== undefined) return;
    setResults([...results, correct]);
    record('spell', w.ar, correct);
  }
  function tap(ch: string, index: number) {
    if (state !== 'build' || (!hardcore && built.some(key => key.index === index))) return;
    setBuilt([...built, { ch, index }]);
    const attempt = word + ch;
    if (attempt.length < target.length) { hapticTap(); return; }
    const correct = attempt === target;
    firstAttempt(correct);
    setState(correct ? 'ok' : 'wrong');
    if (correct) hapticCorrect(); else hapticWrong();
  }
  function reveal() {
    hapticTap();
    firstAttempt(false);
    setState('reveal');
  }
  function retry() { setBuilt([]); setState('build'); }
  function changeMode(value: boolean) {
    if (value === hardcore) return;
    hapticTap();
    setHardcore(value);
    save(modeKey, value);
    // A keyboard entry can contain letters that have no corresponding tile.
    if (state === 'build' || state === 'wrong') retry();
    else setBuilt([]);
  }
  function next() {
    if (pos + 1 >= deck.length) { setFinished(true); return; }
    setPos(p => p + 1); retry();
  }
  function restart() { setDeck(newDeck()); setPos(0); retry(); setResults([]); setFinished(false); }

  return (
    <View style={{ flex: 1 }}>
      <ScreenTop title="Собери слово" counter={`${finished ? deck.length : pos + 1} / ${deck.length}`} onClose={() => router.back()} progress={(finished ? deck.length : pos) / deck.length * 100} />
      <ScrollView contentContainerStyle={{ padding: SPACE[16], paddingBottom: insets.bottom + 32, gap: 14 }} showsVerticalScrollIndicator={false}>
        {!finished && w ? (
          <Animated.View key={pos} entering={FadeInDown.duration(220)} style={{ gap: 14 }}>
            <View style={[styles.switcher, { backgroundColor: colors.fill }]}>
              {['Обычный', 'Хардкор'].map((label, i) => {
                const selected = hardcore === (i === 1);
                return (
                  <Tap key={label} accessibilityRole="button" accessibilityState={{ selected }}
                    onPress={() => changeMode(i === 1)} style={[styles.mode, selected && { backgroundColor: colors.card }]}>
                    <Txt kind="subheadline" color={selected ? 'accent' : 'labelSecondary'} style={{ fontWeight: '800' }}>{label}</Txt>
                  </Tap>
                );
              })}
            </View>
            <Card style={[styles.card, revealed && { borderColor: colors.accent, borderWidth: 2 }, state === 'ok' && { borderColor: colors.correct, borderWidth: 2 }, state === 'wrong' && { borderColor: colors.wrong, borderWidth: 2 }]}>
              <View style={{ alignItems: 'center', gap: 2 }}>
                <Txt kind="headline">{w.tr}</Txt>
                <Txt kind="subheadline" color="labelSecondary">{w.ru}</Txt>
              </View>
              <Ar kind="arWord" color={solution ? 'arabic' : 'label'} allowFontScaling={false}
                style={styles.word}>{solution ? w.ar : word || '…'}</Ar>
              <Txt kind="subheadline" accessibilityLiveRegion="polite" style={{ textAlign: 'center' }}
                color={revealed ? 'accent' : state === 'ok' ? 'correct' : state === 'wrong' ? 'wrong' : 'labelSecondary'}>
                {revealed ? 'Порядок букв справа налево' : state === 'ok' ? 'Верно!' : state === 'wrong'
                  ? 'Не так — попробуйте ещё раз' : `${word.length} из ${target.length} букв`}
              </Txt>
            </Card>

            {revealed ? <SpellingOrder letters={target}/> :
              <SpellingKeys hardcore={hardcore} tiles={hardcore ? [] : tilesFor(w)} used={built.map(key => key.index)}
                disabled={state !== 'build'} onKey={tap}/>}

            {state === 'ok' ? <Button title={pos + 1 >= deck.length ? 'Результат →' : 'Дальше →'} onPress={next}/>
              : revealed ? <Button title="Собрать самому" onPress={retry}/>
              : <View style={styles.nextrow}>
                  {state === 'wrong'
                    ? <Button title="Ещё раз" onPress={retry} style={{ flexGrow: 1 }}/>
                    : <Tap onPress={() => setBuilt(b => b.slice(0, -1))} disabled={!built.length}
                        accessibilityRole="button" accessibilityLabel="Стереть букву"
                        style={[styles.backBtn, { backgroundColor: colors.fill, opacity: built.length ? 1 : 0.4 }]}>
                        <Icon name="backspace" size={22}/>
                      </Tap>}
                  <Button variant="gray" title="Показать ответ" onPress={reveal} style={{ flexGrow: 1 }}/>
                </View>}

            {revealed && <Txt kind="footnote" color="labelSecondary" style={{ textAlign: 'center' }}>Слово добавлено к повторению</Txt>}
            <View style={styles.stats}>
              <Stat n={String(score)} label="верно" />
              <Stat n={results.length ? Math.round(score / results.length * 100) + '%' : '—'} label="точность" />
              <Stat n={String(deck.length - pos - (state === 'ok' ? 1 : 0))} label="осталось" />
            </View>
            <View style={{ alignItems: 'flex-end' }}><Button variant="plain" small title="Начать заново" onPress={restart} /></View>
          </Animated.View>
        ) : (
          <Animated.View entering={FadeInDown.duration(260)} style={styles.result}>
            <Txt style={[styles.pct, { color: colors.accent }]}>{Math.round(score / deck.length * 100)}%</Txt>
            <Txt kind="title">{score === deck.length ? 'Все слова собраны!' : score >= deck.length * 0.7 ? 'Хорошо!' : 'Есть куда расти'}</Txt>
            <Txt kind="subheadline" color="labelSecondary">Собрано с первой попытки {score} из {deck.length}</Txt>
            <View style={{ gap: 10, width: '100%', paddingTop: 16 }}>
              <Button title="Ещё раунд" onPress={restart} />
              <Button variant="gray" title="К разделам" onPress={() => router.back()} />
            </View>
          </Animated.View>
        )}
      </ScrollView>
    </View>
  );
}

function Stat({ n, label }: { n: string; label: string }) {
  return (
    <View style={{ flex: 1, alignItems: 'center', gap: 2 }}>
      <Txt kind="title" style={{ fontWeight: '700', fontVariant: ['tabular-nums'] }}>{n}</Txt>
      <Txt kind="caption" color="labelSecondary">{label}</Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  switcher: { flexDirection: 'row', padding: 4, borderRadius: 18 },
  mode: { flex: 1, minHeight: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 14 },
  card: { alignItems: 'center', gap: 4, paddingVertical: SPACE[16] },
  word: { textAlign: 'center', fontSize: 43, lineHeight: undefined, minHeight: 78 },
  nextrow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10 },
  backBtn: { width: 50, height: 50, borderRadius: 25, alignItems: 'center', justifyContent: 'center' },
  stats: { flexDirection: 'row', paddingTop: 8 },
  result: { alignItems: 'center', gap: 6, paddingTop: 48 },
  pct: { fontSize: 72, lineHeight: 80, fontWeight: '700', fontVariant: ['tabular-nums'] },
});
