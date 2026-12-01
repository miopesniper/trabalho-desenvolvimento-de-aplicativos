import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useCallback } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';

import { Fab, LoadingView, MessageView } from '@/components/ui';
import { useApiData } from '@/hooks/use-api-data';
import { api } from '@/lib/api';
import { colors, font, radius, shadow, spacing } from '@/theme';

export default function LocationsScreen() {
  const fetcher = useCallback(() => api.listLocations(), []);
  const { data, error, loading, refreshing, refresh, reload } = useApiData(fetcher);

  if (loading && !data) return <LoadingView />;

  return (
    <View style={{ flex: 1 }}>
      {error && !data ? (
        <MessageView icon="cloud-offline-outline" title="Não foi possível carregar" message={error} action={{ title: 'Tentar de novo', onPress: reload }} />
      ) : (
        <FlatList
          data={data ?? []}
          keyExtractor={(l) => String(l.id)}
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} colors={[colors.primary]} />}
          ListHeaderComponent={<Text style={[font.small, { marginBottom: spacing.xs }]}>{data?.length ?? 0} locais cadastrados</Text>}
          renderItem={({ item }) => (
            <Pressable
              onPress={() => router.push({ pathname: '/location-form', params: { id: String(item.id) } })}
              style={({ pressed }) => [styles.item, pressed && { opacity: 0.85 }]}>
              <View style={styles.icon}>
                <Ionicons name="location" size={20} color={colors.primary} />
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={[font.body, { fontWeight: '700' }]}>{item.name}</Text>
                {item.address ? (
                  <Text style={font.small} numberOfLines={1}>
                    {item.address}
                  </Text>
                ) : null}
                <Text style={styles.coords}>
                  {item.latitude.toFixed(6)}, {item.longitude.toFixed(6)}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
            </Pressable>
          )}
          ListEmptyComponent={<MessageView icon="location-outline" title="Nenhum local" message="Toque no + para cadastrar." />}
        />
      )}

      <Fab label="Novo local" onPress={() => router.push('/location-form')} />
    </View>
  );
}

const styles = StyleSheet.create({
  list: { padding: spacing.lg, paddingBottom: 100, gap: spacing.sm, flexGrow: 1 },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    padding: spacing.md,
    borderRadius: radius.md,
    ...shadow,
    shadowOpacity: 0.05,
  },
  icon: {
    width: 40,
    height: 40,
    borderRadius: radius.sm,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  coords: { fontSize: 12, color: colors.primary, fontWeight: '600', fontVariant: ['tabular-nums'] },
});
