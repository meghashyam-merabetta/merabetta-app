// Widths are logical pixels (not device pixel resolution). Keep columns and
// measured carousel widths unchanged; scale typography and visual spacing.
export function responsiveScale(width: number) {
  return Math.min(1.25, Math.max(0.85, Math.min(width, 780) / 390));
}
const scaled = new Set([
  'fontSize', 'lineHeight', 'letterSpacing', 'padding', 'paddingHorizontal',
  'paddingVertical', 'paddingTop', 'paddingBottom', 'paddingLeft', 'paddingRight',
  'paddingStart', 'paddingEnd', 'margin', 'marginHorizontal', 'marginVertical',
  'marginTop', 'marginBottom', 'marginLeft', 'marginRight', 'marginStart', 'marginEnd',
  'gap', 'rowGap', 'columnGap', 'borderRadius', 'borderTopLeftRadius',
  'borderTopRightRadius', 'borderBottomLeftRadius', 'borderBottomRightRadius',
]);
export function scaleStyle(style: Record<string, unknown>, scale: number) {
  return Object.fromEntries(Object.entries(style).map(([key, value]) => [key,
    scaled.has(key) && typeof value === 'number' ? Math.round(value * scale * 100) / 100 : value,
  ]));
}
