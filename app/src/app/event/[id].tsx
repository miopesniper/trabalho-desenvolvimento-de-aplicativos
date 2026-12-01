import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button, Card, InfoRow, LoadingView, MessageView, Tag } from '@/components/ui';
import { useApiData } from '@/hooks/use-api-data';
import { api } from '@/lib/api';
import { formatLongDate, formatPrice, formatTime } from '@/lib/format';
import { colors, font, radius, spacing } from '@/theme';

export default function EventDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const fetcher = useCallback(() => api.getEvent(Number(id)), [id]);
  const { data: event, error, loading, reload } = useApiData(fetcher);

  if (loading && !event) return <LoadingView />;
  if (error || !event) {
    return <MessageView icon="alert-circle-outline" title="Evento não encontrado" message={error ?? undefined} action={{ title: 'Tentar de novo', onPress: reload }} />;
  }

  return (
    <>
      <ScrollView contentContainerStyle={styles.content}>
        {event.image_url ? (
          <Image source={{ uri: event.image_url }} style={styles.cover} contentFit="cover" transition={200} />
        ) : (
          <View style={[styles.cover, styles.coverEmpty]}>
            <Ionicons name="image-outline" size={48} color={colors.primary} />
            <Text style={font.small}>Sem foto</Text>
          </View>
        )}

        <View style={styles.header}>
          <Tag label={event.category_name} />
          <Text style={font.title}>{event.name}</Text>
          <Text style={[styles.price, !event.price && { color: colors.success }]}>{formatPrice(event.price)}</Text>
        </View>

        <Card style={{ gap: spacing.lg }}>
          <InfoRow icon="calendar-outline" label="Data" value={formatLongDate(event.event_date)} />
          <InfoRow icon="time-outline" label="Horário" value={formatTime(event.event_time)} />
          <InfoRow icon="location-outline" label="Local" value={event.location_name} />
          {event.address ? <InfoRow icon="map-outline" label="Endereço" value={event.address} /> : null}
          <InfoRow
            icon="navigate-outline"
            label="Coordenadas"
            value={`${event.latitude.toFixed(6)}, ${event.longitude.toFixed(6)}`}
          />
        </Card>

        <Card style={{ gap: spacing.sm }}>
          <Text style={font.h3}>Sobre o evento</Text>
          <Text style={[font.body, { lineHeight: 22, color: event.description ? colors.text : colors.textMuted }]}>
            {event.description || 'Nenhuma descrição informada.'}
          </Text>
        </Card>
      </ScrollView>

      <SafeAreaView edges={['bottom']} style={styles.footer}>
        <Button
          title="Editar evento"
          icon="create-outline"
          onPress={() => router.push({ pathname: '/event/form', params: { id: String(event.id) } })}
        />
      </SafeAreaView>
    </>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, gap: spacing.lg, paddingBottom: spacing.xxl },
  cover: { width: '100%', height: 220, borderRadius: radius.lg },
  coverEmpty: { backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center', gap: 4 },
  header: { gap: spacing.sm },
  price: { fontSize: 22, fontWeight: '800', color: colors.primary },
  footer: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.md,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
});
