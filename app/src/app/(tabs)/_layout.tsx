import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs } from 'expo-router';

import type { IconName } from '@/components/ui';
import { colors } from '@/theme';

const tabs: { name: string; title: string; icon: IconName; iconActive: IconName }[] = [
  { name: 'index', title: 'Eventos', icon: 'list-outline', iconActive: 'list' },
  { name: 'map', title: 'Mapa', icon: 'map-outline', iconActive: 'map' },
  { name: 'categories', title: 'Categorias', icon: 'pricetags-outline', iconActive: 'pricetags' },
  { name: 'locations', title: 'Locais', icon: 'location-outline', iconActive: 'location' },
  { name: 'profile', title: 'Perfil', icon: 'person-circle-outline', iconActive: 'person-circle' },
];

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border, paddingTop: 6 },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
        headerStyle: { backgroundColor: colors.background },
        headerShadowVisible: false,
        headerTitleStyle: { fontWeight: '800', fontSize: 22, color: colors.text },
        headerTitleAlign: 'left',
        sceneStyle: { backgroundColor: colors.background },
      }}>
      {tabs.map((t) => (
        <Tabs.Screen
          key={t.name}
          name={t.name}
          options={{
            title: t.title,
            tabBarIcon: ({ color, focused, size }) => (
              <Ionicons name={focused ? t.iconActive : t.icon} size={size} color={String(color)} />
            ),
          }}
        />
      ))}
    </Tabs>
  );
}
