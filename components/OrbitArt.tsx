import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import type { Group } from '../lib/orbit';

const symbols: Record<Group, string> = {
  furniture: 'M5 10V7Q5 4 8 4H16Q19 4 19 7V10M5 19V21M19 19V21M6 14V12a2 2 0 0 0-4 0v4q0 3 3 3h14q3 0 3-3v-4a2 2 0 0 0-4 0v2Z',
  animals: 'M6 16Q12 5 18 16Q21 23 12 20Q3 23 6 16ZM4 9a1.5 2 0 1 0 .01 0M9 4a1.5 2 0 1 0 .01 0M15 4a1.5 2 0 1 0 .01 0M20 9a1.5 2 0 1 0 .01 0',
  fruit: 'M12 8C2 3 2 15 7 20Q9 22 12 20Q15 22 17 20C22 15 22 3 12 8ZM12 7Q12 2 17 2Q17 6 12 7ZM12 8Q11 4 8 3',
  colors: 'M12 3a9 9 0 1 0 0 18q3 0 2-3q-2-4 3-4C25 15 21 3 12 3ZM7 12h.5M9 8h.5M14 7h.5M17 10h.5',
  family: 'M12 21L4 13C-2 6 7 0 12 7C17 0 26 6 20 13Z',
  body: 'M2 12Q12-3 22 12Q12 27 2 12ZM9 12a3 3 0 1 0 6 0a3 3 0 1 0-6 0',
  numbers: 'M9 4 6 20M18 4 15 20M4 9H21M3 15H20',
  clothes: 'M9 3Q12 9 15 3L22 7L19 12L17 11V21H7V11L5 12L2 7Z',
  time: 'M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0M12 7V12L16 14',
  places: 'M12 22Q4 15 4 10a8 8 0 1 1 16 0Q20 15 12 22ZM9 10a3 3 0 1 0 6 0a3 3 0 1 0-6 0',
  weather: 'M7 15a4.5 4.5 0 0 1-1-9a6 6 0 0 1 11 2a3.5 3.5 0 1 1 1 7ZM8 18l-1 2M13 18l-1 2M18 18l-1 2',
  transport: 'M3 12L6 5H18L21 12V18H3ZM3 12H21M6 15H8M16 15H18M5 18V20M19 18V20',
};
export const lights = ['#76EDFF', '#FFCB78', '#D9ABFF'];
export const mint = '#6DFFCC', coral = '#FF879A';
export function SymbolMark({ name, color, size }: { name: Group | 'pause' | 'timer' | 'star'; color: string; size: number }) {
  const d = name === 'pause' ? 'M8 5V19M16 5V19' : name === 'timer' ? 'M9 2H15M12 2V5M12 9V13L15 15M4 13a8 8 0 1 0 16 0a8 8 0 1 0-16 0'
    : name === 'star' ? 'M12 1Q13 11 23 12Q13 13 12 23Q11 13 1 12Q11 11 12 1Z' : symbols[name];
  return <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d={d} stroke={color} strokeWidth={name === 'pause' ? 3.6 : 1.7} strokeLinecap="round" strokeLinejoin="round" fill={name === 'star' ? color : 'none'}/>
  </Svg>;
}

// The selected lane lights up. The moving star follows the same cubic as the SVG.
export function Tracks({ width, height, count, target, choice }: {
  width: number; height: number; count: number; target: number; choice: number;
}) {
  const travel = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    travel.setValue(0);
    if (choice < 0) return;
    const a = Animated.timing(travel, { toValue: 1, duration: 320, easing: Easing.inOut(Easing.quad), useNativeDriver: true });
    a.start();
    return () => a.stop();
  }, [travel, choice]);
  const x = (i: number) => width * (i + .5) / count;
  const mid = width / 2, h = height - 18;
  const samples = Array.from({length: 21}, (_,i) => i / 20);
  return <View pointerEvents="none" style={{width, height}}>
    <Svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
      {lights.slice(0, count).map((light,i) => {
        const hit = choice >= 0 && i === target;
        const color = hit ? mint : i === choice ? coral : light;
        const path = `M${mid} 18 C${mid} ${18+h*.42} ${x(i)} ${18+h*.58} ${x(i)} ${height}`;
        return <React.Fragment key={i}>
          <Path d={path} stroke={color} strokeWidth={hit ? 13 : 7} opacity={.09} fill="none"/>
          <Path d={path} stroke={color} strokeWidth={hit || i === choice ? 3 : 1.6} opacity={choice < 0 ? .7 : hit || i === choice ? 1 : .25} fill="none"/>
          <Circle cx={(mid+x(i))/2} cy={18+h/2} r={3} fill={color}/>
        </React.Fragment>;
      })}
      <Circle cx={mid} cy={18} r={17} fill="#242965" stroke="#CDD6FF" strokeOpacity={.55}/>
      <Circle cx={mid} cy={18} r={3} fill="#FFF5C4"/>
    </Svg>
    <Animated.View style={[styles.comet, {left: mid-12, transform: [
      {translateX: travel.interpolate({inputRange:samples,outputRange:samples.map(t=>(x(Math.max(0,choice))-mid)*t*t*(3-2*t))})},
      {translateY: travel.interpolate({inputRange:samples,outputRange:samples.map(t=>h*(t*t*t+3*t*(1-t)*(.42*(1-t)+.58*t)))})},
    ]}]}>
      <SymbolMark name="star" color="#FFF5C4" size={22}/>
    </Animated.View>
  </View>;
}
const styles = StyleSheet.create({
  comet: {position:'absolute',top:6,width:24,height:24,borderRadius:12,alignItems:'center',justifyContent:'center',boxShadow:'0 0 26px 6px #A4AAFF80'},
});
