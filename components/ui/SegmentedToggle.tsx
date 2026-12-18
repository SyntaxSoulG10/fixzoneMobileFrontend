import React, { useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, Animated } from 'react-native';

import { makeThemedStyles, useThemedStyles } from '../../context/theme_context';
interface SegmentedToggleProps {
  active: 'login' | 'signup';
  onChange: (value: 'login' | 'signup') => void;
}

const SegmentedToggle: React.FC<SegmentedToggleProps> = ({ active, onChange }) => {
  const styles = useThemedStyles(makeStyles);
  const translateX = useRef(new Animated.Value(0)).current;
  const [containerWidth, setContainerWidth] = React.useState(0);

  useEffect(() => {
    if (containerWidth > 0) {
      Animated.spring(translateX, {
        toValue: active === 'login' ? 0 : containerWidth / 2,
        useNativeDriver: true,
        bounciness: 4,
      }).start();
    }
  }, [active, containerWidth]);

  const onLayout = (event: any) => {
    const { width } = event.nativeEvent.layout;
    if (width !== containerWidth) {
      setContainerWidth(width);
      // If it's the first layout, set the initial position without animation
      if (containerWidth === 0) {
        translateX.setValue(active === 'login' ? 0 : width / 2);
      }
    }
  };

  return (
    <View style={styles.segmentedControl} onLayout={onLayout}>
      <Animated.View 
        style={[
          styles.activeIndicator, 
          { 
            width: '50%',
            transform: [{ translateX }] 
          }
        ]} 
      />
      
      <TouchableOpacity 
        style={styles.segment}
        onPress={() => onChange('login')}
        activeOpacity={0.8}
        accessibilityRole="tab"
        accessibilityState={{ selected: active === 'login' }}
      >
        <Text style={[styles.segmentText, active === 'login' && styles.segmentTextActive]}>
          Login
        </Text>
      </TouchableOpacity>

      <TouchableOpacity 
        style={styles.segment}
        onPress={() => onChange('signup')}
        activeOpacity={0.8}
        accessibilityRole="tab"
        accessibilityState={{ selected: active === 'signup' }}
      >
        <Text style={[styles.segmentText, active === 'signup' && styles.segmentTextActive]}>
          Sign up
        </Text>
      </TouchableOpacity>
    </View>
  );
};

const makeStyles = makeThemedStyles(({ colors }) => ({
  segmentedControl: {
    flexDirection: 'row',
    borderWidth: 1,
    borderColor: colors.primary,
    borderRadius: 30,
    marginBottom: 16,
    overflow: 'hidden',
    height: 50,
    position: 'relative',
    backgroundColor: colors.card,
  },
  activeIndicator: {
    position: 'absolute',
    height: '100%',
    backgroundColor: colors.primary,
    borderRadius: 30,
  },
  segment: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1,
  },
  segmentText: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.primary,
  },
  segmentTextActive: {
    color: colors.onPrimary,
  },
}));

export default SegmentedToggle;
