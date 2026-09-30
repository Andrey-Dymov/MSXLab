import type {Label} from '../backend/types';
import {labelTitle,labelDescription} from '../backend/labelText';
import {StandardReference} from './StandardReference';
export function LabelDescription({label}:{label:Label}){return <StandardReference entriesOverride={[{id:label.id,labelType:label.type,title:'; '+(labelTitle(label)||label.name),name:'',description:labelDescription(label),source:'Метки проекта',origin:'project'}]}/>;}
