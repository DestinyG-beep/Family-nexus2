import { useColorScheme, useWindowDimensions } from 'react-native';

import { useAuth } from '../context/AuthContext';
import { darkColors, lightColors } from './tokens';

export function useAppTheme() {
  const { themePreference } = useAuth();
  const systemScheme = useColorScheme();
  const { width, height } = useWindowDimensions();
  const isDark = themePreference === 'DARK' || (themePreference === 'SYSTEM' && systemScheme === 'dark');
  const isCompact = width < 380;
  const isTablet = width >= 768;
  return {
    colors: isDark ? darkColors : lightColors,
    isDark,
    layout: {
      width,
      height,
      isCompact,
      isTablet,
      isLandscape: width > height,
      gutter: width < 360 ? 16 : width < 720 ? 20 : 32,
      contentMaxWidth: isTablet ? 1120 : 760,
    },
  };
}
