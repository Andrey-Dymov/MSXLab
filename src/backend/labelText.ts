import type {Label} from './types';
export function labelDescription(label:Pick<Label,'description'|'comment'>){return label.description??label.comment;}
export function labelTitle(label:Pick<Label,'title'|'comment'>){return label.title??(label.comment.trim().split(/\s+/).length<=8&&!label.comment.includes('\n')?label.comment.trim():'');}
export function labelTooltip(label:Pick<Label,'title'|'description'|'comment'>){return [...new Set([labelTitle(label),labelDescription(label)].filter(Boolean))].join('\n\n');}
