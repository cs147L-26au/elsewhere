import React from 'react';
import {Image, Linking, PanResponder, Pressable, View, type GestureResponderEvent} from 'react-native';
import Svg, {Polyline} from 'react-native-svg';
import {C} from './theme';
import {Row,T} from './ui';
import {PLACES,visitStats,type PlaceId,type State} from './model';

type Coordinates = {latitude:number; longitude:number};
type Point = {x:number; y:number};
type Camera = {center:Point; zoom:number};
type Size = {width:number; height:number};
type MapPin = {id:PlaceId; visits?:number; onPress?:()=>void};

const TILE_SIDE = 256;
const MIN_ZOOM = 3;
const MAX_ZOOM = 19;
const CAMPUS = {latitude:37.4275,longitude:-122.1697};
// These pins are illustrative positions for the prototype's venue data.
const VENUES: Record<PlaceId,Coordinates> = {
 matcha:{latitude:37.4259,longitude:-122.1710},
 gallery:{latitude:37.4320,longitude:-122.1700},
 bookstore:{latitude:37.4249,longitude:-122.1690},
 cattown:{latitude:37.4295,longitude:-122.1653},
 golf:{latitude:37.4237,longitude:-122.1787},
};
const TILE_HEADERS = {'User-Agent':'Elsewhere-CS147L/1.0 (+https://elsewhere-cs147.vercel.app/)'};
const clamp = (n:number,min:number,max:number) => Math.min(max,Math.max(min,n));
const wrap = (n:number,p:number) => ((n % p) + p) % p;

function project({latitude,longitude}:Coordinates):Point {
 const radians = latitude * Math.PI / 180;
 return {x:(longitude+180)/360,y:(1-Math.asinh(Math.tan(radians))/Math.PI)/2};
}

function worldSize(zoom:number) {
 return TILE_SIDE * 2 ** zoom;
}

function constrain(center:Point,zoom:number,size:Size):Camera {
 const halfHeight = Math.min(.5,size.height / (2*worldSize(zoom)));
 return {zoom,center:{x:wrap(center.x,1),y:clamp(center.y,halfHeight,1-halfHeight)}};
}

function touchInfo(event:GestureResponderEvent) {
 const [first,second] = event.nativeEvent.touches;
 if (!first) return null;
 if (!second) return {x:first.pageX,y:first.pageY,distance:0,count:1};
 return {x:(first.pageX+second.pageX)/2,y:(first.pageY+second.pageY)/2,
  distance:Math.max(1,Math.hypot(first.pageX-second.pageX,first.pageY-second.pageY)),count:2};
}

function MapButton({label,text,onPress,disabled=false}:{
 label:string; text:string; onPress:()=>void; disabled?:boolean;
}) {
 return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{disabled}}
  onPress={onPress} disabled={disabled}
  style={{minWidth:44,minHeight:44,paddingHorizontal:10,borderRadius:10,alignItems:'center',
   justifyContent:'center',borderWidth:1,borderColor:C.line,backgroundColor:C.card,opacity:disabled ? .45 : 1}}>
  <T weight="bold" color={C.plum}>{text}</T>
 </Pressable>;
}

function StreetMap({center,zoom,height,pins,trail=[]}:{
 center:Coordinates; zoom:number; height:number; pins:MapPin[]; trail?:Coordinates[];
}) {
 const initial = {center:project(center),zoom};
 const [camera,setCamera] = React.useState(initial);
 const [size,setSize] = React.useState<Size>({width:0,height});
 const layout = React.useRef(size);
 const live = React.useRef(camera);

 const update = React.useCallback((point:Point,level:number) => {
  live.current = constrain(point,clamp(level,MIN_ZOOM,MAX_ZOOM),layout.current);
  setCamera(live.current);
 }, []);

 const responder = React.useMemo(() => {
  let previous:ReturnType<typeof touchInfo> = null;
  return PanResponder.create({
   onStartShouldSetPanResponder:() => true,
   onMoveShouldSetPanResponderCapture:(event,state) =>
    event.nativeEvent.touches.length>1 || Math.hypot(state.dx,state.dy)>5,
   onPanResponderGrant:event => {previous=touchInfo(event);},
   onPanResponderMove:event => {
    const touch=touchInfo(event);
    const start=previous;
    previous=touch;
    if(!touch||!start||touch.count!==start.count) return;
    const current=live.current;
    const nextZoom=touch.count===2
     ? clamp(current.zoom+Math.log2(touch.distance/start.distance),MIN_ZOOM,MAX_ZOOM)
     : current.zoom;
    const scale=worldSize(nextZoom);
    update({x:current.center.x-(touch.x-start.x)/scale,y:current.center.y-(touch.y-start.y)/scale},nextZoom);
   },
   onPanResponderTerminationRequest:() => false,
   onPanResponderRelease:() => {previous=null;},
   onPanResponderTerminate:() => {previous=null;},
  });
 }, [update]);

 const scale = worldSize(camera.zoom);
 const tileLevel = Math.floor(camera.zoom);
 const tileCount = 2 ** tileLevel;
 const tileSide = scale / tileCount;
 const left = camera.center.x*scale-size.width/2;
 const top = camera.center.y*scale-size.height/2;
 const columns = size.width ? Math.ceil((left+size.width)/tileSide)-Math.floor(left/tileSide) : 0;
 const firstColumn = Math.floor(left/tileSide);
 const firstRow = Math.max(0,Math.floor(top/tileSide));
 const lastRow = Math.min(tileCount,Math.ceil((top+size.height)/tileSide));
 const tiles = Array.from({length:columns},(_,index)=>firstColumn+index).flatMap(x =>
  Array.from({length:Math.max(0,lastRow-firstRow)},(_,index)=>({x,y:firstRow+index})));
 const screenPoint = (coords:Coordinates) => {
  const point=project(coords);
  const dx=wrap(point.x-camera.center.x+.5,1)-.5;
  return {x:size.width/2+dx*scale,y:point.y*scale-top};
 };
 const visiblePins = pins.map(pin=>({...pin,...screenPoint(VENUES[pin.id])}))
  .filter(pin=>size.width && pin.x>=0 && pin.x<=size.width && pin.y>=0 && pin.y<=size.height);
 // The visit trail is local to campus. Do not draw a wrapped line across the world.
 const showTrail = Math.abs(camera.center.x-project(CAMPUS).x)<.05 && camera.zoom>=13 && trail.length>1;
 return <View>
  <View {...responder.panHandlers}
   onLayout={event=>{
    const {width,height:measuredHeight}=event.nativeEvent.layout;
    const nextSize={width,height:measuredHeight};
    layout.current=nextSize;
    setSize(nextSize);
    update(live.current.center,live.current.zoom);
   }}
   style={{height,borderRadius:12,overflow:'hidden',backgroundColor:C.sage2}}
  >
   <View pointerEvents="none" style={{position:'absolute',top:0,left:0,right:0,bottom:0}}>
    {tiles.map(({x,y})=><Image key={`${tileLevel}/${x}/${y}`}
     source={{uri:`https://tile.openstreetmap.org/${tileLevel}/${wrap(x,tileCount)}/${y}.png`,
      headers:TILE_HEADERS,cache:'default'}}
     accessible={false} resizeMode="stretch" fadeDuration={0}
     style={{position:'absolute',left:x*tileSide-left,top:y*tileSide-top,width:tileSide+.5,height:tileSide+.5}}/>)}
    {showTrail?<Svg width={size.width} height={size.height}>
     <Polyline points={trail.map(coord=>{const p=screenPoint(coord);return `${p.x},${p.y}`;}).join(' ')}
      fill="none" stroke={C.plum} strokeWidth={3} strokeLinejoin="round" strokeLinecap="round" opacity={.75}/>
    </Svg>:null}
   </View>
   {visiblePins.map(pin=>{
    const label=PLACES[pin.id].name;
    const count=pin.visits===undefined?'':` · ${pin.visits}`;
    return <React.Fragment key={pin.id}>
    <View pointerEvents="none" style={{position:'absolute',left:pin.x-4,top:pin.y-4,width:8,height:8,
     borderRadius:4,borderWidth:1,borderColor:C.card,backgroundColor:C.plum}}/>
    <Pressable disabled={!pin.onPress} onPress={pin.onPress}
     accessibilityRole={pin.onPress?'button':'text'}
     accessibilityLabel={pin.visits===undefined?label:`${label}, ${pin.visits} visits`}
     style={{position:'absolute',left:clamp(pin.x-57,0,Math.max(0,size.width-114)),
      top:pin.y-36,width:114,minHeight:36,justifyContent:'center',alignItems:'center'}}>
     <View style={{borderRadius:12,paddingHorizontal:7,paddingVertical:4,
      borderWidth:1,borderColor:C.plum,backgroundColor:pin.visits===0?C.card:C.plum}}>
      <T size={10} line={13} weight="bold" color={pin.visits===0?C.plum:C.card}>{label}{count}</T>
     </View>
    </Pressable>
    </React.Fragment>;
   })}
  </View>
  <Row gap={8} style={{marginTop:8,justifyContent:'space-between',flexWrap:'wrap'}}>
   <Pressable accessibilityRole="link" accessibilityLabel="OpenStreetMap attribution" hitSlop={6}
    onPress={()=>void Linking.openURL('https://www.openstreetmap.org/copyright').catch(()=>{})}>
    <T size={11} line={16} color={C.mute} style={{textDecorationLine:'underline'}}>© OpenStreetMap contributors</T>
   </Pressable>
   <Row gap={6}>
    <MapButton label="Zoom out" text="−" disabled={camera.zoom<=MIN_ZOOM}
     onPress={()=>update(live.current.center,live.current.zoom-1)}/>
    <MapButton label="Zoom in" text="+" disabled={camera.zoom>=MAX_ZOOM}
     onPress={()=>update(live.current.center,live.current.zoom+1)}/>
    <MapButton label="Recenter map" text="Recenter" onPress={()=>update(initial.center,initial.zoom)}/>
   </Row>
  </Row>
  <T size={11} line={16} color={C.mute}>Venue pins are approximate for this prototype.</T>
 </View>;
}

export function DetailMap({place}:{place:PlaceId}) {
 return <StreetMap key={place} center={VENUES[place]} zoom={17} height={210} pins={[{id:place}]}/>;
}

export function VisitMap({state,onPlace}:{state:State; onPlace:(p:PlaceId)=>void}) {
 const {c} = visitStats(state);
 const pins = (Object.keys(VENUES) as PlaceId[]).map(id=>({id,visits:c[id]||0,onPress:()=>onPlace(id)}));
 return <StreetMap center={CAMPUS} zoom={16} height={300} pins={pins}
  trail={[CAMPUS,...state.visits.map(visit=>VENUES[visit.p])]}/>;
}
