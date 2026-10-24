import { ImageSourcePropType } from "react-native";
const local: Record<string, ImageSourcePropType> = {
  "campaign/family-care.png": require("../../assets/images/campaign/family-care.png"),
  "campaign/home-testing.png": require("../../assets/images/campaign/home-testing.png"),
  "campaign/essentials.png": require("../../assets/images/campaign/essentials.png"),
  "hero.png": require("../../assets/images/optimized/hero.png"),
  "medicine.png": require("../../assets/images/optimized/medicine.png"),
  "vitamins.png": require("../../assets/images/optimized/vitamins.png"),
  "device.png": require("../../assets/images/optimized/device.png"),
  "skincare.png": require("../../assets/images/optimized/skincare.png"),
  "lab.png": require("../../assets/images/optimized/lab.png"),
  "diapers.png": require("../../assets/images/optimized/diapers.png"),
  "mobility.png": require("../../assets/images/optimized/mobility.png"),
  "furniture.png": require("../../assets/images/optimized/furniture.png"),
};
export function asset(name: string): ImageSourcePropType {
  if (name.startsWith('campaign/') && local[name]) return local[name];
  if (/^https?:\/\//i.test(name)) return { uri: name };
  const base = process.env.EXPO_PUBLIC_CDN_URL?.replace(/\/$/, "");
  return base ? { uri: `${base}/${name.replace(/^\/+/, '')}` } : local[name] || { uri: name };
}
