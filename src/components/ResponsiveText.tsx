import React, { forwardRef } from 'react';
import { Text as NativeText, TextInput as NativeTextInput, StyleSheet, useWindowDimensions, type TextProps, type TextInputProps, type TextStyle } from 'react-native';
import { responsiveScale } from '../services/responsive-metrics';
import { inputTypography, typography } from '../theme';

function useFontStyle(style: TextProps['style'], input = false) {
  const { width } = useWindowDimensions();
  const scale = Math.min(1, responsiveScale(width));
  const flat = StyleSheet.flatten(style);
  const adjusted: TextStyle = { includeFontPadding: false, fontFamily: inputTypography.fontFamily };
  for (const key of ['fontSize', 'lineHeight', 'letterSpacing'] as const) {
    const value = flat?.[key];
    if (typeof value === 'number') adjusted[key] = Math.round(value * scale * 100) / 100;
  }
  if (!input && typeof flat?.fontSize === 'number') {
    const role = flat.fontSize >= 26 ? typography.display : flat.fontSize >= 19 ? typography.page : flat.fontSize >= 16 ? typography.section : flat.fontSize >= 14 ? typography.body : flat.fontSize >= 12 ? typography.caption : typography.meta;
    const size = role.fontSize;
    adjusted.fontSize = size * scale;
    adjusted.lineHeight = Math.round(role.lineHeight * scale);
  }
  // Nested Text without an explicit font inherits its parent's scaled size.
  return [style, adjusted];
}
export const ResponsiveText = forwardRef<NativeText, TextProps>((props, ref) =>
  <NativeText {...props} allowFontScaling={false} ref={ref} style={useFontStyle(props.style)} />);
ResponsiveText.displayName = 'ResponsiveText';
export const ResponsiveTextInput = forwardRef<NativeTextInput, TextInputProps>((props, ref) =>
  <NativeTextInput {...props} allowFontScaling={false} ref={ref} style={useFontStyle(props.style, true)} />);
ResponsiveTextInput.displayName = 'ResponsiveTextInput';
export type ResponsiveText = NativeText;
export type ResponsiveTextInput = NativeTextInput;
