import { router } from 'expo-router';
import { useCallback, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { WebView } from 'react-native-webview';

import { buildMapHtml, eventsToMarkers } from '@/components/leaflet-map';
import { LoadingView, MessageView } from '@/components/ui';
import { useApiData } from '@/hooks/use-api-data';
import { api } from '@/lib/api';
import { colors } from '@/theme';

export default function EventsMapScreen() {
  const fetcher = useCallback(() => api.listEvents(), []);
  const { data, error, loading, reload } = useApiData(fetcher);

  const html = useMemo(() => buildMapHtml(eventsToMarkers(data ?? [])), [data]);

  if (loading && !data) return <LoadingView />;
  if (error && !data) {
    return <MessageView icon="cloud-offline-outline" title="Não foi possível carregar" message={error} action={{ title: 'Tentar de novo', onPress: reload }} />;
  }

  return (
    <View style={styles.root}>
      <WebView
        originWhitelist={['*']}
        source={{ html, baseUrl: 'https://eventflow.app' }}
        onMessage={(e) => {
          const id = Number(e.nativeEvent.data);
          if (id) router.push({ pathname: '/event/[id]', params: { id: String(id) } });
        }}
        startInLoadingState
        renderLoading={() => <LoadingView />}
        style={styles.map}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  map: { flex: 1 },
});
