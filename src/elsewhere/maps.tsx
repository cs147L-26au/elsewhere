// The actual illustrated campus geometry in the demo, not a substitute map.
import React from 'react';
import { View } from 'react-native';
import Svg, {Rect, Ellipse, Circle, Polyline, Text as SvgText, G} from 'react-native-svg';
import {C,F} from './theme';
import {T,Tap,Row} from './ui';
import {PLACES,visitStats,type PlaceId,type State} from './model';
const MAPR: [number,number,number,number,string,number][] = [[0,0,370,340,'#d4dcc9',0],[58,0,18,340,'#f0eae0',0],[0,130,370,16,'#f0eae0',0],[60,190,250,12,'#eae4da',0],[170,130,12,130,'#eae4da',0],[280,0,14,340,'#f0eae0',0],[76,145,94,10,'#eae4da',0],
[0,0,54,48,'#c8bba8',4],[0,52,40,74,'#bfb09d',4],[80,14,60,36,'#c8bba8',4],[148,14,44,52,'#bfb09d',4],[298,0,72,56,'#c8bba8',4],[298,60,52,66,'#bfb09d',4],[0,148,54,60,'#d4c5ae',4],[80,134,82,48,'#c0b09a',4],[186,134,88,44,'#c8bba8',4],[0,210,54,80,'#bfb09d',4],[76,206,88,64,'#c0b09a',4],[186,206,82,58,'#bfb09d',4],[298,148,72,60,'#c8bba8',4],[298,212,72,80,'#c0b09a',4],[0,296,54,44,'#c8bba8',4],[76,276,260,64,'#bfb09d',4]];
const PINS:Record<PlaceId,[number,number,string]> = {cattown:[74,108,'Cat Town'],bookstore:[222,96,'Bookstore'],golf:[196,232,'Mini Golf'],matcha:[300,118,'Matcha'],gallery:[96,186,'Gallery']};
const VPT:Record<PlaceId,[number,number]> = {matcha:[326,148],bookstore:[254,122],cattown:[104,136],golf:[226,262],gallery:[124,214]};
const HOME:[number,number]=[166,176];
export function DetailMap({place}: {place:PlaceId}) {
 const scale=306/370, height=110, offset=Math.min(0,Math.max(height-340*scale,48-PINS[place][1]*scale));
 const [x,y,label]=PINS[place];
 return <View accessibilityRole="image" accessibilityLabel={`Illustrated campus map: ${PLACES[place].name}`} style={{height:110,borderRadius:12,overflow:'hidden',backgroundColor:'#d8e0cf'}}>
  <View style={{width:370,height:340,position:'absolute',top:offset,left:0,transform:[{scale}],transformOrigin:'top left'}}>
   {MAPR.map(([xx,yy,w,h,color,r],i)=><View key={i} style={{position:'absolute',left:xx,top:yy,width:w,height:h,backgroundColor:color,borderRadius:r}}/>)}
   <View style={{position:'absolute',left:110,top:50,width:130,height:70,borderRadius:65,backgroundColor:'#c4d4b5'}}/>
   <T size={9} line={12} weight="bold" color="#8a7e72" style={{position:'absolute',left:20,top:155}}>Palm Dr</T>
   <T size={9} line={12} weight="bold" color="#8a7e72" style={{position:'absolute',left:74,top:118}}>Campus Dr</T>
   <View style={{position:'absolute',left:148,top:158,width:36,height:36,borderRadius:18,backgroundColor:'rgba(165,64,112,.18)'}}/>
   <View style={{position:'absolute',left:159,top:169,width:14,height:14,borderRadius:7,backgroundColor:C.plum,borderWidth:2,borderColor:C.card}}/>
   <View style={{position:'absolute',left:x,top:y,alignItems:'center'}}>
    <Row gap={4} style={{height:22,paddingLeft:7,paddingRight:8,borderRadius:10,backgroundColor:C.plum}}><View style={{width:6,height:6,borderRadius:3,backgroundColor:C.card}}/><T size={9} line={12} weight="bold" color={C.card}>{label}</T></Row>
    <View style={{width:2,height:6,backgroundColor:C.plum}}/><View style={{width:4,height:4,borderRadius:2,backgroundColor:C.plum}}/>
   </View>
   <T size={8} line={10} color="#a0978f" style={{position:'absolute',left:260,top:288}}>Stanford Campus</T>
  </View>
 </View>;
}
export function VisitMap({state,onPlace}: {state:State;onPlace:(p:PlaceId)=>void}){
 const {c}=visitStats(state),points=[HOME,...state.visits.map(v=>VPT[v.p])];
 return <View style={{width:'100%',aspectRatio:370/340,borderRadius:12,overflow:'hidden',backgroundColor:'#d8e0cf'}}>
  <Svg width="100%" height="100%" viewBox="0 0 370 340" accessibilityLabel="Map of places you've visited">
   {MAPR.map(([x,y,w,h,col,r],i)=><Rect key={i} x={x} y={y} width={w} height={h} rx={r} fill={col} opacity={.5}/>)}
   <Ellipse cx={175} cy={85} rx={65} ry={35} fill="#c4d4b5" opacity={.5}/>
   <Polyline points={points.map(p=>p.join(',')).join(' ')} fill="none" stroke={C.plum} strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" opacity={.75}/>
   {(Object.keys(VPT) as PlaceId[]).map(k=>{const [x,y]=VPT[k],n=c[k]||0;return <G key={k} onPress={()=>onPlace(k)} accessibilityRole="button" accessibilityLabel={`${PLACES[k].name}, ${n} visits`}>
    {n?<><Circle cx={x} cy={y} r={10+n*5} fill={C.pink} opacity={.35}/><Circle cx={x} cy={y} r={11} fill={C.plum} stroke={C.card} strokeWidth={2}/><SvgText x={x} y={y+4} textAnchor="middle" fontFamily={F.bold} fontSize={11} fill={C.card}>{n}</SvgText></>:<Circle cx={x} cy={y} r={9} fill={C.card} stroke="#8a7e72" strokeWidth={1.5} strokeDasharray="3 3"/>}
    <SvgText x={x} y={y+(n?27+n*5:22)} textAnchor="middle" fontFamily={F.bold} fontSize={11} fill={n?C.ink2:'#8a7e72'}>{PLACES[k].name}</SvgText>
   </G>})}
   <Circle cx={HOME[0]} cy={HOME[1]} r={7} fill={C.ink2} stroke={C.card} strokeWidth={2}/><SvgText x={HOME[0]} y={HOME[1]-12} textAnchor="middle" fontFamily={F.bold} fontSize={10} fill={C.ink2}>You</SvgText>
  </Svg>
 </View>;
}
