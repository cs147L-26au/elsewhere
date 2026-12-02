import React from 'react';
import {Image, Platform, Pressable, Text, TextInput, View, type ImageStyle, type LayoutChangeEvent, type NativeSyntheticEvent, type TextLayoutEvent, type StyleProp, type TextInputProps, type TextProps, type TextStyle, type ViewStyle, PanResponder} from 'react-native';
import Svg, {Circle} from 'react-native-svg';
import {C,F} from './theme';
import {Icon,Logo,type IconName} from './icons';
import {images} from './assets';
import {candidates,balancedLines} from './balanced';
import {type PersonId} from './model';
export type UIChildren = {children?:React.ReactNode};
export function T({children,size=14,line=20,weight='regular',color=C.ink,serif=false,style,...rest}:UIChildren & TextProps & {size?:number;line?:number;weight?:'regular'|'medium'|'semibold'|'bold';color?:string;serif?:boolean}){
 return <Text {...rest} style={[{fontFamily:serif?F.serif:F[weight],fontSize:size,lineHeight:line,color,includeFontPadding:false},style]}>{children}</Text>;
}
export function Col({children,gap=8,style}:UIChildren&{gap?:number;style?:StyleProp<ViewStyle>}){return <View style={[{gap,flexShrink:0},style]}>{children}</View>;}
export function Row({children,gap=12,style}:UIChildren&{gap?:number;style?:StyleProp<ViewStyle>}){return <View style={[{flexDirection:'row',alignItems:'center',gap,flexShrink:0},style]}>{children}</View>;}
export function Tap({children,onPress,label,style,selected,role='button',testID}:UIChildren&{onPress?:()=>void;label?:string;style?:StyleProp<ViewStyle>;selected?:boolean;role?:'button'|'tab'|'checkbox';testID?:string}){
 return <Pressable onPress={onPress} accessibilityRole={role} accessibilityLabel={label} accessibilityState={selected===undefined?undefined:role==='checkbox'?{checked:selected}:{selected}} testID={testID} style={({pressed})=>[style,pressed&&{opacity:.78}]}>{children}</Pressable>;
}
export function Card({children,style,onPress,label}:UIChildren&{style?:StyleProp<ViewStyle>;onPress?:()=>void;label?:string}){
 const base:ViewStyle={backgroundColor:C.card,borderWidth:1,borderColor:C.line,borderRadius:20,padding:12,flexShrink:0};
 return onPress?<Tap onPress={onPress} label={label} style={[base,style]}>{children}</Tap>:<View style={[base,style]}>{children}</View>;
}
export function Round({icon,onPress,label,size=30,style,iconSize=18}: {icon:IconName;onPress:()=>void;label:string;size?:number;style?:StyleProp<ViewStyle>;iconSize?:number}){
 return <Pressable accessibilityRole="button" accessibilityLabel={label} hitSlop={7} onPress={onPress} style={({pressed})=>[{width:size,height:size,borderRadius:18,borderWidth:1,borderColor:C.line,backgroundColor:C.card,alignItems:'center',justifyContent:'center'},style,pressed&&{opacity:.75}]}><Icon name={icon} size={iconSize}/></Pressable>;
}
export function Brand({right}: {right?:React.ReactNode}){return <Row style={{justifyContent:'space-between',minHeight:30}}><Row gap={6}><View style={{marginLeft:-2}}><Logo/></View><T size={22} line={28} weight="bold" color="#29272a" style={{letterSpacing:-.22}}>elsewhere</T></Row>{right}</Row>;}
class BalancedTitle extends React.Component<{title:string;size:number;line:number},{width:number;measurements:number[]}> {
 state={width:0,measurements:[] as number[]};
 onLayout=(event:LayoutChangeEvent)=>{const width=event.nativeEvent.layout.width;if(Math.abs(width-this.state.width)>.5)this.setState({width});};
 onMeasure=(event:TextLayoutEvent)=>{const measurements=event.nativeEvent.lines.map(line=>line.width);if(measurements.join(',')!==this.state.measurements.join(','))this.setState({measurements});};
 render(){
  const {title,size,line}=this.props;
  if(Platform.OS==='web')return <T testID="balanced-title" accessibilityRole="header" size={size} line={line} weight="semibold" color={C.plum} style={{letterSpacing:-.45}}>{title}</T>;
  const parts=candidates(title);
  const output=balancedLines(title,this.state.measurements,this.state.width);
  return <View onLayout={this.onLayout} style={{overflow:'hidden'}}>
  <T accessibilityRole="header" size={size} line={line} weight="semibold" color={C.plum} textBreakStrategy="balanced" style={{letterSpacing:-.45}}>{output}</T>
  <View key={title+size+line} accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" pointerEvents="none" style={{position:'absolute',top:0,left:0,width:10000,opacity:0}}><T onTextLayout={this.onMeasure} size={size} line={line} weight="semibold" style={{letterSpacing:-.45}}>{parts.items.map(p=>p.text).join('\n')}</T></View>
 </View>;}
}
export function Heading({title,sub,size=30,line=38,subSize=14,subLine=20}: {title:string;sub?:string;size?:number;line?:number;subSize?:number;subLine?:number}){return <Col gap={6}><BalancedTitle key={title+size+line} title={title} size={size} line={line}/>{sub?<T size={subSize} line={subLine} color={C.mute}>{sub}</T>:null}</Col>;}
export function H2({children,size=18}:UIChildren&{size?:number}){return <T accessibilityRole="header" size={size} line={24} weight="bold">{children}</T>;}
export function Button({children,onPress,ghost=false,icon,style,label}:UIChildren&{onPress:()=>void;ghost?:boolean;icon?:IconName;style?:StyleProp<ViewStyle>;label?:string}){
 return <Tap label={label} onPress={onPress} style={[{height:ghost?36:50,borderRadius:ghost?0:16,backgroundColor:ghost?'transparent':C.pink,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:ghost?6:8,flexShrink:0,width:'100%'},style]}>{icon?<Icon name={icon} size={16} color={ghost?C.mute:C.ink2}/>:null}<T size={ghost?15:16} line={ghost?20:21} weight="bold" color={ghost?C.mute:C.ink2} style={{textAlign:'center'}}>{children}</T></Tap>;
}
export function Link({children,onPress,size=13,style}:UIChildren&{onPress:()=>void;size?:number;style?:StyleProp<ViewStyle>}){return <Tap onPress={onPress} style={style}><T size={size} line={18} weight="bold" color={C.plum}>{children}</T></Tap>;}
export function Picture({id,height,radius=12,style,label}: {id:string;height:number;radius?:number;style?:StyleProp<ImageStyle>;label?:string}){return <Image source={images[id]??{uri:id}} resizeMode="cover" style={[{height,width:'100%',borderRadius:radius,backgroundColor:C.sand},style]} accessible={!!label} accessibilityLabel={label}/>;}
export function Avatar({id,size=52,style}: {id:PersonId|'you';size?:number;style?:StyleProp<ImageStyle>}){
 const frame={width:size,height:size,borderRadius:size/2,flexShrink:0};
 return <View accessible={false} style={[frame,{alignItems:'center',justifyContent:'center',backgroundColor:C.sage2},style as StyleProp<ViewStyle>]}><Icon name="user" size={size*.44}/></View>;
}
export function AvatarStack({members,size=32}: {members:PersonId[];size?:number}){return <Row gap={0}>{members.map((id,i)=><Avatar key={id} id={id} size={size} style={{marginLeft:i?-8:0,borderWidth:2,borderColor:C.card}}/>)}</Row>;}
export function BubbleIcon({icon,size=44,color=C.ink,bg=C.sage,iconSize=20}: {icon:IconName;size?:number;color?:string;bg?:string;iconSize?:number}){return <View style={{width:size,height:size,borderRadius:size/2,backgroundColor:bg,alignItems:'center',justifyContent:'center',flexShrink:0}}><Icon name={icon} size={iconSize} color={color}/></View>;}
export function Check({on,size=24}: {on:boolean;size?:number}){return <View style={{height:size,width:size,borderRadius:size/2,borderWidth:1,borderColor:on?C.pink:C.line,backgroundColor:on?C.pink:C.card,alignItems:'center',justifyContent:'center',flexShrink:0}}>{on?<Icon name="check" size={size===20?12:14} strokeWidth={2.5} color={C.ink2}/>:null}</View>;}
export function Chip({children,icon,style}:UIChildren&{icon?:IconName;style?:StyleProp<ViewStyle>}){return <Row gap={6} style={[{backgroundColor:C.sand,borderRadius:14,height:32,paddingHorizontal:8},style]}>{icon?<Icon name={icon} size={16} color="#302c30"/>:null}<T size={12} line={16} weight="bold" color="#302c30" style={{flexShrink:1}}>{children}</T></Row>;}
export function Badge({children,icon,style}:UIChildren&{icon?:IconName;style?:StyleProp<ViewStyle>}){return <Row gap={4} style={[{backgroundColor:C.blush,borderRadius:999,paddingVertical:4,paddingHorizontal:8},style]}>{icon?<Icon name={icon} size={14} color={C.plum}/>:null}<T size={11} line={14} weight="bold" color={C.plum}>{children}</T></Row>;}
export function Field({icon,right,style,search=false,iconSize,...input}:Omit<TextInputProps,'style'>&{icon?:IconName;right?:React.ReactNode;style?:StyleProp<ViewStyle>;search?:boolean;iconSize?:number}){
 return <Row gap={search?8:10} style={[{height:search?44:48,borderRadius:search?14:16,borderWidth:1,borderColor:C.line,backgroundColor:search?C.card:'#fff',paddingHorizontal:14},style]}>{icon?<Icon name={icon} size={iconSize??(search?16:18)} color={C.mute}/>:null}<TextInput {...input} placeholderTextColor={search?C.mute:C.placeholder} style={{flex:1,minWidth:0,height:'100%',padding:0,color:C.ink,fontFamily:F.regular,fontSize:search?14:15,includeFontPadding:false}}/>{right}</Row>;
}
export function Segments<TValue extends string|number>({items,value,onChange,height=36,variant='sage',style}: {items:{value:TValue;label:string}[];value:TValue|TValue[];onChange:(v:TValue)=>void;height?:number;variant?:'sage'|'blush';style?:StyleProp<ViewStyle>}){
 return <Row gap={8} style={style}>{items.map(item=>{const on=Array.isArray(value)?value.includes(item.value):value===item.value;return <Tap key={String(item.value)} selected={on} onPress={()=>onChange(item.value)} style={{flex:1,height,borderRadius:variant==='blush'?16:18,borderWidth:1,borderColor:on&&variant==='sage'?C.sage:C.line,backgroundColor:on?(variant==='sage'?C.sage:C.blush):C.card,alignItems:'center',justifyContent:'center'}}><T size={variant==='blush'?14:13} line={variant==='blush'?18:17} weight="bold" color={on?(variant==='blush'?C.plum:C.ink):C.mute}>{item.label}</T></Tap>})}</Row>;
}
export function Ring({rem,total}: {rem:number;total:number}){
 const r=53.4,c=2*Math.PI*r,spent=total-rem,frac=total>0?Math.max(0,Math.min(1,spent/total)):Number(spent>0);
 const amount='$'+(Math.round(Math.abs(rem)*100)/100),label=rem<0?'over budget':'remaining';
 return <View accessible accessibilityLabel={`${amount} ${label}`} style={{height:120,width:120,alignSelf:'center'}}>
  <Svg height={120} width={120} viewBox="0 0 120 120">
   <Circle cx={60} cy={60} r={r} fill="none" stroke={C.blush} strokeWidth={13.2}/>
   <Circle cx={60} cy={60} r={r} fill="none" stroke={C.plum} strokeWidth={13.2} strokeDasharray={`${c*frac} ${c}`} transform="rotate(-90 60 60)"/>
  </Svg>
  <View style={{position:'absolute',top:0,left:0,right:0,bottom:0,alignItems:'center',justifyContent:'center'}}>
   <T size={14} line={20} weight="bold">{amount}</T><T size={12} line={16} color={C.mute}>{label}</T>
  </View>
 </View>;
}
export function Toggle({on,onPress,label}: {on:boolean;onPress:()=>void;label:string}){return <Pressable accessibilityRole="switch" accessibilityState={{checked:on}} accessibilityLabel={label} hitSlop={8} onPress={onPress} style={{width:44,height:26,borderRadius:13,backgroundColor:on?C.pink:C.line,flexShrink:0}}><View style={{position:'absolute',top:3,left:on?21:3,width:20,height:20,borderRadius:10,backgroundColor:C.card,shadowColor:'#000',shadowOffset:{width:0,height:1},shadowOpacity:.2,shadowRadius:1,elevation:1}}/></Pressable>;}
export function ErrorMessage({children}:UIChildren){return <T accessibilityRole="alert" size={13} line={18} weight="semibold" color={C.error}>{children}</T>;}
type SliderProps={value:number;onChange:(value:number)=>void;label:string};
export function TierSlider(props:SliderProps&{labels:readonly string[]}){
 const {labels,...rest}=props;
 return <RangeSlider {...rest} min={1} max={labels.length} valueText={labels[props.value-1]}
  captions={labels.map((label,i)=>({value:i+1,label}))}/>;
}
export function DollarSlider(props:SliderProps&{max:number;anyAtMax?:boolean}){
 const {max,anyAtMax,...rest}=props;
 return <RangeSlider {...rest} min={0} max={max} valueText={anyAtMax&&props.value===max?'Any price':`$${props.value}`}
  captions={[{value:0,label:'$0'},{value:max,label:anyAtMax?'Any':`$${max}`}]}/>;
}
export function WalkingSlider(props:SliderProps){
 return <RangeSlider {...props} min={1} max={60}
  valueText={`Up to ${props.value} minutes`}
  captions={[{value:1,label:'1 min'},{value:60,label:'60 min'}]}/>;
}
function RangeSlider({value,onChange,label,min,max,valueText,captions}:SliderProps&{
 min:number;max:number;valueText:string;captions:readonly {value:number;label:string}[];
}){
 const thumb=28,pad=thumb/2+2;
 const [width,setWidth]=React.useState(0);
 const live=React.useRef({width,value,min,max,onChange});
 live.current={width,value,min,max,onChange};
 const pick=(x:number)=>{
  const {width:w,value:v,min:lower,max:upper,onChange:change}=live.current;
  const span=w-2*pad;
  if(span<=0)return;
  const next=lower+Math.round(Math.min(1,Math.max(0,(x-pad)/span))*(upper-lower));
  if(next!==v)change(next);
 };
 const pan=React.useRef(PanResponder.create({
  onStartShouldSetPanResponder:()=>true,
  onMoveShouldSetPanResponder:()=>true,
  onPanResponderTerminationRequest:()=>false,
  onPanResponderGrant:e=>pick(e.nativeEvent.locationX),
  onPanResponderMove:e=>pick(e.nativeEvent.locationX),
 })).current;
 const xFor=(n:number)=>pad+((n-min)/(max-min))*Math.max(0,width-2*pad);
 const web=Platform.OS==='web';
 return <View onLayout={e=>setWidth(e.nativeEvent.layout.width)} accessible={!web} accessibilityRole={web?undefined:'adjustable'} accessibilityLabel={web?undefined:label}
   accessibilityValue={web?undefined:{min,max,now:value,text:valueText}}
   accessibilityActions={web?undefined:[{name:'increment'},{name:'decrement'}]}
   onAccessibilityAction={e=>{
    const next=value+(e.nativeEvent.actionName==='increment'?1:-1);
    if(next>=min&&next<=max)onChange(next);
   }} style={{gap:8}}>
  <View testID="range-track" {...(web?{}:pan.panHandlers)} style={{height:44,justifyContent:'center'}}>
   <View pointerEvents="none" style={{height:32,borderRadius:16,backgroundColor:C.sand}}/>
   <View pointerEvents="none" style={{position:'absolute',top:8,left:xFor(value)-thumb/2,width:thumb,height:thumb,borderRadius:thumb/2,backgroundColor:'#fff',borderWidth:1,borderColor:C.line,shadowColor:'#000',shadowOffset:{width:0,height:1},shadowOpacity:.15,shadowRadius:2,elevation:2}}/>
   {web?<input className="elsewhere-slider" aria-label={label} aria-valuetext={valueText} type="range" min={min} max={max} value={value} onChange={event=>onChange(event.currentTarget.valueAsNumber)}/>:null}
  </View>
  <View pointerEvents="none" style={{height:18}}>
   {captions.map(c=><T key={c.value} size={12} line={18} weight={c.value===value?'bold':'regular'} color={c.value===value?C.plum:C.mute}
    style={{position:'absolute',width:52,left:Math.max(0,Math.min(width-52,xFor(c.value)-26)),textAlign:'center'}}>{c.label}</T>)}
  </View>
 </View>;
}
