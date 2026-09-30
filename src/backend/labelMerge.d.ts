import type {Label} from './types';
export function labelAddressKey(label:Label):string;
export function labelTypePriority(type:string):number;
export function mergeSameAddressLabels(labels:Label[]):Label[];
