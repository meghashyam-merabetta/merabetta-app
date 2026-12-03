import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

export function HomeHeaderArtwork() {
  return <View pointerEvents="none" accessibilityElementsHidden style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 65 }}>
    <Svg width="100%" height="100%" viewBox="0 0 390 65" preserveAspectRatio="none">
      <Defs>
        <LinearGradient id="homePearl" x1="0" y1="0" x2="0.8" y2="1"><Stop offset="0" stopColor="#F5DFF7" /><Stop offset="0.65" stopColor="#FAEDFB" /><Stop offset="1" stopColor="#DCB7E8" /></LinearGradient>
        <LinearGradient id="homeRoyal" x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor="#B44ACC" /><Stop offset="0.55" stopColor="#8A269F" /><Stop offset="1" stopColor="#571577" /></LinearGradient>
        <LinearGradient id="homeSilk" x1="0" y1="1" x2="0.8" y2="0"><Stop offset="0" stopColor="#F0D8F6" /><Stop offset="0.55" stopColor="#E2A7ED" /><Stop offset="1" stopColor="#A644C0" /></LinearGradient>
        <LinearGradient id="homeGold" x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor="#FFD780" /><Stop offset="0.5" stopColor="#FF9F34" /><Stop offset="1" stopColor="#BD66B5" /></LinearGradient>
      </Defs>
      <Path d="M0 0 H390 V56 C331 52 291 72 225 56 C188 43 163 59 116 55 C70 52 39 47 0 58 Z" fill="url(#homePearl)" />
      <Path d="M122 -20 C193 -7 243 27 285 47 C310 60 331 59 352 57 C298 39 277 4 268 -20 Z" fill="url(#homeSilk)" />
      <Path d="M227 -20 C243 15 261 39 303 54 C335 66 363 55 390 47 V-20 Z" fill="url(#homeRoyal)" />
      <Path d="M227 -20 C241 9 252 27 269 39 C248 18 240 -1 237 -20 Z" fill="url(#homeGold)" />
      <Path d="M122 -20 C193 -7 243 27 285 47 C310 60 331 59 352 57" fill="none" stroke="#FFF5FF" strokeOpacity="0.45" strokeWidth="0.7" />
    </Svg>
  </View>;
}

/** One continuous, non-interactive canvas behind every app page. */
export function AppBackdrop({ home = false }: { home?: boolean }) {
  return <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={StyleSheet.absoluteFill}>
    <Svg width="100%" height="100%" viewBox="0 0 390 844" preserveAspectRatio="none">
      <Defs>
        <LinearGradient id="page" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#EED9FA" /><Stop offset="0.45" stopColor="#FAF2FF" /><Stop offset="1" stopColor="#EEDDF8" /></LinearGradient>
        <LinearGradient id="violet" x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor="#A957CB" stopOpacity="0.24" /><Stop offset="0.55" stopColor="#C592E2" stopOpacity="0.15" /><Stop offset="1" stopColor="#B06CD1" stopOpacity="0.23" /></LinearGradient>
        <LinearGradient id="rose" x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor="#E4B5F2" stopOpacity="0.25" /><Stop offset="1" stopColor="#C697E5" stopOpacity="0.12" /></LinearGradient>
        <LinearGradient id="headerFlow" x1="0" y1="0" x2="0.35" y2="1"><Stop offset="0" stopColor="#38085E" /><Stop offset="0.42" stopColor="#8B36A8" stopOpacity="0.8" /><Stop offset="1" stopColor="#D6AFEA" stopOpacity="0.1" /></LinearGradient>
        <LinearGradient id="royalCorner" x1="1" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#280543" /><Stop offset="0.6" stopColor="#4B0C73" /><Stop offset="1" stopColor="#762097" /></LinearGradient>
        <LinearGradient id="greetingFlow" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#5C167D" /><Stop offset="0.7" stopColor="#802B9B" /><Stop offset="1" stopColor="#EBD7F6" stopOpacity="0.1" /></LinearGradient>
      </Defs>
      <Rect width="390" height="844" fill="url(#page)" />
      {!home && <Path d="M190 -30 C230 19 241 73 321 111 C374 136 396 164 410 218 L430 218 L430 -30 Z" fill="url(#headerFlow)" />}
      {!home && <Path d="M179 -30 C219 19 230 82 313 120 C365 145 390 178 405 225" fill="none" stroke="#D6ABE9" strokeWidth="10" strokeOpacity="0.55" />}
      {!home && <Path d="M216 -20 C266 22 313 73 410 102 L430 -20 Z" fill="url(#royalCorner)" />}
      {!home && <Path d="M215 -20 C265 23 311 75 408 104" fill="none" stroke="#FFAA48" strokeWidth="3" />}
      {home ? <Path d="M390 180 C300 265 420 363 337 490 C291 565 356 664 410 704 L430 704 L430 180 Z" fill="url(#rose)" opacity="0.35" /> : <>
      <Path d="M390 0 C307 116 437 212 334 326 C225 448 294 531 390 629 L430 629 L430 0 Z" fill="url(#violet)" />
      <Path d="M399 4 C316 125 449 219 345 337 C242 454 307 535 403 631" fill="none" stroke="#CFA7E7" strokeWidth="20" strokeOpacity="0.24" />
      <Path d="M399 7 C318 127 448 219 345 337" fill="none" stroke="#F3B369" strokeWidth="2" strokeOpacity="0.35" />
      <Path d="M0 215 C104 278 -43 373 48 475 C129 567 45 647 0 712 L-40 712 L-40 215 Z" fill="url(#rose)" />
      <Path d="M-8 224 C90 285 -54 378 36 479 C116 568 29 650 -8 710" fill="none" stroke="#DFC2EF" strokeWidth="14" strokeOpacity="0.3" />
      <Path d="M-20 810 C64 671 177 829 292 723 C350 668 388 687 420 730 L420 884 L-20 884 Z" fill="url(#violet)" />
      <Path d="M-20 824 C68 689 181 849 304 735 C353 690 390 705 420 746" fill="none" stroke="#E4C7F0" strokeWidth="18" strokeOpacity="0.45" />
      </>}
    </Svg>
  </View>;
}
