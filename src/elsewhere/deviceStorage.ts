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
