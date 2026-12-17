import React from 'react';
import Svg, { Circle, Defs, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

export function PracticeArt({ size }: { size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 180 180" accessible={false}>
      <Defs>
        <LinearGradient id="paper" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#fff" /><Stop offset="1" stopColor="#dbe8ff" />
        </LinearGradient>
        <LinearGradient id="aqua" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#83f9ff" /><Stop offset="1" stopColor="#01b5ff" />
        </LinearGradient>
      </Defs>
      <Circle cx="99" cy="88" r="76" fill="#fff" opacity=".07" />
      <Circle cx="99" cy="88" r="63" fill="#fff" opacity=".07" />
      <G transform="rotate(19 113 87)">
        <Rect x="77" y="40" width="77" height="103" rx="14" fill="#0863d4" />
        <Rect x="77" y="35" width="77" height="103" rx="14" fill="url(#aqua)" />
        <Path d="M94 111h42M94 120h27" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity=".62"/>
      </G>
      <G transform="rotate(-14 79 96)">
        <Rect x="31" y="46" width="90" height="112" rx="15" fill="#0b199c" opacity=".32" />
        <Rect x="34" y="42" width="90" height="112" rx="15" fill="#a4bafd" />
        <Rect x="34" y="37" width="90" height="112" rx="15" fill="url(#paper)" />
        <Path fill="#283de5" d="M53 83 Q51 98 76 94 Q106 91 101 76 L98 70 L103 61 Q110 72 108 82 Q106 103 76 106 Q46 109 49 92 Q50 86 53 83 M71 116 l8 -7 8 7 -8 7Z" />
        <Path d="M61 133h37" stroke="#b7cbff" strokeWidth="4" strokeLinecap="round"/>
      </G>
      <Path fill="#FFCE39" d="M42 22Q43 40 61 42 Q43 44 42 62 Q40 44 22 42 Q40 40 42 22Z M143 119 Q145 132 158 134 Q145 136 143 149 Q141 136 128 134 Q141 132 143 119Z"/>
      <Path d="M126 25l6-11M138 34l13-7M18 116l-9 6" stroke="#8efbff" strokeWidth="4" strokeLinecap="round"/>
      <Circle cx="20" cy="71" r="3.5" fill="#fff" /><Circle cx="113" cy="163" r="3.2" fill="#15e2ff"/>
    </Svg>
  );
}

export function Flame() {
  return <Svg width={22} height={24} viewBox="0 0 24 26" accessible={false}>
    <Path d="M12 1C14 7 7 8 8 14Q4 12 5 9C-1 15 3 25 12 25C22 25 24 15 18 8Q19 12 16 13C18 8 16 4 12 1Z" fill="#ff7828"/>
    <Path d="M12 13Q13 16 10 18C6 22 11 26 15 23Q19 20 14 16Q15 19 13 19Q14 16 12 13Z" fill="#ffda52"/>
  </Svg>;
}

export function LayoutIcon({ rows, color }: { rows: boolean; color: string }) {
  return <Svg width={21} height={21} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round">
    {rows ? <Path d="M4 5h1m4 0h11M4 12h1m4 0h11M4 19h1m4 0h11"/> :
      [3,14].flatMap(x => [3,14].map(y => <Rect key={x+','+y} x={x} y={y} width={7} height={7} rx={2}/>))}
  </Svg>;
}
