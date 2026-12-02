import type {PhoneContact} from './model';

interface SelectedContact {
 id:string;
 getFullName():Promise<string>;
}

export async function pickPhoneContact():Promise<PhoneContact|null>{
 // Load the native module only when the user opens the picker.
 const {Contact}=require('expo-contacts') as {
  Contact:{presentPicker():Promise<SelectedContact|null>};
 };
 const contact=await Contact.presentPicker();
 if(!contact)return null;
 const name=(await contact.getFullName()).trim();
 if(!name)throw new Error('Choose a contact with a name.');
 return {id:contact.id,name};
}
