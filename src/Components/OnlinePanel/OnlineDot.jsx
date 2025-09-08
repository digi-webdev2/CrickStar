import React, { useRef, useEffect } from "react";
import { Animated, Easing, StyleSheet } from "react-native";

export default function OnlineDot() {
  const opacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 0.2,
          duration: 600,
          easing: Easing.linear,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 1,
          duration: 600,
          easing: Easing.linear,
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, [opacity]);

  return <Animated.View style={[styles.onlineDot, { opacity }]} />;
}

const styles = StyleSheet.create({
  onlineDot: {
    width: 7,
    height: 7,
    borderRadius: 6,
    backgroundColor: "limegreen",
    borderWidth: 1,
    borderColor: "#ffffffff",
    zIndex: 10,
  },
});
