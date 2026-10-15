import { ImageSourcePropType } from "react-native";
const local: Record<string, ImageSourcePropType> = {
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
  if (/^https?:\/\//i.test(name)) return { uri: name };
  const base = process.env.EXPO_PUBLIC_CDN_URL?.replace(/\/$/, "");
  return base ? { uri: `${base}/${name}` } : local[name] || local["hero.png"];
}
