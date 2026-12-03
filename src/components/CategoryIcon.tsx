import { ResponsiveText as Text } from './ResponsiveText';
import React from 'react';
import { View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { labVisual } from '../services/lab-visuals';

type Glyph = React.ComponentProps<typeof MaterialCommunityIcons>['name'];
// A medical symbol plus a category-specific badge distinguishes related categories
// (for example, a heart profile from a blood test for a heart attack).
const symbols: [RegExp, Glyph][] = [
  [/breast|women cancer/i, 'ribbon'], [/prostate/i, 'human-male'],
  [/leukemia|cancer/i, 'ribbon'], [/rheumatoid|arthritis/i, 'bone'],
  [/asthma|pneumonia|tuberculosis|\btb\b|smoking/i, 'lungs'],
  [/heart attack|heart$|hypertension/i, 'heart-pulse'], [/heartburn|pylori/i, 'stomach'],
  [/kidney/i, 'water-sync'], [/liver|hepatitis|jaundice/i, 'medical-bag'],
  [/diabet/i, 'diabetes'], [/anemia|iron deficiency/i, 'water-plus'],
  [/allergy/i, 'flower-pollen'],
  [/autoimmune/i, 'shield-check'], [/genetic/i, 'dna'],
  [/epilepsy/i, 'brain'], [/thyroid|hormone/i, 'molecule'],
  [/antenatal|pregnan/i, 'human-pregnant'], [/infertility|fertility/i, 'human-male-female'],
  [/menstrual|pcod/i, 'calendar-heart'], [/sexual|std|hiv/i, 'shield-account'],
  [/women/i, 'human-female'], [/bones/i, 'bone'], [/vitamin/i, 'pill'],
  [/nutrition/i, 'food-apple'], [/junk food/i, 'hamburger'],
  [/dengue|malaria/i, 'bug'], [/infection/i, 'bacteria'],
  [/fever/i, 'thermometer'], [/fatigue/i, 'battery-low'],
  [/sleep/i, 'sleep'], [/stress/i, 'head-heart'], [/anger/i, 'emoticon-angry-outline'],
  [/alcohol/i, 'glass-wine'], [/medicine/i, 'pill-multiple'],
  [/sedentary/i, 'seat'], [/fit india/i, 'run'], [/lifestyle/i, 'walk'],
  [/full body/i, 'human'], [/routine|general/i, 'clipboard-pulse'],
  [/combo/i, 'package-variant-closed'], [/popular/i, 'star-circle'],
  [/demographic/i, 'account-group'], [/seasonal/i, 'weather-partly-cloudy'],
  [/raksha/i, 'human-male-female-child'], [/occasion/i, 'gift'], [/offer/i, 'sale'],
  [/tax/i, 'receipt'], [/specialized/i, 'microscope'], [/special package/i, 'package-variant'],
  [/blood/i, 'water'],
];
const badges: Record<string, string> = {
  'Full Body': 'BODY', 'Full Body - Addon': '+BODY', 'Full Body Check Up': 'CHECK',
  'Hormone': 'HORM', 'Hormone Tests': 'H-TEST', 'Kidney': 'KID', 'Kidney Profile': 'K-PRO',
  'Liver': 'LIV', 'Liver Profile': 'L-PRO', 'Women Health': 'W-H', 'Womens Health': 'WELL',
  'Women Wellness': 'CARE', 'Fever': 'TEMP', 'Fever package': 'FEVER',
  'Infection or Fever': 'INF-F', 'infection': 'INF', 'Diabetes': 'GLU', 'Diabetes Screening': 'SCREEN',
  'Special Occasion/offers': 'EVENT', 'Special Offers': 'OFFER', 'Special Package': 'SPECIAL',
};
export function CategoryIcon({ name, kind, compact = false }: { name: string; kind: 'test' | 'package'; compact?: boolean }) {
  const visual = labVisual(name);
  const icon = (visual.icon !== 'test-tube' ? visual.icon : symbols.find(([pattern]) => pattern.test(name))?.[1] || visual.icon) as Glyph;
  const badge = badges[name] || name.split(/[\s/-]+/).map(word => word[0]).join('').toUpperCase();
  if (compact) return <View accessible={false} style={{ width: 42, height: 42, alignItems: 'center', justifyContent: 'center', borderRadius: 13, backgroundColor: visual.background }}><MaterialCommunityIcons name={icon} size={27} color={visual.foreground} /></View>;
  return <View accessible={false} style={{ alignItems: 'center' }}>
    <LinearGradient colors={[visual.foreground, visual.highlight]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
      style={{ width: 84, minHeight: 88, paddingVertical: 9, alignItems: 'center', justifyContent: 'center', gap: 4, borderRadius: 27, shadowColor: '#4E276B', shadowOpacity: 0.2, shadowRadius: 8, shadowOffset: { width: 0, height: 4 }, elevation: 3 }}>
      <View style={{ width: 52, height: 52, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFF24' }}>
        <MaterialCommunityIcons name={icon} size={42} color="#FFFFFF" />
      </View>
      <Text style={{ fontSize: 9, fontWeight: '800', letterSpacing: 0.8, color: '#FFFFFF' }}>{badge}</Text>
    </LinearGradient>
    <View style={{ position: 'absolute', right: -6, bottom: -4, width: 29, height: 29, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F5803D', borderRadius: 11, borderWidth: 2, borderColor: '#FFFFFF' }}>
      <MaterialCommunityIcons name={kind === 'package' ? 'package-variant' : 'test-tube'} size={16} color="#382314" />
    </View>
  </View>;
}
