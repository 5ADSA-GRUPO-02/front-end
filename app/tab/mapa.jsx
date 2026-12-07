import React, { useState, useEffect, useRef, useMemo, useCallback } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  StatusBar,
  ActivityIndicator,
  Linking,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import * as Location from "expo-location";
import MapView, { Marker } from "react-native-maps";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import api from "../../services/api";
import { useFeedback } from "../../contexts/FeedbackContext";

const abrirGoogleMaps = (latitude, longitude) => {
  const url = `https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}&travelmode=driving`;

  Linking.openURL(url).catch((error) => {
    console.error("Erro ao abrir Google Maps:", error);
  });
};

const RAIO_BUSCA_KM = 10;

const ESTADOS = {
  SOLICITANDO_PERMISSAO: "solicitando_permissao",
  OBTENDO_LOCALIZACAO: "obtendo_localizacao",
  BUSCANDO_HEMOCENTROS: "buscando_hemocentros",
  ENCONTRADOS: "encontrados",
  NENHUM_ENCONTRADO: "nenhum_encontrado",
  PERMISSAO_NEGADA: "permissao_negada",
  GPS_INDISPONIVEL: "gps_indisponivel",
  ERRO_CONEXAO: "erro_conexao",
  ERRO_BACKEND: "erro_backend",
};

function coordenadaValida(lat, lng) {
  const nLat = Number(lat);
  const nLng = Number(lng);
  return (
    Number.isFinite(nLat) &&
    Number.isFinite(nLng) &&
    nLat >= -90 &&
    nLat <= 90 &&
    nLng >= -180 &&
    nLng <= 180
  );
}

function normalizarTexto(valor) {
  return String(valor || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

export default function MapaScreen() {
  const { mostrarFeedback } = useFeedback();
  const router = useRouter();
  const mapRef = useRef(null);
  const montadoRef = useRef(true);
  const carregandoRef = useRef(false);

  const [busca, setBusca] = useState("");
  const [estadoTela, setEstadoTela] = useState(ESTADOS.SOLICITANDO_PERMISSAO);
  const [mensagemErro, setMensagemErro] = useState("");
  const [localizacaoUsuario, setLocalizacaoUsuario] = useState(null);
  const [hemocentros, setHemocentros] = useState([]);
  const [hemocentroSelecionado, setHemocentroSelecionado] = useState(null);

  useEffect(() => {
    montadoRef.current = true;
    return () => {
      montadoRef.current = false;
    };
  }, []);

  const carregarLocalizacaoEHemocentros = useCallback(async () => {
    if (carregandoRef.current) return;
    carregandoRef.current = true;

    try {
      if (!montadoRef.current) return;
      setMensagemErro("");
      setHemocentroSelecionado(null);
      setEstadoTela(ESTADOS.SOLICITANDO_PERMISSAO);

      const { status } = await Location.requestForegroundPermissionsAsync();
      if (!montadoRef.current) return;

      if (status !== "granted") {
        setEstadoTela(ESTADOS.PERMISSAO_NEGADA);
        return;
      }

      const gpsAtivo = await Location.hasServicesEnabledAsync();
      if (!montadoRef.current) return;

      if (!gpsAtivo) {
        setEstadoTela(ESTADOS.GPS_INDISPONIVEL);
        return;
      }

      setEstadoTela(ESTADOS.OBTENDO_LOCALIZACAO);
      const posicao = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      if (!montadoRef.current) return;

      const coords = {
        latitude: posicao.coords.latitude,
        longitude: posicao.coords.longitude,
      };
      setLocalizacaoUsuario(coords);

      if (mapRef.current) {
        mapRef.current.animateToRegion(
          {
            ...coords,
            latitudeDelta: 0.08,
            longitudeDelta: 0.08,
          },
          500
        );
      }

      setEstadoTela(ESTADOS.BUSCANDO_HEMOCENTROS);
      const resposta = await api.get("/doador/geolocalizacao/hemocentros-proximos", {
        params: {
          latitude: coords.latitude,
          longitude: coords.longitude,
          raio_km: RAIO_BUSCA_KM,
        },
      });
      if (!montadoRef.current) return;

      const lista = Array.isArray(resposta.data?.hemocentros)
        ? resposta.data.hemocentros
        : [];
      setHemocentros(lista);
      setEstadoTela(
        lista.length > 0 ? ESTADOS.ENCONTRADOS : ESTADOS.NENHUM_ENCONTRADO
      );
    } catch (error) {
      if (!montadoRef.current) return;

      if (error?.response) {
        const detalhe = error.response.data?.detail;
        setMensagemErro(
          typeof detalhe === "string" && detalhe.trim()
            ? detalhe
            : "O servidor retornou um erro ao buscar hemocentros."
        );
        setEstadoTela(ESTADOS.ERRO_BACKEND);
      } else if (error?.request || error?.code === "ERR_NETWORK") {
        setEstadoTela(ESTADOS.ERRO_CONEXAO);
      } else {
        setEstadoTela(ESTADOS.GPS_INDISPONIVEL);
      }
    } finally {
      carregandoRef.current = false;
    }
  }, []);

  useEffect(() => {
    carregarLocalizacaoEHemocentros();
  }, [carregarLocalizacaoEHemocentros]);

  const hemocentrosFiltrados = useMemo(() => {
    const termo = normalizarTexto(busca.trim());
    return hemocentros.filter((item) => {
      if (!coordenadaValida(item.latitude, item.longitude)) return false;
      if (!termo) return true;

      const campos = [item.nome, item.endereco, item.bairro, item.cidade];
      return campos.some((campo) => normalizarTexto(campo).includes(termo));
    });
  }, [hemocentros, busca]);

  useEffect(() => {
    if (
      hemocentroSelecionado &&
      !hemocentrosFiltrados.some((item) => item.id === hemocentroSelecionado.id)
    ) {
      setHemocentroSelecionado(null);
    }
  }, [hemocentrosFiltrados, hemocentroSelecionado]);

  const selecionarHemocentro = (hemocentro, event) => {
    if (event?.stopPropagation) {
      event.stopPropagation();
    }
    setHemocentroSelecionado(hemocentro);
  };

  const handleMapPress = (event) => {
    if (event?.nativeEvent?.action === "marker-press") return;
    if (hemocentroSelecionado) {
      setHemocentroSelecionado(null);
    }
  };

  const abrirDetalhes = () => {
    if (!hemocentroSelecionado?.id) return;
    router.push({
      pathname: "/hemocentroDetalhe",
      params: { hemocentroId: String(hemocentroSelecionado.id) },
    });
  };

 const abrirAgendamento = () => {
  if (!hemocentroSelecionado?.id) return;

  console.log("HEMOCENTRO ENVIADO:", {
    id: hemocentroSelecionado.id,
    nome: hemocentroSelecionado.nome,
  });

  router.push({
    pathname: "/agendarDoacao",
    params: {
      hemocentroId: String(hemocentroSelecionado.id),
    },
  });
};

  const abrirComoChegar = async () => {
    if (
      !hemocentroSelecionado ||
      !coordenadaValida(
        hemocentroSelecionado.latitude,
        hemocentroSelecionado.longitude
      )
    ) {
      mostrarFeedback({
        tipo: "alerta",
        titulo: "Coordenadas indisponíveis",
        mensagem: "As coordenadas deste hemocentro não estão disponíveis no momento.",
        textoBotao: "Entendi",
      });
      return;
    }

    const lat = Number(hemocentroSelecionado.latitude);
    const lng = Number(hemocentroSelecionado.longitude);
    const url = `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&travelmode=driving`;

    try {
      const podeAbrir = await Linking.canOpenURL(url);
      if (!podeAbrir) {
        mostrarFeedback({
          tipo: "alerta",
          titulo: "Aplicativo não encontrado",
          mensagem: "Não foi possível abrir o Google Maps neste dispositivo.",
          textoBotao: "Entendi",
        });
        return;
      }
      await Linking.openURL(url);
    } catch (error) {
      mostrarFeedback({
        tipo: "erro",
        titulo: "Erro ao abrir mapa",
        mensagem: "Ocorreu um problema ao tentar iniciar a rota no Google Maps.",
        textoBotao: "Entendi",
      });
    }
  };

  const renderEstadoCentral = () => {
    if (
      estadoTela === ESTADOS.SOLICITANDO_PERMISSAO ||
      estadoTela === ESTADOS.OBTENDO_LOCALIZACAO ||
      estadoTela === ESTADOS.BUSCANDO_HEMOCENTROS
    ) {
      const textoLoading =
        estadoTela === ESTADOS.SOLICITANDO_PERMISSAO
          ? "Solicitando permissão de localização..."
          : estadoTela === ESTADOS.OBTENDO_LOCALIZACAO
          ? "Obtendo sua localização..."
          : "Buscando hemocentros próximos...";

      return (
        <View style={styles.stateContainer}>
          <ActivityIndicator size="large" color="#A72730" />
          <Text style={styles.stateTitle}>{textoLoading}</Text>
        </View>
      );
    }

    if (estadoTela === ESTADOS.PERMISSAO_NEGADA) {
      return (
        <View style={styles.stateContainer}>
          <Ionicons name="location-outline" size={44} color="#A72730" />
          <Text style={styles.stateTitle}>Permissão de localização negada</Text>
          <Text style={styles.stateDescription}>
            Para encontrar hemocentros próximos a você, habilite a permissão de
            localização nas configurações do seu dispositivo.
          </Text>
          <View style={styles.stateActions}>
            <Pressable
              style={({ pressed }) => [
                styles.stateBtnPrimary,
                pressed && styles.btnPressed,
              ]}
              onPress={() => Linking.openSettings()}
            >
              <Text style={styles.stateBtnPrimaryText}>Abrir configurações</Text>
            </Pressable>
            <Pressable
              style={({ pressed }) => [
                styles.stateBtnSecondary,
                pressed && styles.btnPressed,
              ]}
              onPress={carregarLocalizacaoEHemocentros}
            >
              <Text style={styles.stateBtnSecondaryText}>Tentar novamente</Text>
            </Pressable>
          </View>
        </View>
      );
    }

    if (
      estadoTela === ESTADOS.GPS_INDISPONIVEL ||
      estadoTela === ESTADOS.ERRO_CONEXAO ||
      estadoTela === ESTADOS.ERRO_BACKEND
    ) {
      const titulo =
        estadoTela === ESTADOS.GPS_INDISPONIVEL
          ? "GPS indisponível"
          : estadoTela === ESTADOS.ERRO_CONEXAO
          ? "Erro de conexão"
          : "Não foi possível buscar hemocentros";

      const descricao =
        estadoTela === ESTADOS.GPS_INDISPONIVEL
          ? "Ative os serviços de localização (GPS) do aparelho e tente novamente."
          : estadoTela === ESTADOS.ERRO_CONEXAO
          ? "Verifique sua conexão com a internet ou se o servidor está acessível."
          : mensagemErro;

      return (
        <View style={styles.stateContainer}>
          <Ionicons name="alert-circle-outline" size={44} color="#A72730" />
          <Text style={styles.stateTitle}>{titulo}</Text>
          <Text style={styles.stateDescription}>{descricao}</Text>
          <Pressable
            style={({ pressed }) => [
              styles.stateBtnPrimary,
              pressed && styles.btnPressed,
            ]}
            onPress={carregarLocalizacaoEHemocentros}
          >
            <Text style={styles.stateBtnPrimaryText}>Tentar novamente</Text>
          </Pressable>
        </View>
      );
    }

    return null;
  };

  const mostrarMapa =
    localizacaoUsuario &&
    (estadoTela === ESTADOS.ENCONTRADOS ||
      estadoTela === ESTADOS.NENHUM_ENCONTRADO);

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <StatusBar barStyle="dark-content" backgroundColor="#F4F7FA" />

      <View style={styles.topSection}>
        <View style={styles.searchContainer}>
          <Ionicons
            name="search-outline"
            size={20}
            color="#64748B"
            style={styles.searchIcon}
          />
          <TextInput
            style={styles.searchInput}
            placeholder="Buscar centro de doação..."
            placeholderTextColor="#94A3B8"
            value={busca}
            onChangeText={setBusca}
          />
          {busca.length > 0 && (
            <Pressable onPress={() => setBusca("")} hitSlop={8}>
              <Ionicons name="close-circle" size={18} color="#94A3B8" />
            </Pressable>
          )}
        </View>
      </View>

      <View style={styles.mapArea}>
        {mostrarMapa ? (
          <>
            <MapView
              ref={mapRef}
              style={styles.map}
              initialRegion={{
                latitude: localizacaoUsuario.latitude,
                longitude: localizacaoUsuario.longitude,
                latitudeDelta: 0.08,
                longitudeDelta: 0.08,
              }}
              onPress={handleMapPress}
            >
              <Marker
                coordinate={localizacaoUsuario}
                title="Sua localização"
                anchor={{ x: 0.5, y: 0.5 }}
              >
                <View style={styles.userMarkerOuter}>
                  <View style={styles.userMarkerInner} />
                </View>
              </Marker>

              {hemocentrosFiltrados.map((hemocentro) => {
  return (
    <Marker
      key={hemocentro.id}
      coordinate={{
        latitude: Number(hemocentro.latitude),
        longitude: Number(hemocentro.longitude),
      }}
      onPress={(e) => selecionarHemocentro(hemocentro, e)}
      tracksViewChanges={false}
      anchor={{ x: 0.5, y: 1 }}
    >
      <View style={styles.pinWrapper}>
        <View style={styles.pinCircle}>
          <MaterialCommunityIcons
            name="water"
            size={22}
            color="#FFFFFF"
          />
        </View>

        <View style={styles.pinTail} />
      </View>
    </Marker>
  );
})}
            </MapView>

            <Pressable
              style={({ pressed }) => [
                styles.refreshLocationBtn,
                pressed && styles.btnPressed,
              ]}
              onPress={carregarLocalizacaoEHemocentros}
              accessibilityLabel="Atualizar localização"
            >
              <Ionicons name="locate" size={22} color="#1D3557" />
            </Pressable>

            {(estadoTela === ESTADOS.NENHUM_ENCONTRADO ||
              (estadoTela === ESTADOS.ENCONTRADOS &&
                hemocentrosFiltrados.length === 0)) && (
              <View style={styles.emptyBanner}>
                <Ionicons name="information-circle-outline" size={18} color="#1D3557" />
                <Text style={styles.emptyBannerText}>
                  {estadoTela === ESTADOS.NENHUM_ENCONTRADO
                    ? `Nenhum hemocentro encontrado em um raio de ${RAIO_BUSCA_KM} km.`
                    : "Nenhum hemocentro corresponde à sua busca."}
                </Text>
              </View>
            )}
          </>
        ) : (
          renderEstadoCentral()
        )}
      </View>

      {hemocentroSelecionado && (
        <View style={styles.bottomCard}>
          <View style={styles.handleBar} />

          <View style={styles.cardHeaderRow}>
            <Text style={styles.cardTitle} numberOfLines={2}>
              {hemocentroSelecionado.nome}
            </Text>
            <Pressable
              style={styles.closeCardBtn}
              onPress={() => setHemocentroSelecionado(null)}
              hitSlop={8}
            >
              <Ionicons name="close" size={20} color="#64748B" />
            </Pressable>
          </View>

          <View style={styles.infoRow}>
            <Ionicons
              name="location-outline"
              size={16}
              color="#64748B"
              style={styles.infoIcon}
            />
            <Text style={styles.addressText}>
              {[
                hemocentroSelecionado.endereco,
                hemocentroSelecionado.bairro,
                hemocentroSelecionado.cidade && hemocentroSelecionado.estado
                  ? `${hemocentroSelecionado.cidade} - ${hemocentroSelecionado.estado}`
                  : hemocentroSelecionado.cidade || hemocentroSelecionado.estado,
              ]
                .filter(Boolean)
                .join(", ")}
            </Text>
            {hemocentroSelecionado.distancia_km !== undefined &&
              hemocentroSelecionado.distancia_km !== null && (
                <Text style={styles.distanceText}>
                  {Number(hemocentroSelecionado.distancia_km).toFixed(1)} km
                </Text>
              )}
          </View>

          {!!hemocentroSelecionado.telefone && (
            <View style={styles.infoRow}>
              <Ionicons
                name="call-outline"
                size={16}
                color="#64748B"
                style={styles.infoIcon}
              />
              <Text style={styles.hoursText}>{hemocentroSelecionado.telefone}</Text>
            </View>
          )}

          <View style={styles.actionsRow}>
            <Pressable
              style={({ pressed }) => [
                styles.btnAgendar,
                pressed && styles.btnPressed,
              ]}
              onPress={abrirAgendamento}
            >
              <Text style={styles.btnAgendarText}>Agendar</Text>
            </Pressable>

            <Pressable
              style={({ pressed }) => [
                styles.btnDetalhes,
                pressed && styles.btnPressed,
              ]}
              onPress={abrirDetalhes}
            >
              <Text style={styles.btnDetalhesText}>Detalhes</Text>
            </Pressable>
          </View>

          <Pressable
            style={({ pressed }) => [
              styles.btnComoChegar,
              pressed && styles.btnPressed,
            ]}
            onPress={abrirComoChegar}
          >
            <Ionicons
              name="navigate-outline"
              size={18}
              color="#FFFFFF"
              style={styles.btnComoChegarIcon}
            />
            <Text style={styles.btnComoChegarText}>Como chegar</Text>
          </Pressable>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F4F7FA",
  },
  topSection: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 8,
    zIndex: 10,
  },
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 24,
    height: 48,
    paddingHorizontal: 16,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  searchIcon: {
    marginRight: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 14.5,
    color: "#1E293B",
  },
  mapArea: {
    flex: 1,
    position: "relative",
  },
  map: {
    flex: 1,
    width: "100%",
    height: "100%",
  },
  userMarkerOuter: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "rgba(37, 99, 235, 0.25)",
    justifyContent: "center",
    alignItems: "center",
  },
  userMarkerInner: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: "#2563EB",
    borderWidth: 2,
    borderColor: "#FFFFFF",
  },
  pinWrapper: {
    alignItems: "center",
  },
pinCircle: {
  width: 28,
  height: 28,
  borderRadius: 24,
  backgroundColor: "#A72730",
  borderWidth: 3,
  borderColor: "#FFFFFF",
  alignItems: "center",
  justifyContent: "center",
  elevation: 8,
  shadowColor: "#000",
  shadowOffset: { width: 0, height: 3 },
  shadowOpacity: 0.3,
  shadowRadius: 4,
},

pinTail: {
  width: 0,
  height: 0,
  borderLeftWidth: 9,
  borderRightWidth: 9,
  borderTopWidth: 12,
  borderLeftColor: "transparent",
  borderRightColor: "transparent",
  borderTopColor: "#A72730",
  marginTop: -2,
},
  
  pinNavy: {
    backgroundColor: "#1D3557",
  },
 

  tailNavy: {
    backgroundColor: "#1D3557",
  },

  refreshLocationBtn: {
    position: "absolute",
    right: 16,
    bottom: 16,
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: "#FFFFFF",
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 4,
  },
  emptyBanner: {
    position: "absolute",
    top: 12,
    left: 16,
    right: 16,
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3,
  },
  emptyBannerText: {
    flex: 1,
    fontSize: 13,
    color: "#1D3557",
    fontWeight: "600",
  },
  stateContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 28,
  },
  stateTitle: {
    marginTop: 14,
    fontSize: 16,
    fontWeight: "800",
    color: "#1D3557",
    textAlign: "center",
  },
  stateDescription: {
    marginTop: 8,
    fontSize: 13.5,
    color: "#64748B",
    textAlign: "center",
    lineHeight: 20,
  },
  stateActions: {
    marginTop: 18,
    flexDirection: "row",
    gap: 10,
  },
  stateBtnPrimary: {
    marginTop: 16,
    backgroundColor: "#A72730",
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 12,
  },
  stateBtnPrimaryText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "700",
  },
  stateBtnSecondary: {
    marginTop: 16,
    backgroundColor: "#FFFFFF",
    borderWidth: 1.5,
    borderColor: "#A72730",
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 12,
  },
  stateBtnSecondaryText: {
    color: "#A72730",
    fontSize: 14,
    fontWeight: "700",
  },
  bottomCard: {
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 20,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 8,
  },
  handleBar: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#CBD5E1",
    alignSelf: "center",
    marginBottom: 16,
  },
  cardHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: "800",
    color: "#1D3557",
    flex: 1,
    marginRight: 8,
  },
  closeCardBtn: {
    padding: 4,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
  },
  infoIcon: {
    marginRight: 6,
  },
  addressText: {
    fontSize: 13,
    color: "#64748B",
    flex: 1,
  },
  distanceText: {
    fontSize: 13.5,
    fontWeight: "700",
    color: "#1D3557",
    marginLeft: 6,
  },
  hoursText: {
    fontSize: 13,
    color: "#64748B",
  },
  actionsRow: {
    flexDirection: "row",
    gap: 12,
    marginTop: 14,
  },
  btnAgendar: {
    flex: 1,
    height: 48,
    backgroundColor: "#A72730",
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#A72730",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 2,
  },
  btnAgendarText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "700",
  },
  btnDetalhes: {
    flex: 1,
    height: 48,
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: "#A72730",
    justifyContent: "center",
    alignItems: "center",
  },
  btnDetalhesText: {
    color: "#A72730",
    fontSize: 15,
    fontWeight: "700",
  },
  btnComoChegar: {
    marginTop: 10,
    height: 46,
    backgroundColor: "#1D3557",
    borderRadius: 14,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
  },
  btnComoChegarIcon: {
    marginRight: 8,
  },
  btnComoChegarText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "700",
  },
  btnPressed: {
    opacity: 0.88,
    transform: [{ scale: 0.99 }],
  },
});
