import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Tag } from '@/components/ui';
import { dateBadge, formatDate, formatPrice, formatTime } from '@/lib/format';
import type { EventWithDetails } from '@/lib/types';
import { colors, radius, shadow, spacing } from '@/theme';

export function EventCard({ event, onPress }: { event: EventWithDetails; onPress: () => void }) {
  const badge = dateBadge(event.event_date);
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.card, pressed && { opacity: 0.9 }]}>
      <View style={styles.thumbWrap}>
        {event.image_url ? (
          <Image source={{ uri: event.image_url }} style={styles.thumb} contentFit="cover" transition={200} />
        ) : (
          <View style={[styles.thumb, styles.thumbEmpty]}>
            <Ionicons name="image-outline" size={28} color={colors.primary} />
          </View>
        )}
        <View style={styles.badge}>
          <Text style={styles.badgeDay}>{badge.day}</Text>
          <Text style={styles.badgeMonth}>{badge.month}</Text>
        </View>
      </View>

      <View style={styles.body}>
        <Tag label={event.category_name} />
        <Text style={styles.name} numberOfLines={2}>
          {event.name}
        </Text>
        <View style={styles.meta}>
          <Ionicons name="time-outline" size={14} color={colors.textMuted} />
          <Text style={styles.metaText}>
            {formatDate(event.event_date)} às {formatTime(event.event_time)}
          </Text>
        </View>
        <View style={styles.meta}>
          <Ionicons name="location-outline" size={14} color={colors.textMuted} />
          <Text style={styles.metaText} numberOfLines={1}>
            {event.location_name}
          </Text>
        </View>
        <Text style={[styles.price, !event.price && { color: colors.success }]}>{formatPrice(event.price)}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.md,
    gap: spacing.md,
    ...shadow,
  },
  thumbWrap: { width: 104, height: 120 },
  thumb: { width: '100%', height: '100%', borderRadius: radius.md },
  thumbEmpty: { backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
  badge: {
    position: 'absolute',
    top: 6,
    left: 6,
    backgroundColor: colors.surface,
    borderRadius: radius.sm,
    paddingHorizontal: 6,
    paddingVertical: 2,
    alignItems: 'center',
  },
  badgeDay: { fontSize: 15, fontWeight: '800', color: colors.text, lineHeight: 18 },
  badgeMonth: { fontSize: 10, fontWeight: '700', color: colors.primary },
  body: { flex: 1, gap: 4 },
  name: { fontSize: 16, fontWeight: '700', color: colors.text, marginTop: 2 },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  metaText: { fontSize: 13, color: colors.textMuted, flexShrink: 1 },
  price: { fontSize: 15, fontWeight: '800', color: colors.primary, marginTop: 'auto' },
});
