import type {LocalStorage} from './nearby';
import type {State} from './model';

const prefix='elsewhere-';
export const webStorage:LocalStorage={
 async read(key){return window.localStorage.getItem(prefix+key);},
 async write(key,value){window.localStorage.setItem(prefix+key,value);},
};

export type LocalProfile = Pick<State,'interests'|'budgetPrefs'|'budget'|'availability'|'friends'|'circles'|'importedContacts'|'plans'>;
export function localProfile(state:LocalProfile):LocalProfile{
 const {interests,budgetPrefs,budget,availability,friends,circles,importedContacts,plans}=state;
 const savedContacts=Object.fromEntries(friends.map(id=>[id,importedContacts[id]]).filter(([,name])=>!!name));
 return {interests,budgetPrefs,budget,availability,friends,circles,importedContacts:savedContacts,plans};
}

export function parseLocalProfile(value:string):LocalProfile|null{
 const profile=JSON.parse(value) as LocalProfile|null;
 if(!profile||!Array.isArray(profile.interests)||!Array.isArray(profile.circles)
  ||!Array.isArray(profile.friends)||!Array.isArray(profile.plans)||!profile.budgetPrefs
  ||!profile.budget||!profile.availability||!profile.importedContacts)return null;
 return localProfile(profile);
}
