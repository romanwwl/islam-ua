import React, { useCallback, useState } from 'react';
import { Image, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { useTheme } from '../theme/ThemeProvider';
import { readRound, ROUND_SIZE } from '../lib/pictures';
import { hapticTap } from '../lib/haptics';
import { Tap, Txt } from './ui';
import { Icon } from './Icons';

export function PictureEntry() {
  const { colors } = useTheme();
  const router = useRouter();
  const [round, setRound] = useState(readRound);
  useFocusEffect(useCallback(() => { setRound(readRound()); }, []));
  const total = round?.questions.length ?? ROUND_SIZE;
  const count = round?.answers.length ?? 0;
  const caption = count === total ? 'Результат' : count ? `Продолжить · ${count}/${total}` : round?.review ? 'Повторить ошибки' : `Дом · ${total} слов`;
  return (
    <Tap accessibilityRole="button" accessibilityLabel={`Слово в картинках. ${caption}`}
      onPress={() => { hapticTap(); router.push('/pictures'); }}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 14, padding: 12, paddingRight: 18,
        borderRadius: 22, borderWidth: 1, backgroundColor: colors.card, borderColor: colors.separator }}>
      <Image source={require('../assets/home/house.jpg')} style={{width: 64, height: 64, borderRadius: 16, borderWidth: 5, borderColor: '#fff'}}/>
      <View style={{ flex: 1, gap: 3 }}>
        <Txt style={{ fontWeight: '800' }}>Слово в картинках</Txt>
        <Txt kind="footnote" color="labelSecondary">{caption}</Txt>
      </View>
      <Icon name="chevronRight" size={18} color={colors.accent}/>
    </Tap>
  );
}
