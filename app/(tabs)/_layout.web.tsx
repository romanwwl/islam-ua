import React from 'react';
import { View } from 'react-native';
import { Tabs, useIsFocused } from 'expo-router';
import { TabBar } from '../../components/TabBar';

// The web navigator keeps inactive transparent tabs mounted over the shared background.
function Scene({ children }: React.PropsWithChildren) {
  const focused = useIsFocused();
  return <View style={{ flex: 1, display: focused ? 'flex' : 'none' }}>{children}</View>;
}

export default function TabsLayout() {
  return (
    <Tabs tabBar={props => <TabBar {...props} />}
      screenLayout={({ children }) => <Scene>{children}</Scene>}
      screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: 'transparent' } }}>
      <Tabs.Screen name="index" options={{ title: 'Учёба' }} />
      <Tabs.Screen name="profile" options={{ title: 'Профиль' }} />
    </Tabs>
  );
}
