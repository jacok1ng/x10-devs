import * as SplashScreen from 'expo-splash-screen';
import { useRef, useState } from 'react';
import { Dimensions, StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, Keyframe } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { Colors, Fonts } from '@/constants/theme';

const INITIAL_SCALE_FACTOR = Dimensions.get('screen').height / 90;
const DURATION = 600;

type AnimatedSplashOverlayProps = {
  fontsLoaded?: boolean;
  fontError?: Error | null;
};

export function AnimatedSplashOverlay({
  fontsLoaded = true,
  fontError = null,
}: AnimatedSplashOverlayProps) {
  const [animate, setAnimate] = useState(false);
  const [visible, setVisible] = useState(true);
  const hideStarted = useRef(false);

  if (!visible) return null;

  const fontStatus = fontError ? 'error' : fontsLoaded ? 'loaded' : 'pending';
  const splashKeyframe = new Keyframe({
    0: {
      transform: [{ scale: 1 }],
      opacity: 1,
    },
    20: {
      opacity: 1,
    },
    70: {
      opacity: 0,
      easing: Easing.elastic(0.7),
    },
    100: {
      opacity: 0,
      transform: [{ scale: 1 }],
      easing: Easing.elastic(0.7),
    },
  });

  const brand = (
    <Text
      accessibilityRole="header"
      style={{ color: Colors.dark.text, fontFamily: Fonts.sora.extraBold, fontSize: 24 }}
    >
      RUNING ADJUSTER
    </Text>
  );
  const diagnostic = (
    <View style={styles.diagnostic}>
      <Text accessibilityRole="header" style={styles.diagnosticTitle}>
        Runing Adjuster could not load its fonts.
      </Text>
      <Text selectable style={styles.diagnosticCause}>
        {fontError?.message ?? 'Unknown font loading error.'}
      </Text>
    </View>
  );

  return animate ? (
    <Animated.View
      entering={splashKeyframe.duration(DURATION).withCallback((finished) => {
        'worklet';
        if (finished) {
          scheduleOnRN(setVisible, false);
        }
      })}
      style={styles.splashOverlay}>
      {brand}
    </Animated.View>
  ) : (
    <View
      key={fontStatus}
      onLayout={() => {
        if (fontStatus === 'pending' || hideStarted.current) return;
        hideStarted.current = true;
        SplashScreen.hideAsync()
          .catch((error: unknown) => {
            console.error('Failed to hide native splash screen:', error);
          })
          .finally(() => {
            if (fontStatus === 'loaded') setAnimate(true);
          });
      }}
      style={styles.splashOverlay}>
      {fontStatus === 'error' ? diagnostic : fontStatus === 'loaded' ? brand : null}
    </View>
  );
}

export function AnimatedIcon() {
  return (
    <View style={styles.iconContainer}>
      <Animated.View entering={glowKeyframe.duration(60 * 1000 * 4)} style={styles.glow} />
      <Animated.View entering={iconKeyframe.duration(DURATION)} style={styles.background} />
      <Animated.View entering={brandKeyframe.duration(DURATION)} style={styles.imageContainer}>
        <Text accessibilityRole="header" style={styles.brandMark}>
          Runing{"\n"}Adjuster
        </Text>
      </Animated.View>
    </View>
  );
}

const iconKeyframe = new Keyframe({
  0: {
    transform: [{ scale: INITIAL_SCALE_FACTOR }],
  },
  100: {
    transform: [{ scale: 1 }],
    easing: Easing.elastic(0.7),
  },
});

const brandKeyframe = new Keyframe({
  0: {
    transform: [{ scale: 1.3 }],
    opacity: 0,
  },
  40: {
    transform: [{ scale: 1.3 }],
    opacity: 0,
    easing: Easing.elastic(0.7),
  },
  100: {
    opacity: 1,
    transform: [{ scale: 1 }],
    easing: Easing.elastic(0.7),
  },
});

const glowKeyframe = new Keyframe({
  0: {
    transform: [{ rotateZ: '0deg' }],
  },
  100: {
    transform: [{ rotateZ: '7200deg' }],
  },
});

const styles = StyleSheet.create({
  imageContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
  },
  iconContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.dark.background,
    width: 128,
    height: 128,
  },
  brandMark: {
    color: Colors.dark.text,
    fontFamily: Fonts.sora.extraBold,
    fontSize: 16,
    textAlign: 'center',
  },
  glow: {
    position: 'absolute',
    width: 201,
    height: 201,
    borderRadius: 101,
    backgroundColor: Colors.dark.surfaceLow,
    opacity: 0.6,
  },
  background: {
    position: 'absolute',
    width: 128,
    height: 128,
    borderRadius: 40,
    backgroundColor: Colors.dark.surfaceLow,
  },
  diagnostic: {
    alignItems: 'center',
    gap: 12,
    maxWidth: 320,
    padding: 24,
  },
  diagnosticCause: {
    color: Colors.dark.textSecondary,
    fontSize: 14,
    textAlign: 'center',
  },
  diagnosticTitle: {
    color: Colors.dark.text,
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
  },
  splashOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: Colors.dark.background,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
  },
});
