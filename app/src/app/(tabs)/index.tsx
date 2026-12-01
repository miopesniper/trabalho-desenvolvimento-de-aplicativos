import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, TextInput, View } from 'react-native';

import { EventCard } from '@/components/event-card';
import { Fab, LoadingView, MessageView } from '@/components/ui';
import { useApiData } from '@/hooks/use-api-data';
import { api } from '@/lib/api';
import { colors, radius, spacing } from '@/theme';

export default function EventsListScreen() {
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState('');

  // debounce da busca
  useEffect(() => {
    const t = setTimeout(() => setSearch(query), 400);
    return () => clearTimeout(t);
  }, [query]);

  const fetcher = useCallback(() => api.listEvents(search), [search]);
  const { data, error, loading, refreshing, refresh, reload } = useApiData(fetcher);

  return (
    <View style={styles.root}>
      <View style={styles.searchBox}>
        <Ionicons name="search" size={20} color={colors.textMuted} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Buscar eventos pelo nome"
          placeholderTextColor={colors.textMuted}
          style={styles.searchInput}
          returnKeyType="search"
          autoCorrect={false}
        />
        {query ? (
          <Ionicons name="close-circle" size={20} color={colors.textMuted} onPress={() => setQuery('')} />
        ) : null}
      </View>

      {loading && !data ? (
        <LoadingView />
      ) : error && !data ? (
        <MessageView icon="cloud-offline-outline" title="Não foi possível carregar" message={error} action={{ title: 'Tentar de novo', onPress: reload }} />
      ) : (
        <FlatList
          data={data ?? []}
          keyExtractor={(e) => String(e.id)}
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} colors={[colors.primary]} />}
          renderItem={({ item }) => (
            <EventCard event={item} onPress={() => router.push({ pathname: '/event/[id]', params: { id: String(item.id) } })} />
          )}
          ListEmptyComponent={
            <MessageView
              icon={search ? 'search-outline' : 'calendar-outline'}
              title={search ? 'Nenhum evento encontrado' : 'Nenhum evento ainda'}
              message={search ? `Nada com "${search}".` : 'Toque no + para criar o primeiro.'}
            />
          }
        />
      )}

      <Fab label="Novo evento" onPress={() => router.push('/event/form')} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginHorizontal: spacing.lg,
    marginBottom: spacing.sm,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  searchInput: { flex: 1, paddingVertical: 12, fontSize: 15, color: colors.text },
  list: { padding: spacing.lg, paddingBottom: 100, gap: spacing.md, flexGrow: 1 },
});
