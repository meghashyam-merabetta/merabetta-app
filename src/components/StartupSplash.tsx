import React from "react";
import { ImageBackground, StyleSheet } from "react-native";
import { StatusBar } from "expo-status-bar";

export function StartupSplash() {
  return (
    <ImageBackground
      source={require("../../assets/images/startup-splash.png")}
      style={styles.screen}
      resizeMode="stretch"
      accessible
      accessibilityLabel="Merabetta is loading"
    >
      <StatusBar style="dark" translucent backgroundColor="transparent" />
    </ImageBackground>
  );
}

const styles = StyleSheet.create({ screen: { flex: 1, backgroundColor: "#f6eafa" } });
