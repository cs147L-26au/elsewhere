// Native entry inside the official CS 147L starter. No WebView, HTML, or emoji icons.
import React from 'react';
import {ActivityIndicator, StyleSheet, Text, View} from 'react-native';
import {SafeAreaProvider, useSafeAreaInsets} from 'react-native-safe-area-context';
import {useFonts} from 'expo-font';
import {DMSans_400Regular,DMSans_500Medium,DMSans_600SemiBold,DMSans_700Bold} from '@expo-google-fonts/dm-sans';
import {DMSerifDisplay_400Regular} from '@expo-google-fonts/dm-serif-display';
import ElsewhereApp from '../elsewhere/ElsewhereApp';
import {C} from '../elsewhere/theme';


function Screen(){
 const insets=useSafeAreaInsets();
 const [loaded,error]=useFonts({DMSans_400Regular,DMSans_500Medium,DMSans_600SemiBold,DMSans_700Bold,DMSerifDisplay_400Regular});
 // Never silently show system-font substitutes and call them the original design.
 if(error)return <View style={styles.loading}><Text style={{color:C.plum,fontSize:18,textAlign:'center'}}>The Elsewhere fonts could not load.</Text><Text style={{color:C.mute,textAlign:'center'}}>Run the supplied installer, then restart Expo with --clear.</Text></View>;
 if(!loaded)return <View style={styles.loading}><ActivityIndicator color={C.plum} accessibilityLabel="Loading Elsewhere fonts"/></View>;

 return <ElsewhereApp topInset={insets.top} bottomInset={insets.bottom}/>;
}
export default function Index(){return <SafeAreaProvider><Screen/></SafeAreaProvider>;}
const styles=StyleSheet.create({loading:{flex:1,justifyContent:'center',alignItems:'center',backgroundColor:C.bg,padding:24,gap:12}});
