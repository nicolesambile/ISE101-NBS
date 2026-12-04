import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useColorScheme } from 'react-native';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import { AnnouncementProvider } from '@/context/AnnouncementContext';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const colorScheme = useColorScheme();
  return (
    <AnnouncementProvider>
      <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
        <AnimatedSplashOverlay />
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen
            name="announcements/[id]"
            options={{ headerShown: true, title: 'Announcement' }}
          />
          <Stack.Screen
            name="announcements/submit"
            options={{ headerShown: true, title: 'Create Announcement' }}
          />
          <Stack.Screen
            name="announcements/remote"
            options={{ headerShown: true, title: 'Remote Announcements' }}
          />
        </Stack>
      </ThemeProvider>
    </AnnouncementProvider>
  );
}
