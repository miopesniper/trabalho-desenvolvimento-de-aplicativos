import Ionicons from '@expo/vector-icons/Ionicons';
import { useCallback, useState } from 'react';
import {
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { Button, Fab, LoadingView, MessageView, TextField } from '@/components/ui';
import { useApiData } from '@/hooks/use-api-data';
import { ApiError, api } from '@/lib/api';
import type { Category } from '@/lib/types';
import { colors, font, radius, shadow, spacing } from '@/theme';

export default function CategoriesScreen() {
  const fetcher = useCallback(() => api.listCategories(), []);
  const { data, error, loading, refreshing, refresh, reload } = useApiData(fetcher);

  const [editing, setEditing] = useState<{ id: number | null; name: string } | null>(null);
  const [fieldError, setFieldError] = useState<string>();
  const [saving, setSaving] = useState(false);

  function open(category?: Category) {
    setFieldError(undefined);
    setEditing({ id: category?.id ?? null, name: category?.name ?? '' });
  }

  async function save() {
    if (!editing) return;
    const name = editing.name.trim();
    if (!name) {
      setFieldError('Informe o nome.');
      return;
    }
    setSaving(true);
    try {
      if (editing.id) await api.updateCategory(editing.id, name);
      else await api.createCategory(name);
      setEditing(null);
      reload();
    } catch (e) {
      if (e instanceof ApiError && e.status === 409) setFieldError('Já existe uma categoria com esse nome.');
      else Alert.alert('Não foi possível salvar', e instanceof ApiError ? e.message : 'Tente novamente.');
    } finally {
      setSaving(false);
    }
  }

  if (loading && !data) return <LoadingView />;

  return (
    <View style={{ flex: 1 }}>
      {error && !data ? (
        <MessageView icon="cloud-offline-outline" title="Não foi possível carregar" message={error} action={{ title: 'Tentar de novo', onPress: reload }} />
      ) : (
        <FlatList
          data={data ?? []}
          keyExtractor={(c) => String(c.id)}
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} colors={[colors.primary]} />}
          ListHeaderComponent={<Text style={[font.small, { marginBottom: spacing.xs }]}>{data?.length ?? 0} categorias cadastradas</Text>}
          renderItem={({ item }) => (
            <Pressable onPress={() => open(item)} style={({ pressed }) => [styles.item, pressed && { opacity: 0.85 }]}>
              <View style={styles.icon}>
                <Ionicons name="pricetag" size={18} color={colors.primary} />
              </View>
              <Text style={[font.body, { flex: 1, fontWeight: '600' }]}>{item.name}</Text>
              <Ionicons name="create-outline" size={20} color={colors.textMuted} />
            </Pressable>
          )}
          ListEmptyComponent={<MessageView icon="pricetags-outline" title="Nenhuma categoria" message="Toque no + para criar." />}
        />
      )}

      <Fab label="Nova categoria" onPress={() => open()} />

      <Modal visible={!!editing} transparent animationType="fade" onRequestClose={() => setEditing(null)}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.backdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setEditing(null)} />
          <View style={styles.sheet}>
            <Text style={font.h2}>{editing?.id ? 'Editar categoria' : 'Nova categoria'}</Text>
            <TextField
              label="Nome"
              placeholder="Ex.: Música"
              value={editing?.name ?? ''}
              onChangeText={(name) => setEditing((e) => (e ? { ...e, name } : e))}
              error={fieldError}
              autoFocus
              maxLength={60}
              onSubmitEditing={save}
            />
            <View style={{ flexDirection: 'row', gap: spacing.md }}>
              <Button title="Cancelar" variant="ghost" onPress={() => setEditing(null)} style={{ flex: 1 }} />
              <Button title="Salvar" onPress={save} loading={saving} style={{ flex: 1 }} />
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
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
    width: 36,
    height: 36,
    borderRadius: radius.sm,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backdrop: { flex: 1, backgroundColor: colors.overlay, justifyContent: 'center', padding: spacing.xl },
  sheet: { backgroundColor: colors.surface, borderRadius: radius.xl, padding: spacing.xl, gap: spacing.lg },
});
