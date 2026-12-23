/* Базовые элементы по дизайн-системе: текст, арабский текст, карточка, заголовок секции, нажимаемое с пружиной. */
import React from 'react';
import { Text, View, Pressable, StyleSheet, type TextProps, type ViewProps, type PressableProps, type StyleProp, type ViewStyle, type TextStyle } from 'react-native';
import Animated, { useSharedValue, useAnimatedStyle, withSpring } from 'react-native-reanimated';
import { useTheme } from '../theme/ThemeProvider';
import { TYPE, SPACE, RADIUS, FONTS } from '../theme/tokens';
import LETTER_METRICS from '../data/letter-metrics.json';

const LETTER_OFFSETS: Record<string, Record<string, number>> = LETTER_METRICS;

type TypeKey = keyof typeof TYPE;

/* Текст интерфейса. kind — стиль из дизайн-системы, color — ключ цвета темы или любой цвет. */
export function Txt({ kind = 'body', color = 'label', style, children, ...rest }: TextProps & { kind?: TypeKey; color?: string }) {
  const { colors, ui } = useTheme();
  const t = TYPE[kind] as { fontSize: number; lineHeight: number; fontWeight: TextStyle['fontWeight']; letterSpacing?: number };
  const c = (colors as Record<string, string>)[color] ?? color;
  const rounded = kind === 'countdown' || kind === 'countdownUnit';
  // вес может прийти и через style — шрифт стиля подбираем по итоговому весу
  const flat = StyleSheet.flatten(style) as TextStyle | undefined;
  const weight = flat?.fontWeight ?? t.fontWeight;
  const family = rounded ? FONTS.rounded : ui(weight);
  // A larger inline Arabic letter needs a taller first line than its Russian caption.
  const hasInlineText = Array.isArray(children) && children.some(child => React.isValidElement(child) && child.type === Text);
  return (
    <Text
      {...rest}
      style={[{ fontSize: t.fontSize, lineHeight: hasInlineText ? undefined : t.lineHeight, fontWeight: t.fontWeight, letterSpacing: t.letterSpacing ?? 0, color: c, fontFamily: family, fontVariant: rounded ? ['tabular-nums'] : undefined }, style, family ? { fontFamily: family } : null]}
    >{children}</Text>
  );
}

/* Арабский текст: шрифт темы, RTL, цвет arabic (или свой) */
export function Ar({ kind = 'arText', color = 'arabic', bold = false, style, children, ...rest }: TextProps & { kind?: TypeKey; color?: string; bold?: boolean }) {
  const { colors, fontArabic, fontArabicBold } = useTheme();
  const t = TYPE[kind] as { fontSize: number; lineHeight: number };
  const c = (colors as Record<string, string>)[color] ?? color;
  const family = bold ? fontArabicBold : fontArabic;
  // A fixed lineHeight clips the tall stems/dots of bundled Arabic fonts on iOS.
  // For the large quiz letter, keep the font's natural line box and center its
  // visible ink in a stable frame, independently of the glyph's baseline.
  const offset = kind === 'arLetter' && typeof children === 'string' ? LETTER_OFFSETS[family]?.[children] : undefined;
  if (offset !== undefined) {
    const flat = StyleSheet.flatten(style) as TextStyle | undefined;
    const size = typeof flat?.fontSize === 'number' ? flat.fontSize : t.fontSize;
    return (
      <View style={{ height: Math.ceil(size * 1.4), alignItems: 'center', justifyContent: 'center', overflow: 'visible' }}>
        <Text {...rest} allowFontScaling={false} style={[{ fontFamily: family, fontSize: size, color: c, writingDirection: 'rtl', textAlign: 'center' }, style,
          { lineHeight: undefined, flexShrink: 0, transform: [{ translateY: offset * size }] }]}>{children}</Text>
      </View>
    );
  }
  // iOS can crop marks above/below the baseline with tight fixed line heights.
  // Keep the complete shaped word together and use the font's own vertical metrics.
  const marked = typeof children === 'string' && /[آأؤإئً-ٰٟ]/u.test(children);
  return (
    <Text {...rest} style={[{ fontFamily: family, fontSize: t.fontSize, lineHeight: t.lineHeight, color: c,
      writingDirection: 'rtl', textAlign: 'right' }, style, marked && { lineHeight: undefined }]}>{children}</Text>
  );
}

/* Карточка на фоне — сплошная заливка card, скругление 26 */
export function Card({ style, strong = false, children, ...rest }: ViewProps & { strong?: boolean }) {
  const { colors, style: st, r, isDark, id } = useTheme();
  const k = st.cards;
  const look: ViewStyle =
    k === 'glass' ? { backgroundColor: strong ? colors.fillStrong : colors.glassSelected, borderWidth: 1, borderColor: colors.separator }
    : k === 'outlined' ? { backgroundColor: strong ? colors.fill : 'transparent', borderWidth: 1, borderColor: isDark ? 'rgba(255,255,255,0.22)' : 'rgba(0,0,0,0.14)' }
    : k === 'flat' ? { backgroundColor: strong ? colors.fillStrong : colors.fill }
    : k === 'none' ? { backgroundColor: strong ? colors.fill : 'transparent', borderRadius: 0, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.separator }
    : { backgroundColor: strong ? colors.cardStrong : colors.card };
  return <View {...rest} style={[{ borderRadius: r(RADIUS.card), padding: SPACE[16] }, look,
    id === 'sapphire' && k === 'solid' && styles.surface, style]}>{children}</View>;
}

/* Подпись секции капителью над карточкой */
export function SectionHeader({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[{ paddingHorizontal: 2, paddingBottom: 10 }, style]}>
      <Txt kind="footnote" color="labelSecondary" style={{ fontSize: 18, lineHeight: 26, fontWeight: '800' }}>{children}</Txt>
    </View>
  );
}

/* Нажимаемое с пружинным сжатием 0.97 */
const AnimatedPressable = Animated.createAnimatedComponent(Pressable);
export function Tap({ style, children, scale = 0.97, ...rest }: PressableProps & { scale?: number; style?: StyleProp<ViewStyle>; children?: React.ReactNode }) {
  const sv = useSharedValue(1);
  const a = useAnimatedStyle(() => ({ transform: [{ scale: sv.value }] }));
  return (
    <AnimatedPressable
      {...rest}
      onPressIn={e => { sv.value = withSpring(scale, { damping: 18, stiffness: 320 }); rest.onPressIn?.(e); }}
      onPressOut={e => { sv.value = withSpring(1, { damping: 18, stiffness: 320 }); rest.onPressOut?.(e); }}
      style={[a, style]}
    >{children}</AnimatedPressable>
  );
}

/* Капсульная кнопка: filled | gray | plain */
export function Button({ title, variant = 'filled', small = false, disabled, icon, onPress, style }: { title: string; variant?: 'filled' | 'gray' | 'plain'; small?: boolean; disabled?: boolean; icon?: React.ReactNode; onPress?: () => void; style?: StyleProp<ViewStyle> }) {
  const { colors, ui } = useTheme();
  const bg = variant === 'filled' ? colors.accent : variant === 'gray' ? colors.fill : 'transparent';
  const fg = variant === 'filled' ? colors.onAccent : colors.accent;
  return (
    <Tap onPress={onPress} disabled={disabled} accessibilityRole="button" style={[styles.btn, small && styles.btnSmall, variant === 'plain' && { paddingHorizontal: 8 }, { backgroundColor: disabled ? colors.fill : bg, opacity: disabled ? 0.6 : 1 }, style]}>
      {icon}
      <Text style={{ fontSize: small ? 15 : 17, lineHeight: small ? 20 : 22, fontWeight: '700', letterSpacing: small ? -0.23 : -0.43, color: disabled ? colors.labelTertiary : fg, fontFamily: ui(700), textAlign: 'center', flexShrink: 1 }}>{title}</Text>
    </Tap>
  );
}

/* Строка списка внутри Card: текст слева, деталь и шеврон справа */
export function Row({ title, detail, onPress, first = false, right }: { title: string; detail?: string; onPress?: () => void; first?: boolean; right?: React.ReactNode }) {
  const { colors } = useTheme();
  return (
    <Pressable onPress={onPress} accessibilityRole={onPress ? 'button' : undefined} style={({ pressed }) => [styles.row, !first && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.separator }, pressed && { opacity: 0.7 }]}>
      <Txt>{title}</Txt>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        {detail ? <Txt color="labelSecondary" style={{ fontVariant: ['tabular-nums'] }}>{detail}</Txt> : null}
        {right}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  surface: { borderWidth: 1, borderColor: '#E2E8F7', borderRadius: 22, boxShadow: '0 3px 8px rgba(38, 54, 114, 0.035)' },
  btn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, minHeight: 52, paddingVertical: 12, paddingHorizontal: 20, borderRadius: 17 },
  btnSmall: { minHeight: 36, paddingVertical: 6, paddingHorizontal: 14 },
  row: { minHeight: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: SPACE[16] },
});
