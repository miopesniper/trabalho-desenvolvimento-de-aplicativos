import Ionicons from '@expo/vector-icons/Ionicons';
import * as ExpoLocation from 'expo-location';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button, LoadingView, TextField } from '@/components/ui';
import { ApiError, api } from '@/lib/api';
import { colors, font, radius, spacing } from '@/theme';

type Errors = Partial<Record<'name' | 'latitude' | 'longitude', string>>;

function parseCoord(text: string) {
  return Number(text.trim().replace(',', '.'));
}

export default function LocationFormScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const isEdit = !!id;

  const [name, setName] = useState('');
  const [latitude, setLatitude] = useState('');
  const [longitude, setLongitude] = useState('');
  const [address, setAddress] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [locating, setLocating] = useState(false);

  useEffect(() => {
    if (!isEdit) return;
    api
      .listLocations()
      .then((all) => {
        const l = all.find((x) => x.id === Number(id));
        if (!l) return;
        setName(l.name);
        setLatitude(String(l.latitude));
        setLongitude(String(l.longitude));
        setAddress(l.address ?? '');
      })
      .catch((e) => Alert.alert('Erro', e instanceof ApiError ? e.message : 'Erro ao carregar o local.'))
      .finally(() => setLoading(false));
  }, [id, isEdit]);

  async function fillWithMyLocation() {
    const { granted } = await ExpoLocation.requestForegroundPermissionsAsync();
    if (!granted) {
      Alert.alert('Permissão negada', 'Permita o acesso à localização nas configurações.');
      return;
    }
    setLocating(true);
    try {
      const pos = await ExpoLocation.getCurrentPositionAsync({ accuracy: ExpoLocation.Accuracy.Balanced });
      setLatitude(pos.coords.latitude.toFixed(6));
      setLongitude(pos.coords.longitude.toFixed(6));
      if (!address) {
        const [geo] = await ExpoLocation.reverseGeocodeAsync(pos.coords).catch(() => []);
        const text = geo?.formattedAddress ?? [geo?.street, geo?.streetNumber, geo?.district, geo?.city].filter(Boolean).join(', ');
        if (text) setAddress(text);
      }
    } catch {
      Alert.alert('Não foi possível obter a localização', 'Verifique se o GPS está ligado.');
    } finally {
      setLocating(false);
    }
  }

  function validate(): Errors {
    const e: Errors = {};
    const lat = parseCoord(latitude);
    const lng = parseCoord(longitude);
    if (!name.trim()) e.name = 'Informe o nome do local.';
    if (latitude.trim() === '' || Number.isNaN(lat) || lat < -90 || lat > 90) e.latitude = 'Latitude entre -90 e 90.';
    if (longitude.trim() === '' || Number.isNaN(lng) || lng < -180 || lng > 180) e.longitude = 'Longitude entre -180 e 180.';
    return e;
  }

  async function handleSave() {
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length) return;
    setSaving(true);
    try {
      const input = {
        name: name.trim(),
        latitude: parseCoord(latitude),
        longitude: parseCoord(longitude),
        address: address.trim() || null,
      };
      if (isEdit) await api.updateLocation(Number(id), input);
      else await api.createLocation(input);
      router.back();
    } catch (err) {
      Alert.alert('Não foi possível salvar', err instanceof ApiError ? err.message : 'Tente novamente.');
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <LoadingView />;

  return (
    <>
      <Stack.Screen options={{ title: isEdit ? 'Editar local' : 'Novo local' }} />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <TextField label="Nome *" placeholder="Ex.: Parque Ibirapuera" value={name} onChangeText={setName} error={errors.name} maxLength={100} />

          <View style={styles.coordsCard}>
            <View style={styles.coordsHeader}>
              <Ionicons name="navigate" size={18} color={colors.primary} />
              <Text style={font.h3}>Coordenadas</Text>
            </View>
            <Text style={font.small}>Necessárias para o evento aparecer no mapa.</Text>
            <View style={styles.row}>
              <View style={{ flex: 1 }}>
                <TextField label="Latitude *" placeholder="-23.587416" keyboardType="numbers-and-punctuation" value={latitude} onChangeText={setLatitude} error={errors.latitude} />
              </View>
              <View style={{ flex: 1 }}>
                <TextField label="Longitude *" placeholder="-46.657634" keyboardType="numbers-and-punctuation" value={longitude} onChangeText={setLongitude} error={errors.longitude} />
              </View>
            </View>
            <Button title="Usar minha localização" icon="locate" variant="secondary" onPress={fillWithMyLocation} loading={locating} />
          </View>

          <TextField label="Endereço (opcional)" icon="map-outline" placeholder="Rua, número, bairro, cidade" value={address} onChangeText={setAddress} maxLength={255} />
        </ScrollView>
      </KeyboardAvoidingView>

      <SafeAreaView edges={['bottom']} style={styles.footer}>
        <Button title={isEdit ? 'Salvar alterações' : 'Cadastrar local'} icon="checkmark" onPress={handleSave} loading={saving} />
      </SafeAreaView>
    </>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, gap: spacing.lg },
  row: { flexDirection: 'row', gap: spacing.md },
  coordsCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  coordsHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  footer: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.md,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
});
