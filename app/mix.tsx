import React, { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, View, type ScrollViewInstance } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '../components/Icons';
import { ScreenTop } from '../components/ScreenTop';
import { Ar, Button, Card, Tap, Txt } from '../components/ui';
import { playLetter } from '../lib/audio';
import { hapticCorrect, hapticWrong } from '../lib/haptics';
import { answerMix, newMix, points, readMix, saveMix } from '../lib/mix';
import { TATWEEL } from '../lib/spelling';
import { useTheme } from '../theme/ThemeProvider';

function displayPrompt(prompt: string) {
  const gap = TATWEEL.repeat(3);
  if (!prompt.includes(gap)) return prompt;
  const [left, right] = prompt.split(gap);
  return <>{left}<Text style={styles.blank}>{gap}</Text>{right}</>;
}

const prompts = {
  alphabet: 'Как называется буква?', dict: 'Как переводится слово?', numbers: 'Какое это число?',
  missing: 'Какая буква пропущена?', harakat: 'Как правильно огласовать?',
};

export default function MixScreen() {
  const router = useRouter();
  const { bottom } = useSafeAreaInsets();
  const { colors } = useTheme();
  const scroller = useRef<ScrollViewInstance>(null);
  const [mix, setMix] = useState(() => readMix() ?? newMix());
  const [pos, setPos] = useState(mix.choices.length);
  useEffect(() => { if (mix.choices.length === 0) saveMix(mix); }, [mix]);
  const lock = useRef(false);
  const q = mix.questions[pos];
  const total = mix.questions.length;
  const choice = mix.choices[pos];
  const answered = choice !== undefined;
  const isArabic = q?.kind === 'missing' || q?.kind === 'harakat';
  const close = () => router.canGoBack() ? router.back() : router.replace('/');
  function choose(value: string) {
    if (answered || lock.current) return;
    lock.current = true;
    setMix(answerMix(mix, value));
    if (value === q.answer) hapticCorrect(); else hapticWrong();
  }
  function advance(next: number) {
    lock.current = false;
    setPos(next);
    scroller.current?.scrollTo({ y: 0, animated: false });
  }

  return (
    <View style={{ flex: 1 }}>
      <ScreenTop title="Микс дня" onClose={close} counter={`${Math.min(pos+1, total)} / ${total}`}
        progress={100 * mix.choices.length / total} />
      <ScrollView ref={scroller} onContentSizeChange={() => { if (answered) scroller.current?.scrollToEnd({ animated: true }); }}
        contentContainerStyle={[styles.body, { paddingBottom: bottom + 32 }]}>
        {q ? <>
          <Txt kind="headline" style={styles.prompt}>{prompts[q.kind]}</Txt>
          <Card style={styles.face}>
            <Ar kind={q.kind === 'alphabet' ? 'arLetter' : 'arText'} bold style={{ fontSize: q.kind === 'alphabet' ? 76 : 46, lineHeight: q.kind === 'alphabet' ? 110 : 72, textAlign: 'center' }}>{displayPrompt(q.prompt)}</Ar>
            {q.hint && <Txt color="labelSecondary">{q.hint}</Txt>}
            {q.audio && <Button small variant="gray" title="Слушать" icon={<Icon name="speaker" color={colors.accent} size={18}/>} onPress={() => playLetter(q.audio)}/>}
          </Card>
          {q.options.map((option, i) => {
            const correct = answered && option === q.answer;
            const wrong = answered && option === choice && !correct;
            const ink = correct ? colors.correct : wrong ? colors.wrong : colors.label;
            return (
              <Tap key={i} accessibilityRole="button" disabled={answered}
                accessibilityLabel={option + (correct ? ', верно' : wrong ? ', ошибка' : '')}
                onPress={() => choose(option)}
                style={[styles.option, { backgroundColor: colors.card, borderColor: correct || wrong ? ink : colors.separator }]}>
                {isArabic ? <Ar color={ink} style={styles.arabic}>{option}</Ar>
                  : <Txt color={ink} style={styles.label}>{option}</Txt>}
                {(correct || wrong) && <Icon name={correct ? 'checkmark' : 'xmark'} color={ink}/>}
              </Tap>
            );
          })}
          {answered && <>
            <Txt accessibilityLiveRegion="polite" color="correct" style={styles.label}>
              {choice === q.answer ? 'Верно!' : 'Правильный ответ — ' + q.answer}
            </Txt>
            <Button title={pos + 1 === total ? 'Результат' : 'Дальше'} onPress={() => advance(pos+1)} />
          </>}
        </> : <>
          <Card style={styles.face}>
            <Txt color="accent" style={styles.score}>{points(mix)} / {total}</Txt>
            <Txt kind="headline">Микс дня завершён</Txt>
          </Card>
          <Button title="К упражнениям" onPress={close}/>
          <Button variant="gray" title="Новый микс" onPress={() => { setMix(newMix()); advance(0); }} />
          {points(mix) < total && <Txt kind="title" style={styles.prompt}>Разбор ошибок</Txt>}
          {mix.questions.map((question,i) => question.answer === mix.choices[i] ? null :
            <Card key={i} style={{ alignItems: 'center', gap: 4 }}>
              <Ar>{displayPrompt(question.prompt)}</Ar>
              <Txt color="wrong">Ваш ответ — {mix.choices[i]}</Txt>
              <Txt color="correct">Верно — {question.answer}</Txt>
            </Card>)}
        </>}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  body: { width: '100%', maxWidth: 580, alignSelf: 'center', padding: 18, gap: 11 },
  blank: { backgroundColor: '#DCE5FF', color: '#263ADA', textDecorationLine: 'underline' },
  prompt: { textAlign: 'center', fontWeight: '800', marginVertical: 8 },
  face: { alignItems: 'center', justifyContent: 'center', minHeight: 158, gap: 12, marginBottom: 6 },
  option: { flexDirection: 'row', minHeight: 57, borderRadius: 18, borderWidth: 1.5, alignItems: 'center', paddingHorizontal: 14, paddingVertical: 7 },
  label: { flexShrink: 1, width: '100%', textAlign: 'center', fontWeight: '700' },
  arabic: { flex: 1, textAlign: 'center', fontSize: 30, lineHeight: 44 },
  score: { fontSize: 48, lineHeight: 64, letterSpacing: -2, fontWeight: '800' },
});
