import 'react-native-url-polyfill/auto';
import {createClient,type User} from '@supabase/supabase-js';
import {supabaseAuthStorage} from './deviceStorage';

export interface ElsewhereAuthUser {
 id:string;
 email:string|null;
 firstName:string;
 lastName:string;
}

export function elsewhereAuthUser(user:User):ElsewhereAuthUser{
 const metadata=user.user_metadata;
 return {
  id:user.id,
  email:user.email??null,
  firstName:typeof metadata.first_name==='string'?metadata.first_name:'',
  lastName:typeof metadata.last_name==='string'?metadata.last_name:'',
 };
}

const supabaseUrl=process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabaseAnonKey=process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

export const supabase=supabaseUrl&&supabaseAnonKey
 ?createClient(supabaseUrl,supabaseAnonKey,{
  auth:{
   storage:supabaseAuthStorage,
   autoRefreshToken:true,
   persistSession:true,
   detectSessionInUrl:false,
  },
 })
 :null;

export const supabaseConfigured=supabase!==null;
