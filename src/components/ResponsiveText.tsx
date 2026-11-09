import React, { forwardRef } from 'react';
import { Text as NativeText, TextInput as NativeTextInput, StyleSheet, useWindowDimensions, type TextProps, type TextInputProps, type TextStyle } from 'react-native';
import { responsiveScale } from '../services/responsive-metrics';

function useFontStyle(style: TextProps['style']) {
  const { width } = useWindowDimensions();
  const scale = responsiveScale(width);
  const flat = StyleSheet.flatten(style);
  const adjusted: TextStyle = {};
  for (const key of ['fontSize', 'lineHeight', 'letterSpacing'] as const) {
    const value = flat?.[key];
    if (typeof value === 'number') adjusted[key] = Math.round(value * scale * 100) / 100;
  }
  // Nested Text without an explicit font inherits its parent's scaled size.
  return [style, adjusted];
}
export const ResponsiveText = forwardRef<NativeText, TextProps>((props, ref) =>
  <NativeText {...props} allowFontScaling={false} ref={ref} style={useFontStyle(props.style)} />);
ResponsiveText.displayName = 'ResponsiveText';
export const ResponsiveTextInput = forwardRef<NativeTextInput, TextInputProps>((props, ref) =>
  <NativeTextInput {...props} allowFontScaling={false} ref={ref} style={useFontStyle(props.style)} />);
ResponsiveTextInput.displayName = 'ResponsiveTextInput';
export type ResponsiveText = NativeText;
export type ResponsiveTextInput = NativeTextInput;
