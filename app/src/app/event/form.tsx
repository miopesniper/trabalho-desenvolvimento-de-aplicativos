import Ionicons from '@expo/vector-icons/Ionicons';
import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { Stack, router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button, Chip, LoadingView, MessageView, SelectField, TextField } from '@/components/ui';
import { ApiError, api } from '@/lib/api';
import { formatDate, parseDate, parsePrice, parseTime, priceToInput, toIsoDate, toIsoTime } from '@/lib/format';
import type { Category, Location } from '@/lib/types';
import { colors, font, radius, spacing } from '@/theme';

type Photo = { uri: string; mimeType: string; isNew: boolean; path: string | null; base64?: string | null };
type Errors = Partial<Record<'name' | 'date' | 'time' | 'price' | 'category' | 'location', string>>;

export default function EventFormScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const isEdit = !!id;

  const [categories, setCategories] = useState<Category[]>([]);
  const [locations, setLocations] = useState<Location[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Errors>({});

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState<string | null>(null); // 'YYYY-MM-DD'
  const [time, setTime] = useState<string | null>(null); // 'HH:MM'
  const [price, setPrice] = useState('');
  const [categoryId, setCategoryId] = useState<number | null>(null);
  const [locationId, setLocationId] = useState<number | null>(null);
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [iosPicker, setIosPicker] = useState<'date' | 'time' | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const [cats, locs, event] = await Promise.all([
          api.listCategories(),
          api.listLocations(),
          isEdit ? api.getEvent(Number(id)) : Promise.resolve(null),
        ]);
        setCategories(cats);
        setLocations(locs);
        if (event) {
          setName(event.name);
          setDescription(event.description ?? '');
          setDate(event.event_date);
          setTime(event.event_time.slice(0, 5));
          setPrice(priceToInput(event.price));
          setCategoryId(event.category_id);
          setLocationId(event.location_id);
          if (event.image_url) {
            setPhoto({ uri: event.image_url, mimeType: 'image/jpeg', isNew: false, path: event.image_path });
          }
        }
      } catch (e) {
        setLoadError(e instanceof ApiError ? e.message : 'Erro ao carregar o formulário.');
      } finally {
        setLoading(false);
      }
    })();
  }, [id, isEdit]);

  // atualiza as listas quando volta do cadastro de local
  useFocusEffect(
    useCallback(() => {
      if (loading) return;
      api.listLocations().then(setLocations).catch(() => undefined);
      api.listCategories().then(setCategories).catch(() => undefined);
    }, [loading]),
  );

  function openPicker(mode: 'date' | 'time') {
    const value = mode === 'date' ? (date ? parseDate(date) : new Date()) : time ? parseTime(time) : new Date();
    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({
        value,
        mode,
        is24Hour: true,
        onChange: (event, selected) => {
          if (event.type !== 'set' || !selected) return;
          if (mode === 'date') setDate(toIsoDate(selected));
          else setTime(toIsoTime(selected));
        },
      });
    } else {
      setIosPicker(mode);
    }
  }

  async function pickPhoto(source: 'camera' | 'gallery') {
    const permission =
      source === 'camera'
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Permissão negada', `Permita o acesso à ${source === 'camera' ? 'câmera' : 'galeria'} nas configurações.`);
      return;
    }
    const options: ImagePicker.ImagePickerOptions = {
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [16, 9],
      quality: 0.6,
      base64: true,
    };
    const result =
      source === 'camera' ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
    if (result.canceled || !result.assets[0]) return;
    const asset = result.assets[0];
    setPhoto({ uri: asset.uri, mimeType: asset.mimeType ?? 'image/jpeg', isNew: true, path: null, base64: asset.base64 });
  }

  function validate(): Errors {
    const e: Errors = {};
    if (!name.trim()) e.name = 'Informe o nome do evento.';
    if (!date) e.date = 'Escolha a data.';
    if (!time) e.time = 'Escolha a hora.';
    const p = parsePrice(price);
    if (Number.isNaN(p) || p < 0) e.price = 'Preço inválido. Ex.: 49,90 (deixe vazio se for gratuito).';
    if (!categoryId) e.category = 'Escolha uma categoria.';
    if (!locationId) e.location = 'Escolha um local.';
    return e;
  }

  async function handleSave() {
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length) return;

    setSaving(true);
    try {
      // primeiro sobe a foto, depois salva o evento
      let imagePath = photo?.path ?? null;
      if (photo?.isNew) {
        if (!photo.base64) throw new ApiError(0, 'Não foi possível ler a foto. Escolha de novo.');
        const uploaded = await api.uploadImage(photo.base64, photo.mimeType);
        imagePath = uploaded.path;
      }
      const input = {
        name: name.trim(),
        description: description.trim() || null,
        event_date: date!,
        event_time: time!,
        price: parsePrice(price),
        category_id: categoryId!,
        location_id: locationId!,
        image_path: imagePath,
      };
      const saved = isEdit ? await api.updateEvent(Number(id), input) : await api.createEvent(input);

      if (isEdit) router.back();
      else router.replace({ pathname: '/event/[id]', params: { id: String(saved.id) } });
    } catch (err) {
      Alert.alert('Não foi possível salvar', err instanceof ApiError ? err.message : 'Tente novamente.');
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <LoadingView />;
  if (loadError) return <MessageView icon="cloud-offline-outline" title="Erro" message={loadError} />;

  return (
    <>
      <Stack.Screen options={{ title: isEdit ? 'Editar evento' : 'Novo evento' }} />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={{ gap: spacing.sm }}>
            <Text style={font.label}>Foto do evento</Text>
            <View style={styles.photoBox}>
              {photo ? (
                <>
                  <Image source={{ uri: photo.uri }} style={styles.photo} contentFit="cover" />
                  <Pressable style={styles.removePhoto} onPress={() => setPhoto(null)} accessibilityLabel="Remover foto">
                    <Ionicons name="close" size={18} color={colors.white} />
                  </Pressable>
                </>
              ) : (
                <View style={styles.photoEmpty}>
                  <Ionicons name="image-outline" size={40} color={colors.primary} />
                  <Text style={font.small}>Adicione uma foto pela câmera ou galeria</Text>
                </View>
              )}
            </View>
            <View style={styles.row}>
              <Button title="Câmera" icon="camera-outline" variant="secondary" onPress={() => pickPhoto('camera')} style={{ flex: 1 }} />
              <Button title="Galeria" icon="images-outline" variant="secondary" onPress={() => pickPhoto('gallery')} style={{ flex: 1 }} />
            </View>
          </View>

          <TextField label="Nome *" placeholder="Ex.: Festival de Jazz" value={name} onChangeText={setName} error={errors.name} maxLength={120} />
          <TextField
            label="Descrição"
            placeholder="Conte os detalhes do evento"
            value={description}
            onChangeText={setDescription}
            multiline
            maxLength={2000}
          />

          <View style={styles.row}>
            <SelectField label="Data *" icon="calendar-outline" placeholder="Escolher" value={date ? formatDate(date) : undefined} onPress={() => openPicker('date')} error={errors.date} />
            <SelectField label="Hora *" icon="time-outline" placeholder="Escolher" value={time ?? undefined} onPress={() => openPicker('time')} error={errors.time} />
          </View>
          {iosPicker && (
            <DateTimePicker
              value={iosPicker === 'date' ? (date ? parseDate(date) : new Date()) : time ? parseTime(time) : new Date()}
              mode={iosPicker}
              display="spinner"
              onChange={(_, selected) => {
                if (!selected) return;
                if (iosPicker === 'date') setDate(toIsoDate(selected));
                else setTime(toIsoTime(selected));
              }}
            />
          )}

          <TextField
            label="Preço (R$)"
            icon="cash-outline"
            placeholder="0,00 = gratuito"
            keyboardType="decimal-pad"
            value={price}
            onChangeText={setPrice}
            error={errors.price}
          />

          <View style={{ gap: spacing.sm }}>
            <Text style={font.label}>Categoria *</Text>
            {categories.length ? (
              <View style={styles.chips}>
                {categories.map((c) => (
                  <Chip key={c.id} label={c.name} selected={categoryId === c.id} onPress={() => setCategoryId(c.id)} />
                ))}
              </View>
            ) : (
              <Text style={font.small}>Nenhuma categoria. Cadastre na aba Categorias.</Text>
            )}
            {errors.category ? <Text style={styles.error}>{errors.category}</Text> : null}
          </View>

          <View style={{ gap: spacing.sm }}>
            <Text style={font.label}>Local *</Text>
            {locations.map((l) => {
              const selected = locationId === l.id;
              return (
                <Pressable key={l.id} onPress={() => setLocationId(l.id)} style={[styles.locationItem, selected && styles.locationSelected]}>
                  <Ionicons name={selected ? 'radio-button-on' : 'radio-button-off'} size={20} color={selected ? colors.primary : colors.textMuted} />
                  <View style={{ flex: 1 }}>
                    <Text style={[font.body, { fontWeight: '600' }]}>{l.name}</Text>
                    <Text style={font.small} numberOfLines={1}>
                      {l.address || `${l.latitude.toFixed(5)}, ${l.longitude.toFixed(5)}`}
                    </Text>
                  </View>
                </Pressable>
              );
            })}
            <Button title="Novo local" icon="add" variant="ghost" onPress={() => router.push('/location-form')} />
            {errors.location ? <Text style={styles.error}>{errors.location}</Text> : null}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <SafeAreaView edges={['bottom']} style={styles.footer}>
        <Button title={isEdit ? 'Salvar alterações' : 'Cadastrar evento'} icon="checkmark" onPress={handleSave} loading={saving} />
      </SafeAreaView>
    </>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, gap: spacing.lg, paddingBottom: spacing.xxl },
  row: { flexDirection: 'row', gap: spacing.md },
  photoBox: { height: 190, borderRadius: radius.lg, overflow: 'hidden' },
  photo: { width: '100%', height: '100%' },
  photoEmpty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    backgroundColor: colors.primarySoft,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: '#CFC4FA',
    borderRadius: radius.lg,
  },
  removePhoto: {
    position: 'absolute',
    top: spacing.sm,
    right: spacing.sm,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.overlay,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  locationItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  locationSelected: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  error: { fontSize: 12, color: colors.danger },
  footer: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.md,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
});
