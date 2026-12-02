// Native entry inside the official CS 147L starter. No WebView, HTML, or emoji icons.
import React, {useEffect, useState} from 'react';
import {ActivityIndicator, Platform, StyleSheet, Text, View} from 'react-native';
import {SafeAreaProvider, useSafeAreaInsets} from 'react-native-safe-area-context';
import {useFonts} from 'expo-font';
import {DMSans_400Regular,DMSans_500Medium,DMSans_600SemiBold,DMSans_700Bold} from '@expo-google-fonts/dm-sans';
import {DMSerifDisplay_400Regular} from '@expo-google-fonts/dm-serif-display';
import * as WebBrowser from 'expo-web-browser';
import * as Google from 'expo-auth-session/providers/google';
import Constants from 'expo-constants';
import ElsewhereApp from '../elsewhere/ElsewhereApp';
import {deviceStorage} from '../elsewhere/deviceStorage';
import {C} from '../elsewhere/theme';
import {pickPhoneContact} from '../elsewhere/contacts';
import {revokeGoogleToken} from '../elsewhere/googleCalendar';

WebBrowser.maybeCompleteAuthSession();

function Screen(){
 const insets=useSafeAreaInsets();
 const [loaded,error]=useFonts({DMSans_400Regular,DMSans_500Medium,DMSans_600SemiBold,DMSans_700Bold,DMSerifDisplay_400Regular});
 const [googleToken,setGoogleToken]=useState<string|null>(null);
 const [googleAuthError,setGoogleAuthError]=useState('');
 const {googleIosClientId:iosClientId,googleIosRedirectUri:iosRedirectUri}=Constants.expoConfig?.extra??{};
 const androidClientId=process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID??process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID;
 const webClientId=process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID??process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID;
 const activeClientId=Platform.OS==='ios'?iosClientId:Platform.OS==='android'?androidClientId:webClientId;
 const googleAuthConfigured=Boolean(activeClientId)&&(Platform.OS!=='ios'||Boolean(iosRedirectUri));
 const [request,response,promptAsync]=Google.useAuthRequest({
  iosClientId:iosClientId??'GOOGLE_IOS_CLIENT_ID_NOT_CONFIGURED',
  androidClientId:androidClientId??'GOOGLE_ANDROID_CLIENT_ID_NOT_CONFIGURED',
  webClientId:webClientId??'GOOGLE_WEB_CLIENT_ID_NOT_CONFIGURED',
  ...(Platform.OS==='ios'&&iosRedirectUri?{redirectUri:iosRedirectUri}:{}),
  scopes:[
   'https://www.googleapis.com/auth/calendar.freebusy',
   Platform.OS==='ios'
    ?'https://www.googleapis.com/auth/calendar.events.owned'
    :'https://www.googleapis.com/auth/calendar.events',
  ],
 });

 useEffect(() => {
  if(response?.type==='success'){
   const token=response.authentication?.accessToken??response.params.access_token;
   if(token){setGoogleToken(token);setGoogleAuthError('');}
   else setGoogleAuthError('Google sign-in succeeded but did not return a Calendar access token.');
  }else if(response?.type==='error'){
   setGoogleAuthError(response.error?.message??'Google sign-in failed.');
  }
 }, [response]);

 // Never silently show system-font substitutes and call them the original design.
 if(error)return <View style={styles.loading}><Text style={{color:C.plum,fontSize:18,textAlign:'center'}}>The Elsewhere fonts could not load.</Text><Text style={{color:C.mute,textAlign:'center'}}>Run the supplied installer, then restart Expo with --clear.</Text></View>;
 if(!loaded)return <View style={styles.loading}><ActivityIndicator color={C.plum} accessibilityLabel="Loading Elsewhere fonts"/></View>;

 return (
  <ElsewhereApp
   storage={deviceStorage}
   onPickPhoneContact={Platform.OS==='ios'||Platform.OS==='android'?pickPhoneContact:undefined}
   topInset={insets.top}
   bottomInset={insets.bottom}
   googleToken={googleToken}
   googleAuthConfigured={googleAuthConfigured}
   googleAuthError={googleAuthError}
   onConnectGoogle={async()=>{
    setGoogleAuthError('');
    if(!googleAuthConfigured){setGoogleAuthError('Set the platform Google OAuth client ID in your local .env file first.');return;}
    if(!request){setGoogleAuthError('Google sign-in is still initializing. Try again in a moment.');return;}
    try{
     const result=await promptAsync();
     if(result.type==='error')setGoogleAuthError(result.error?.message??'Google sign-in failed.');
    }catch(connectError){
     setGoogleAuthError(connectError instanceof Error?connectError.message:'Could not start Google sign-in.');
    }
   }}
   onDisconnectGoogle={async()=>{
    if(!googleToken)return;
    try{
     await revokeGoogleToken(googleToken);
     setGoogleAuthError('');
    }catch(disconnectError){
     const message=disconnectError instanceof Error?disconnectError.message:'Google could not revoke this authorization.';
     setGoogleAuthError(`${message} Your token was cleared from this app; revoke access in your Google Account if needed.`);
    }finally{
     setGoogleToken(null);
    }
   }}
  />
 );
}
export default function Index(){return <SafeAreaProvider><Screen/></SafeAreaProvider>;}
const styles=StyleSheet.create({loading:{flex:1,justifyContent:'center',alignItems:'center',backgroundColor:C.bg,padding:24,gap:12}});
