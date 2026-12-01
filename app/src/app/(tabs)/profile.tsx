import Ionicons from '@expo/vector-icons/Ionicons';
import { useCallback, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Button, Card, InfoRow, LoadingView, MessageView } from '@/components/ui';
import { useAuth } from '@/context/auth';
import { useApiData } from '@/hooks/use-api-data';
import { api } from '@/lib/api';
import { formatDate } from '@/lib/format';
import { colors, font, radius, spacing } from '@/theme';

function initials(name: string) {
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? '') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase() || '?';
}

export default function ProfileScreen() {
  const { signOut, session } = useAuth();
  const fetcher = useCallback(() => api.me(), []);
  const { data: profile, error, loading, reload } = useApiData(fetcher);
  const [leaving, setLeaving] = useState(false);

  function confirmSignOut() {
    Alert.alert('Sair da conta', 'Deseja mesmo sair?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Sair',
        style: 'destructive',
        onPress: async () => {
          setLeaving(true);
          await signOut(); // o layout raiz volta para o Login
        },
      },
    ]);
  }

  if (loading && !profile) return <LoadingView />;
  if (error && !profile) {
    return <MessageView icon="cloud-offline-outline" title="Não foi possível carregar" message={error} action={{ title: 'Tentar de novo', onPress: reload }} />;
  }

  const name = profile?.full_name || session?.user.email?.split('@')[0] || 'Usuário';
  const email = profile?.email || session?.user.email || '—';

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{initials(name)}</Text>
        </View>
        <Text style={font.h2}>{name}</Text>
        <View style={styles.badge}>
          <Ionicons name="shield-checkmark" size={14} color={colors.success} />
          <Text style={styles.badgeText}>Conta autenticada</Text>
        </View>
      </View>

      <Card style={{ gap: spacing.lg }}>
        <InfoRow icon="person-outline" label="Nome" value={name} />
        <InfoRow icon="mail-outline" label="E-mail" value={email} />
        {profile?.created_at ? (
          <InfoRow icon="calendar-outline" label="Membro desde" value={formatDate(profile.created_at.slice(0, 10))} />
        ) : null}
        <InfoRow icon="finger-print-outline" label="ID do usuário" value={profile?.id ?? session?.user.id ?? '—'} />
      </Card>

      <Button title="Sair" icon="log-out-outline" variant="danger" onPress={confirmSignOut} loading={leaving} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, gap: spacing.xl },
  header: { alignItems: 'center', gap: spacing.sm, marginTop: spacing.md },
  avatar: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 4,
    borderColor: colors.primarySoft,
  },
  avatarText: { fontSize: 34, fontWeight: '800', color: colors.white },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.successSoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.full,
  },
  badgeText: { fontSize: 12, fontWeight: '700', color: colors.success },
});
