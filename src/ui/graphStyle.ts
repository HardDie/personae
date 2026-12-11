// Cytoscape styles from the palette in `src/app.css`, read at draw time so they follow the theme. ADR 017.
import type { StylesheetJson } from 'cytoscape'
import type { RelationGroup } from '../domain/types'

const GROUPS: RelationGroup[] = ['family', 'friendly', 'hostile', 'other', 'link']

/** Line style per group, so the groups differ without colour too. */
export const LINE_STYLE: Record<RelationGroup, 'solid' | 'dashed' | 'dotted'> = {
  family: 'solid',
  friendly: 'solid',
  hostile: 'dashed',
  other: 'solid',
  link: 'dotted',
}

function cssVar(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim()
}

/** Styles shared by the local graph and the family tree. */
export function graphStyle(): StylesheetJson {
  const paper = cssVar('--paper')
  const paperDeep = cssVar('--paper-deep')
  const ink = cssVar('--ink')
  const faded = cssVar('--ink-faded')
  const gilt = cssVar('--gilt')
  const accent = cssVar('--accent')
  return [
    {
      selector: 'node',
      style: {
        width: 22,
        height: 22,
        'background-color': paperDeep,
        'border-width': 2,
        'border-color': faded,
        label: 'data(label)',
        color: ink,
        'font-family': 'Literata, Georgia, serif',
        'font-size': 13,
        'text-valign': 'bottom',
        'text-halign': 'center',
        'text-margin-y': 4,
        'text-wrap': 'wrap',
        'text-max-width': '110px',
        'text-outline-color': paper,
        'text-outline-width': 3,
      },
    },
    // Places, groups, items and terms: a square, as in a map legend.
    { selector: 'node[kind != "character"]', style: { shape: 'round-rectangle' } },
    {
      selector: 'node.centre',
      style: { width: 30, height: 30, 'border-color': accent, 'border-width': 3, 'font-weight': 'bold' },
    },
    {
      selector: 'edge',
      style: {
        width: 2,
        'curve-style': 'bezier',
        'line-color': faded,
        label: 'data(label)',
        color: faded,
        'font-family': 'Literata, Georgia, serif',
        'font-size': 11,
        'font-style': 'italic',
        'text-rotation': 'autorotate',
        'text-background-color': paper,
        'text-background-opacity': 1,
        'text-background-padding': '1px',
      },
    },
    ...GROUPS.map((g) => ({
      selector: `edge[group = "${g}"]`,
      style: { 'line-color': cssVar(`--rel-${g}`), 'line-style': LINE_STYLE[g] },
    })),
    // Local graph: a line between two neighbours is a faint hint, without a word.
    { selector: 'edge.aside', style: { width: 1, opacity: 0.45 } },
    // Family tree: few words per node, so larger names.
    { selector: 'node.kin', style: { 'font-size': 16, 'text-max-width': '84px' } },
    // Family tree lines.
    { selector: 'edge.parent', style: { 'curve-style': 'taxi', 'taxi-direction': 'downward', 'line-color': cssVar('--rel-family') } },
    { selector: 'edge.spouse', style: { 'curve-style': 'straight', width: 3, 'line-color': cssVar('--rel-family') } },
    { selector: 'edge.sibling', style: { 'curve-style': 'straight', 'line-style': 'dashed', 'line-color': cssVar('--rel-family') } },
    { selector: 'edge.other', style: { 'curve-style': 'bezier', 'line-style': 'dotted', 'line-color': faded } },
    { selector: 'node:active, node:selected', style: { 'overlay-opacity': 0, 'border-color': gilt } },
    // Series graph: more lines, a larger dot and name; small names hide when zoomed out. ADR 018.
    {
      selector: 'node.u',
      // Cytoscape compares device pixels: names under about 6 CSS px are not drawn.
      style: { width: 'data(size)', height: 'data(size)', 'font-size': 'data(font)', 'min-zoomed-font-size': 6 * devicePixelRatio },
    },
    { selector: 'edge.u', style: { width: 1.5, opacity: 0.7 } },
    { selector: 'node.picked', style: { 'border-color': accent, 'border-width': 3, 'font-weight': 'bold', 'z-index': 10 } },
    { selector: 'edge.u[label != ""]', style: { width: 2.5, opacity: 1, 'z-index': 9 } },
    // A picked node and its neighbours keep their names at any zoom.
    { selector: 'node.picked, node.near', style: { 'min-zoomed-font-size': 0 } },
    { selector: '.faded', style: { opacity: 0.15 } },
  ]
}
