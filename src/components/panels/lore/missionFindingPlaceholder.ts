import { isValidElement, type ReactNode } from 'react';
import type { MissionFinding } from './loreContent';

const loremWords = (`Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor
incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud
exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat. Duis aute irure
dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur.
Excepteur sint occaecat cupidatat non proident.`).toLowerCase().match(/[a-z]+/g)!;

export function plainText(node: ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(plainText).join('');
  if (isValidElement<{ children?: ReactNode }>(node)) return plainText(node.props.children);
  return '';
}

export function plainTextLength(node: ReactNode): number {
  return plainText(node).length;
}

function wordAt(index: number): string {
  return loremWords[((index % loremWords.length) + loremWords.length) % loremWords.length];
}

/** Very short titles can need a later, shorter word (for example, Sol). */
function firstWordIndex(index: number, maxLength: number): number {
  for (let offset = 0; offset < loremWords.length; offset++) {
    if (wordAt(index + offset).length <= maxLength) return index + offset;
  }
  return -1;
}

function loremPlaceholder(realLength: number, index: number, separator = ' ', fullStop = false): string {
  const maxLength = Math.floor(realLength * 0.85) - (fullStop ? 1 : 0);
  const start = firstWordIndex(index, maxLength);
  if (start < 0) return '';
  let text = wordAt(start);
  for (let offset = 1; ; offset++) {
    const next = separator + wordAt(start + offset);
    if (text.length + next.length > maxLength) break;
    text += next;
  }
  return text[0].toUpperCase() + text.slice(1) + (fullStop ? '.' : '');
}

export function contentPlaceholder(finding: MissionFinding, index: number): string {
  return loremPlaceholder(plainTextLength(finding.content), index, ' ', true);
}

export function topicPlaceholder(finding: MissionFinding, index: number): string {
  return loremPlaceholder(finding.topic.length, index);
}

export function locationsPlaceholder(finding: MissionFinding, index: number): string {
  const locations = finding.locations?.map((location) => location.name).join(' / ') ?? '';
  return loremPlaceholder(locations.length, index, ' / ');
}

export function matchupsPlaceholder(finding: MissionFinding, index: number): string {
  let wordIndex = index;
  return finding.matchups.map((species) => species.map((id, speciesIndex) => {
    const separator = speciesIndex === 1 ? ' v ' : speciesIndex > 1
      ? speciesIndex === species.length - 1 ? ' & ' : ', '
      : '';
    const word = wordAt(firstWordIndex(wordIndex++, id.length));
    return separator + word.toUpperCase();
  }).join('')).join(' + ');
}
