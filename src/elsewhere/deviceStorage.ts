import {Platform} from 'react-native';
import type {LocalStorage} from './nearby';
import {webStorage} from './storage';

function file(key:string){
 // Expo already installs this module. Load it lazily so older binaries can still open the app.
 const {File,Paths}=require('expo-file-system') as typeof import('expo-file-system');
 return new File(Paths.document,`elsewhere-${key}.json`);
}

export const deviceStorage:LocalStorage=Platform.OS==='web'?webStorage:{
 async read(key){
  const target=file(key);
  return target.exists?target.text():null;
 },
 async write(key,value){
  const target=file(key);
  target.write(value);
 },
};

const authStorageKey=(key:string)=>`supabase-auth-${encodeURIComponent(key)}`;
export const supabaseAuthStorage=Platform.OS==='web'?{
 async getItem(key:string){return window.localStorage.getItem(authStorageKey(key));},
 async setItem(key:string,value:string){window.localStorage.setItem(authStorageKey(key),value);},
 async removeItem(key:string){window.localStorage.removeItem(authStorageKey(key));},
}:{
 async getItem(key:string){
  const target=file(authStorageKey(key));
  return target.exists?target.text():null;
 },
 async setItem(key:string,value:string){await file(authStorageKey(key)).write(value);},
 async removeItem(key:string){
  const target=file(authStorageKey(key));
  if(target.exists)target.delete();
 },
};
