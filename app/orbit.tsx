import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Image, ScrollView, StatusBar, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ar, Tap, Txt } from '../components/ui';
import { Icon } from '../components/Icons';
import { coral, lights, mint, SymbolMark, Tracks } from '../components/OrbitArt';
import { freshGame, groups, left, step, ticking, type Answer, type Group } from '../lib/orbit';
import { hapticCorrect, hapticTap, hapticWrong } from '../lib/haptics';
import { loadRaw, save } from '../lib/storage';
import { record } from '../lib/progress';

const copy = {
  en: { pause: 'Pause', paused: 'Paused', resume: 'Resume', leave: 'Exit game', again: 'Play again',
    pick: 'Tap the matching category', start: 'First tap starts the clock', level: 'Round', review: 'Round complete',
    next: 'Next round', done: 'Game complete', timeout: 'Time’s up', score: 'Score', correct: 'Correct',
    wrong: 'Incorrect', bonus: 'speed bonus', retry: 'Words to review', restart: 'Restart', best: 'Best score' },
  ru: { pause: 'Пауза', paused: 'Пауза', resume: 'Продолжить', leave: 'Выйти из игры', again: 'Сыграть ещё',
    pick: 'Выберите категорию', start: 'Первый ответ запустит таймер', level: 'Раунд', review: 'Раунд завершён',
    next: 'Следующий раунд', done: 'Игра завершена', timeout: 'Время вышло', score: 'Очки', correct: 'Верно',
    wrong: 'Ошибка', bonus: 'за скорость', retry: 'Слова для повторения', restart: 'Начать заново', best: 'Рекорд' },
};
type Language = keyof typeof copy;
const langKey = 'islamua_orbit_language', bestKey = 'islamua_orbit_best';
const white = '#FBFCFF', soft = '#BECBF8', gold = '#FFDA87';
const now = () => performance.now();

function Action({ title, tap, quiet }: {title: string; tap: () => void; quiet?: boolean}) {
  return <Tap accessibilityRole="button" onPress={tap} style={[s.action, quiet && s.quiet]}>
    <Txt color={quiet ? white : '#111747'} style={s.bold}>{title}</Txt>
  </Tap>;
}

function Review({ list, lang }: { list: Answer[]; lang: Language }) {
  const keys = Array.from(new Set(list.map(a => a.word.group)));
  return <ScrollView key={list.length} style={{flex:1}} contentContainerStyle={{paddingBottom:20}} showsVerticalScrollIndicator={false}>
    {keys.map((group,i) => <View key={group} style={s.section}>
      <View style={s.row}>
        <SymbolMark name={group} color={lights[i%3]} size={22}/>
        <Txt color={lights[i%3]} style={s.bold}>{groups[group][lang]}</Txt>
      </View>
      {list.filter(a => a.word.group === group).map(({word, points}) =>
        <View key={word.ar} style={[s.row,s.item]}>
          <Icon name={points ? 'checkmark' : 'xmark'} color={points ? mint : coral} size={18}/>
          <View style={{flex:1}}>
            <Txt color={white} style={s.bold}>{word[lang]}</Txt>
            <Txt color={soft} kind="footnote">{lang === 'en' ? word.latin : word.cyrillic}</Txt>
          </View>
          <Ar color={white} bold style={{maxWidth:'50%',fontSize:24,lineHeight:47}}>{word.ar}</Ar>
        </View>)}
    </View>)}
  </ScrollView>;
}

export default function Orbit() {
  const router = useRouter();
  const {top,bottom} = useSafeAreaInsets();
  const {width,height} = useWindowDimensions();
  const board = Math.min(500,width-24);
  const available = height-top-bottom;
  const compact = available < 710;
  const [lang,setLang] = useState<Language>(() =>
    loadRaw(langKey,loadRaw<string>('islamua_picture_language','ru')) === 'en' ? 'en' : 'ru');
  const t = copy[lang];
  const [best,setBest] = useState(() => loadRaw<number>(bestKey,0));
  const [game,setGame] = useState(freshGame);
  const current = useRef(game);
  const [seconds,setSeconds] = useState(game.remaining / 1000);
  // Commit transitions synchronously so two taps can never score the same prompt.
  const send = useCallback((action: Parameters<typeof step>[1]) => {
    const old = current.current;
    const next = step(old,action,now());
    if (next === old) return;
    current.current = next;
    setGame(next);
    setSeconds(Math.ceil(next.remaining / 1000));
    if (next.history.length > old.history.length) {
      const a = next.history[next.history.length-1];
      record('orbit',a.word.ar,!!a.points);
      if (a.points) hapticCorrect(); else hapticWrong();
    }
  },[]);
  const {history,level,index,phase,paused,score} = game;
  const last = history[history.length-1];
  const stage = game.stages[level], word = stage.words[index];
  const feedback = phase === 'feedback';
  const choice = feedback ? stage.lanes.indexOf(last.choice) : -1;
  const correct = stage.lanes.indexOf(word.group);
  const review = phase === 'review', done = phase === 'done';
  const misses = history.filter(a => !a.points);
  const summary = review ? history.slice(-stage.words.length) : history;
  const laneWidth = board/stage.lanes.length;
  const diameter = Math.min(compact ? 66 : 82, laneWidth-16);
  const arabicSize = Math.min(68, Math.floor(available * .082), (board-8)/Math.max(4,word.ar.normalize('NFD').replace(/\p{M}/gu,'').length*.61));
  useEffect(() => {
    if (score > best) { setBest(score); save(bestKey,score); }
  },[best,score]);
  useEffect(() => {
    if (paused) return;
    if (feedback) {
      const id = setTimeout(() => send({type:'advance'}),last.points ? 780 : 1500);
      return () => clearTimeout(id);
    }
    if (!ticking(game)) return;
    const id = setInterval(() => {
      const ms = left(game,now());
      setSeconds(Math.ceil(ms/1000));
      if (!ms) send({type:'timeout'});
    },100);
    return () => clearInterval(id);
  },[game,paused,feedback,last,send]);
  useEffect(() => {
    const sub = AppState.addEventListener('change',state => {
      if (state !== 'active' && !['review','done'].includes(current.current.phase)) send({type:'pause'});
    });
    return () => sub.remove();
  },[send]);
  function restart() {
    current.current = freshGame();
    setGame(current.current);
    setSeconds(current.current.remaining / 1000);
  }
  const leave = () => router.canGoBack() ? router.back() : router.replace('/');
  const toggle = <View style={s.languages}>
    {(['ru','en'] as const).map(l =>
      <Tap key={l} accessibilityRole="button" accessibilityLabel={l==='en'?'English':'Русский'}
        accessibilityState={{selected:l===lang}} hitSlop={{top:6,bottom:6}}
        onPress={()=>{setLang(l);save(langKey,l);hapticTap();}}
        style={[s.language,l===lang && {backgroundColor:'#FFFFFF28'}]}>
        <Txt color={l===lang ? white : soft} kind="footnote" style={s.bold}>{l.toUpperCase()}</Txt>
      </Tap>)}
  </View>;
  // The active answer enters history before its feedback animation ends.
  const promptIndex = history.length - Number(feedback);
  const stageStart = promptIndex - index;
  const timeColor = seconds>10 ? white : coral;
  return <View style={[s.page,{paddingTop:top,paddingBottom:bottom}]}>
    <StatusBar barStyle="light-content"/>
    <Image accessible={false} source={require('../assets/orbit.jpg')} resizeMode="stretch" style={s.sky}/>
    <View style={[s.game,{width:board}]}>
      <View style={[s.hud,{height:compact ? 54 : 70}]}>
        <View style={{flex:1}}>
          {!paused && !done && !review ?
            <Tap accessibilityRole="button" accessibilityLabel={t.pause} style={s.circle} onPress={()=>send({type:'pause'})}>
              <SymbolMark name="pause" size={19} color={white}/>
            </Tap> : toggle}
        </View>
        <View style={s.row}>
          <SymbolMark name="timer" color={timeColor} size={21}/>
          <Txt color={timeColor} style={s.number} allowFontScaling={false}>{Math.floor(seconds/60)}:{String(seconds%60).padStart(2,'0')}</Txt>
        </View>
        <View style={[s.row,{flex:1,justifyContent:'flex-end'}]} accessible accessibilityLabel={t.score+' '+score}>
          <SymbolMark name="star" color={gold} size={20}/>
          <Txt color={gold} allowFontScaling={false} style={s.number}>{score}</Txt>
        </View>
      </View>
      {paused ? <View style={s.pauseMenu}>
        <Txt color={white} style={s.title}>{t.paused}</Txt>
        <Txt color={soft} style={{marginBottom:18}}>{t.best} · {best}</Txt>
        <Action title={t.resume} tap={()=>send({type:'resume'})}/>
        <Action title={t.restart} tap={restart} quiet/>
        <Action title={t.leave} tap={leave} quiet/>
      </View> : review || done ? <View style={s.summary}>
        <Txt color={white} style={s.title}>{review ? t.review : seconds ? t.done : t.timeout}</Txt>
        <Txt color={soft} style={s.center}>{t.correct} · {summary.filter(a=>a.points).length}/{summary.length}{done ? '     '+t.best+' · '+best : ''}</Txt>
        {done && !!misses.length && <Txt color={white} style={[s.center,s.bold]}>{t.retry}</Txt>}
        <Review lang={lang} list={done && misses.length ? misses : summary}/>
        <Action title={review ? t.next : t.again} tap={review ? ()=>send({type:'advance'}) : restart}/>
        {done && <Action title={t.leave} tap={leave} quiet/>}
      </View> : <>
        <View style={[s.row,{height:compact?30:46}]}>
          <Txt color={soft} kind="footnote" style={s.bold} allowFontScaling={false}>{t.level} {level+1}</Txt>
          {stage.words.map((w,i)=>{
            const a = history[stageStart+i];
            return <View key={w.ar} style={[s.dot,{backgroundColor:a ? a.points ? mint : coral : i===index ? white : '#FFFFFF32'}]}/>;
          })}
        </View>
        <View style={s.prompt}>
          <Txt color={soft} kind="subheadline" style={[s.bold,{marginBottom:12}]} allowFontScaling={false}>{promptIndex === 0 ? t.pick : ' '}</Txt>
          <Ar bold allowFontScaling={false} color={white}
            style={[s.word,{fontSize:arabicSize,lineHeight:arabicSize*1.86}]}>{word.ar}</Ar>
          <Txt color="#C4CCFF" allowFontScaling={false} style={s.sound}>{lang==='en'?word.latin:word.cyrillic}</Txt>
          <Txt color={mint} allowFontScaling={false} accessibilityLiveRegion="polite" style={s.translation}>{feedback ? word[lang] : ' '}</Txt>
        </View>
        <Tracks key={promptIndex} width={board} height={Math.max(56,Math.min(available*(compact ? .133 : .16),195))}
          count={stage.lanes.length} choice={choice} target={correct}/>
        <View style={{flexDirection:'row'}}>
          {stage.lanes.map((group:Group,i)=>{
            const good = feedback && correct===i, bad = feedback && choice===i && !good;
            const c = good ? mint : bad ? coral : lights[i];
            const label = groups[group][lang];
            const labelSize = Math.min(compact?15:17,(laneWidth-5)/(label.length*.66));
            return <Tap key={group} disabled={feedback} accessibilityRole="button" accessibilityLabel={label}
              onPress={()=>send({type:'tap',choice:group})} scale={.92}
              style={[s.lane,{width:laneWidth,opacity:feedback && !good && !bad ? .42 : 1}]}>
              <View style={[s.node,{width:diameter,height:diameter,borderColor:c,backgroundColor:good||bad?c:'#121952',
                boxShadow:'0 0 26px '+c+'40, inset 0 0 18px '+c+'33'}]}>
                {good||bad ? <Icon name={good?'checkmark':'xmark'} color="#111747" size={34} strokeWidth={3}/> :
                  <SymbolMark name={group} color={c} size={diameter*.45}/>}
              </View>
              <Txt numberOfLines={1} adjustsFontSizeToFit allowFontScaling={false} color={c} style={[s.bold,{fontSize:labelSize}]}>{label}</Txt>
            </Tap>;
          })}
        </View>
        <View style={s.foot}>
          {(feedback || !history.length) && <Txt color={feedback && !last.points ? coral : white} style={s.notice} kind="subheadline" allowFontScaling={false}>
            {feedback ? !last.points ? t.wrong : last.points>100 ? '+100   +'+(last.points-100)+' '+t.bonus : '+100'
              : t.start}
          </Txt>}
        </View>
        <View style={[s.bottom,{paddingBottom:compact?8:19}]}>{toggle}</View>
      </>}
    </View>
  </View>;
}

const s = StyleSheet.create({
  page:{flex:1,alignItems:'center',backgroundColor:'#050835'},
  sky:{position:'absolute',height:'100%',width:'100%',bottom:0},
  game:{flex:1,alignItems:'center'},
  hud:{flexDirection:'row',alignItems:'center',width:'100%',paddingHorizontal:6},
  row:{flexDirection:'row',gap:7,alignItems:'center'},
  number:{fontSize:21,lineHeight:29,fontWeight:'800',fontVariant:['tabular-nums']},
  bold:{fontWeight:'800'}, center:{textAlign:'center'},
  dot:{width:8,height:8,borderRadius:4},
  circle:{alignItems:'center',justifyContent:'center',borderRadius:22,width:44,height:44,backgroundColor:'#FFFFFF15',borderColor:'#FFFFFF33',borderWidth:1},
  languages:{flexDirection:'row',padding:3,borderRadius:22,borderWidth:1,borderColor:'#FFFFFF44',backgroundColor:'#050938C9',alignSelf:'flex-start'},
  language:{alignItems:'center',justifyContent:'center',width:42,height:32,borderRadius:18},
  prompt:{alignItems:'center',justifyContent:'center',flex:1.72,width:'100%'},
  word:{textAlign:'center',width:'100%',textShadowColor:'#8079FF88',textShadowRadius:22},
  sound:{fontWeight:'600',fontSize:22,lineHeight:30,textAlign:'center'},
  translation:{fontSize:18,fontWeight:'800',lineHeight:26,marginTop:4},
  node:{alignItems:'center',justifyContent:'center',borderRadius:60,borderWidth:2},
  lane:{alignItems:'center',gap:9,paddingBottom:6},
  notice:{backgroundColor:'#060F48CE',paddingHorizontal:14,paddingVertical:5,borderRadius:14,overflow:'hidden',fontWeight:'700'},
  foot:{justifyContent:'center',alignItems:'center',minHeight:34,flex:.42},
  bottom:{flex:.91,justifyContent:'flex-end',alignItems:'center'},
  pauseMenu:{width:'92%',flex:1,alignItems:'center',justifyContent:'center',gap:12,paddingBottom:'18%'},
  title:{fontSize:27,lineHeight:36,fontWeight:'800',textAlign:'center'},
  action:{minHeight:52,borderRadius:18,width:'100%',alignItems:'center',justifyContent:'center',backgroundColor:'#AEEAFF'},
  quiet:{backgroundColor:'#121950F0',borderWidth:1,borderColor:'#BAC8FF66'},
  summary:{width:'96%',flex:1,padding:14,borderRadius:26,gap:10,backgroundColor:'#080D3BEF',marginBottom:10},
  section:{gap:5,paddingVertical:10},
  item:{borderBottomWidth:1,borderColor:'#FAFCFF18',paddingVertical:6},
});
