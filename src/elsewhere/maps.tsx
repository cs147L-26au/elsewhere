// Interactive views of the illustrated campus used in the prototype.
import React from 'react';
import {PanResponder, Pressable, View, type GestureResponderEvent} from 'react-native';
import Svg, {Rect, Ellipse, Circle, Polyline, Text as SvgText, G} from 'react-native-svg';
import {C,F} from './theme';
import {T,Row} from './ui';
import {PLACES,visitStats,type PlaceId,type State} from './model';

const MAPR: [number,number,number,number,string,number][] = [[0,0,370,340,'#d4dcc9',0],[58,0,18,340,'#f0eae0',0],[0,130,370,16,'#f0eae0',0],[60,190,250,12,'#eae4da',0],[170,130,12,130,'#eae4da',0],[280,0,14,340,'#f0eae0',0],[76,145,94,10,'#eae4da',0],
[0,0,54,48,'#c8bba8',4],[0,52,40,74,'#bfb09d',4],[80,14,60,36,'#c8bba8',4],[148,14,44,52,'#bfb09d',4],[298,0,72,56,'#c8bba8',4],[298,60,52,66,'#bfb09d',4],[0,148,54,60,'#d4c5ae',4],[80,134,82,48,'#c0b09a',4],[186,134,88,44,'#c8bba8',4],[0,210,54,80,'#bfb09d',4],[76,206,88,64,'#c0b09a',4],[186,206,82,58,'#bfb09d',4],[298,148,72,60,'#c8bba8',4],[298,212,72,80,'#c0b09a',4],[0,296,54,44,'#c8bba8',4],[76,276,260,64,'#bfb09d',4]];
const PINS:Record<PlaceId,[number,number,string]> = {cattown:[74,108,'Cat Town'],bookstore:[222,96,'Bookstore'],golf:[196,232,'Mini Golf'],matcha:[300,118,'Matcha'],gallery:[96,186,'Gallery']};
const VPT:Record<PlaceId,[number,number]> = {matcha:[326,148],bookstore:[254,122],cattown:[104,136],golf:[226,262],gallery:[124,214]};
const HOME:[number,number]=[166,176];

const MAP_WIDTH = 370;
const MAP_HEIGHT = 340;
const MIN_ZOOM = 1;
const MAX_ZOOM = 3;
const ZOOM_STEP = 1.5;

type Camera = {x:number; y:number; zoom:number};
type Gesture = {camera:Camera; x:number; y:number; distance:number; touches:number};

function clamp(value:number, min:number, max:number) {
 return Math.max(min, Math.min(max, value));
}

function constrain(camera:Camera, height:number):Camera {
 const zoom = clamp(camera.zoom, MIN_ZOOM, MAX_ZOOM);
 const halfWidth = MAP_WIDTH / (2 * zoom);
 const halfHeight = height / (2 * zoom);
 return {
  zoom,
  x:clamp(camera.x, halfWidth, MAP_WIDTH - halfWidth),
  y:clamp(camera.y, halfHeight, MAP_HEIGHT - halfHeight),
 };
}

function touchInfo(event:GestureResponderEvent) {
 const [first, second] = event.nativeEvent.touches;
 if (!first) return null;
 if (!second) return {x:first.pageX, y:first.pageY, distance:0, touches:1};
 return {
  x:(first.pageX + second.pageX) / 2,
  y:(first.pageY + second.pageY) / 2,
  distance:Math.max(1, Math.hypot(first.pageX - second.pageX, first.pageY - second.pageY)),
  touches:2,
 };
}

function MapControl({label, disabled, onPress, children}:{
 label:string; disabled?:boolean; onPress:()=>void; children:string;
}) {
 return <Pressable
  accessibilityRole="button"
  accessibilityLabel={label}
  accessibilityState={{disabled:!!disabled}}
  disabled={disabled}
  onPress={onPress}
  style={{minWidth:44,minHeight:44,paddingHorizontal:10,borderRadius:10,alignItems:'center',justifyContent:'center',
   borderWidth:1,borderColor:C.line,backgroundColor:C.card,opacity:disabled ? .45 : 1}}
 >
  <T size={14} weight="bold" color={C.plum}>{children}</T>
 </Pressable>;
}

function InteractiveMap({children, height, label, center = [MAP_WIDTH / 2, MAP_HEIGHT / 2]}:{
 children:React.ReactNode; height:number; label:string; center?:[number,number];
}) {
 const initial = constrain({x:center[0], y:center[1], zoom:MIN_ZOOM}, height);
 const [camera, setCamera] = React.useState(initial);
 const liveCamera = React.useRef(camera);
 const viewportWidth = React.useRef(0);
 const gesture = React.useRef<Gesture|null>(null);

 const update = React.useCallback((next:Camera) => {
  liveCamera.current = constrain(next, height);
  setCamera(liveCamera.current);
 }, [height]);

 const responder = React.useMemo(() => PanResponder.create({
  onMoveShouldSetPanResponderCapture:(event, state) =>
   event.nativeEvent.touches.length > 1 || (
    (height < MAP_HEIGHT || liveCamera.current.zoom > MIN_ZOOM) &&
    Math.hypot(state.dx, state.dy) > 6
   ),
  onPanResponderGrant:(event) => {
   const touch = touchInfo(event);
   gesture.current = touch ? {...touch, camera:liveCamera.current} : null;
  },
  onPanResponderMove:(event) => {
   const touch = touchInfo(event);
   if (!touch || viewportWidth.current === 0) return;
   const start = gesture.current;
   if (!start || start.touches !== touch.touches) {
    gesture.current = {...touch, camera:liveCamera.current};
    return;
   }
   const zoom = start.touches === 2 ? start.camera.zoom * touch.distance / start.distance : start.camera.zoom;
   const unitsPerPoint = MAP_WIDTH / (viewportWidth.current * clamp(zoom, MIN_ZOOM, MAX_ZOOM));
   update({
    x:start.camera.x - (touch.x - start.x) * unitsPerPoint,
    y:start.camera.y - (touch.y - start.y) * unitsPerPoint,
    zoom,
   });
  },
  onPanResponderTerminationRequest:() => false,
  onPanResponderRelease:() => {gesture.current = null;},
  onPanResponderTerminate:() => {gesture.current = null;},
 }), [height, update]);

 const viewWidth = MAP_WIDTH / camera.zoom;
 const viewHeight = height / camera.zoom;
 return <View>
  <View
   {...responder.panHandlers}
   onLayout={event => {viewportWidth.current = event.nativeEvent.layout.width;}}
   style={{width:'100%',aspectRatio:MAP_WIDTH/height,borderRadius:12,overflow:'hidden',backgroundColor:'#d8e0cf'}}
  >
   <Svg width="100%" height="100%" viewBox={`${camera.x-viewWidth/2} ${camera.y-viewHeight/2} ${viewWidth} ${viewHeight}`}
    accessibilityLabel={label}
   >
    {children}
   </Svg>
  </View>
  <Row gap={8} style={{justifyContent:'flex-end',marginTop:8}}>
   <MapControl label="Zoom out" disabled={camera.zoom <= MIN_ZOOM} onPress={() => update({...liveCamera.current,zoom:liveCamera.current.zoom/ZOOM_STEP})}>−</MapControl>
   <MapControl label="Zoom in" disabled={camera.zoom >= MAX_ZOOM} onPress={() => update({...liveCamera.current,zoom:liveCamera.current.zoom*ZOOM_STEP})}>+</MapControl>
   <MapControl label="Reset map view" onPress={() => update(initial)}>Reset view</MapControl>
  </Row>
 </View>;
}

export function DetailMap({place}: {place:PlaceId}) {
 const [x,y,label] = PINS[place];
 return <InteractiveMap key={place} height={150} center={[x,y]} label={`Illustrated campus map: ${PLACES[place].name}`}>
  {MAPR.map(([xx,yy,w,h,color,r],i) => <Rect key={i} x={xx} y={yy} width={w} height={h} rx={r} fill={color}/>)}
  <Ellipse cx={175} cy={85} rx={65} ry={35} fill="#c4d4b5"/>
  <SvgText x={20} y={165} fontSize={9} fontFamily={F.bold} fill="#8a7e72">Palm Dr</SvgText>
  <SvgText x={74} y={128} fontSize={9} fontFamily={F.bold} fill="#8a7e72">Campus Dr</SvgText>
  <Circle cx={HOME[0]} cy={HOME[1]} r={18} fill={C.plum} opacity={.18}/>
  <Circle cx={HOME[0]} cy={HOME[1]} r={7} fill={C.plum} stroke={C.card} strokeWidth={2}/>
  <Rect x={x-31} y={y-22} width={62} height={20} rx={10} fill={C.plum}/>
  <SvgText x={x} y={y-9} textAnchor="middle" fontSize={10} fontFamily={F.bold} fill={C.card}>{label}</SvgText>
  <Circle cx={x} cy={y+3} r={4} fill={C.plum} stroke={C.card} strokeWidth={1}/>
  <SvgText x={260} y={299} fontSize={8} fill="#a0978f">Stanford Campus</SvgText>
 </InteractiveMap>;
}

export function VisitMap({state,onPlace}: {state:State;onPlace:(p:PlaceId)=>void}){
 const {c}=visitStats(state),points=[HOME,...state.visits.map(v=>VPT[v.p])];
 return <InteractiveMap height={340} label="Map of places you've visited">
   {MAPR.map(([x,y,w,h,col,r],i)=><Rect key={i} x={x} y={y} width={w} height={h} rx={r} fill={col} opacity={.5}/>)}
   <Ellipse cx={175} cy={85} rx={65} ry={35} fill="#c4d4b5" opacity={.5}/>
   <Polyline points={points.map(p=>p.join(',')).join(' ')} fill="none" stroke={C.plum} strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" opacity={.75}/>
   {(Object.keys(VPT) as PlaceId[]).map(k=>{const [x,y]=VPT[k],n=c[k]||0;return <G key={k} onPress={()=>onPlace(k)} accessibilityRole="button" accessibilityLabel={`${PLACES[k].name}, ${n} visits`}>
    {n?<><Circle cx={x} cy={y} r={10+n*5} fill={C.pink} opacity={.35}/><Circle cx={x} cy={y} r={11} fill={C.plum} stroke={C.card} strokeWidth={2}/><SvgText x={x} y={y+4} textAnchor="middle" fontFamily={F.bold} fontSize={11} fill={C.card}>{n}</SvgText></>:<Circle cx={x} cy={y} r={9} fill={C.card} stroke="#8a7e72" strokeWidth={1.5} strokeDasharray="3 3"/>}
    <SvgText x={x} y={y+(n?27+n*5:22)} textAnchor="middle" fontFamily={F.bold} fontSize={11} fill={n?C.ink2:'#8a7e72'}>{PLACES[k].name}</SvgText>
   </G>})}
   <Circle cx={HOME[0]} cy={HOME[1]} r={7} fill={C.ink2} stroke={C.card} strokeWidth={2}/><SvgText x={HOME[0]} y={HOME[1]-12} textAnchor="middle" fontFamily={F.bold} fontSize={10} fill={C.ink2}>You</SvgText>
  </InteractiveMap>;
}
