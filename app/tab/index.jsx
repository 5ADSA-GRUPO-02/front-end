
import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  StatusBar,
  ScrollView,
  ActivityIndicator,
} from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useRouter } from "expo-router";
import { MaterialCommunityIcons, Ionicons } from "@expo/vector-icons";
import * as Location from "expo-location";

import {
  obterDoadorAtual,
  obterAptidaoDoador,
  obterAlertasRadar,
  obterCampanhasAtivas,
  confirmarParticipacaoCampanha,
  cancelarParticipacaoCampanha,
} from "../../services/doadorService";
import { useFeedback } from "../../contexts/FeedbackContext";


export default function HomeScreen() {
  const { mostrarFeedback } = useFeedback();
  const router = useRouter();

  const [doador, setDoador] = useState(null);
  const [aptidao, setAptidao] = useState(null);

  const [alertasRadar, setAlertasRadar] = useState([]);
  const [mostrarTodosAlertas, setMostrarTodosAlertas] = useState(false);
  const [alertaExpandidoId, setAlertaExpandidoId] = useState(null);

  const [campanhas, setCampanhas] = useState([]);
  const [campanhaExpandidaId, setCampanhaExpandidaId] = useState(null);
  const [processandoCampanhaId, setProcessandoCampanhaId] = useState(null);
  const [mostrarTodasCampanhas, setMostrarTodasCampanhas] = useState(false);

  const [loading, setLoading] = useState(true);

  // Obtém a localização sem obrigar o usuário a conceder permissão.
  const obterLocalizacaoOpcional = async () => {
    try {
      let permissao = await Location.getForegroundPermissionsAsync();

      if (permissao.status !== "granted") {
        if (!permissao.canAskAgain) {
          return null;
        }

        permissao = await Location.requestForegroundPermissionsAsync();
      }

      if (permissao.status !== "granted") {
        console.log("Permissão de localização não concedida.");
        return null;
      }

      const servicosAtivos = await Location.hasServicesEnabledAsync();

      if (!servicosAtivos) {
        console.log("Serviços de localização desativados.");
        return null;
      }

      const localizacao = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      return {
        latitude: localizacao.coords.latitude,
        longitude: localizacao.coords.longitude,
      };
    } catch (error) {
      console.error("Erro ao obter localização:", error);
      return null;
    }
  };

  // Carrega todos os dados da Home.
  const carregarDados = async () => {
    try {
      setLoading(true);

      // Dados do doador.
      const dados = await obterDoadorAtual();

      if (dados) {
        setDoador(dados);

        if (dados.id) {
          const apt = await obterAptidaoDoador(dados.id);
          setAptidao(apt);
        }
      }

      // Localização opcional.
      const localizacao = await obterLocalizacaoOpcional();

      // Busca os alertas com ou sem coordenadas.
      const alertas = localizacao
        ? await obterAlertasRadar(
            localizacao.latitude,
            localizacao.longitude
          )
        : await obterAlertasRadar();

      setAlertasRadar(Array.isArray(alertas) ? alertas : []);
      setMostrarTodosAlertas(false);
      setAlertaExpandidoId(null);

      // Campanhas ativas.
      const campanhasObtidas = await obterCampanhasAtivas();

      setCampanhas(
        Array.isArray(campanhasObtidas) ? campanhasObtidas : []
      );
      setCampanhaExpandidaId(null);
      setMostrarTodasCampanhas(false);
    } catch (err) {
      console.error("Erro ao carregar home:", err);
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      carregarDados();
    }, [])
  );

  // Agendamento específico para cada alerta.
  const handleAgendar = (alerta) => {
    router.push({
      pathname: "/agendarDoacao",
      params: {
        hemocentroId: alerta?.hemocentro_id
          ? String(alerta.hemocentro_id)
          : undefined,

        tipoSanguineo: alerta?.tipo_sanguineo_alvo || undefined,
      },
    });
  };
  const handleExpandirCampanha = (campanhaId) => {
  setCampanhaExpandidaId((atual) =>
    atual === campanhaId ? null : campanhaId
  );
};

// Confirma ou cancela a participação.
const handleParticipacaoCampanha = async (campanha) => {
  if (processandoCampanhaId !== null) return;

  const jaConfirmada = campanha.minha_participacao === "Confirmada";

  try {
    setProcessandoCampanhaId(campanha.id);

    if (jaConfirmada) {
      await cancelarParticipacaoCampanha(campanha.id);

      mostrarFeedback({
        tipo: "alerta",
        titulo: "Participação cancelada",
        mensagem: "Sua participação nesta campanha foi cancelada.",
        textoBotao: "Entendi",
      });
    } else {
      await confirmarParticipacaoCampanha(campanha.id);

      mostrarFeedback({
        tipo: "sucesso",
        titulo: "Participação confirmada!",
        mensagem: "Sua participação nesta campanha foi registrada com sucesso.",
        textoBotao: "Concluir",
      });
    }

    // Atualiza a lista para refletir o estado salvo no backend.
    const campanhasAtualizadas = await obterCampanhasAtivas();

    setCampanhas(
      Array.isArray(campanhasAtualizadas)
        ? campanhasAtualizadas
        : []
    );
  } catch (error) {
    mostrarFeedback({
      tipo: "erro",
      titulo: "Não foi possível concluir",
      mensagem:
        error.response?.data?.detail ||
        "Ocorreu um erro ao atualizar sua participação. Tente novamente.",
      textoBotao: "Entendi",
    });
  } finally {
    setProcessandoCampanhaId(null);
  }
};



  // Expande ou recolhe um alerta.
  const handleExpandirAlerta = (alertaId) => {
    setAlertaExpandidoId((atual) =>
      atual === alertaId ? null : alertaId
    );
  };

  const primeiroNome = (
    doador?.nome_social ||
    doador?.nome_completo ||
    "Doador"
  )
    .trim()
    .split(" ")[0];

  const tipoSanguineo = doador?.tipo_sanguineo || "N/A";

  // Dados de aptidão.
  const diasParaDoar = aptidao?.dias_para_proxima_doacao ?? 0;
  const estaApto = aptidao?.apto ?? (diasParaDoar === 0);

  const estadoDoacao = !aptidao
    ? "indisponivel"
    : estaApto
    ? "apto"
    : diasParaDoar <= 7
    ? "proximo"
    : "recuperacao";

  const coresDoacao = {
    apto: {
      fundo: "#FFFFFF",
      principal: "#000000",
      borda: "#27804D",
      icone: "check-circle",
      titulo: "Você está apto a doar!",
      mensagem:
        "Que tal realizar um agendamento e ajudar a salvar vidas?",
    },

    proximo: {
      fundo: "#F8E9EA",
      principal: "#000000",
      borda: "#A72730",
      icone: "clock",
      titulo: "Sua próxima doação está próxima!",
      mensagem: `Faltam ${diasParaDoar} dias para você estar apto a doar novamente.`,
    },

    recuperacao: {
      fundo: "#EAF0F8",
      principal: "#000000",
      borda: "#1D3557",
      icone: "calendar-clock",
      titulo: "Em período de recuperação",
      mensagem: `Faltam ${diasParaDoar} dias para sua próxima doação.`,
    },

    indisponivel: {
      fundo: "#F4F7FA",
      principal: "#000000",
      borda: "#CBD5E1",
      icone: "information-outline",
      titulo: "Elegibilidade indisponível",
      mensagem:
        "Não foi possível consultar sua próxima data de doação.",
    },
  };

  const temaDoacao = coresDoacao[estadoDoacao];

  // Exibe três alertas inicialmente.
  const alertasExibidos = mostrarTodosAlertas
    ? alertasRadar
    : alertasRadar.slice(0, 3);

  const quantidadeOculta = Math.max(0, alertasRadar.length - 3);

  // Ordena campanhas: confirmadas primeiro e depois por data de início.
const campanhasOrdenadas = [...campanhas].sort((a, b) => {
  const aConfirmada = a.minha_participacao === "Confirmada";
  const bConfirmada = b.minha_participacao === "Confirmada";

  if (aConfirmada !== bConfirmada) {
    return aConfirmada ? -1 : 1;
  }

return (
  new Date(a.data_inicio || "9999-12-31") -
  new Date(b.data_inicio || "9999-12-31")
);
});

// Exibe três campanhas inicialmente.
const campanhasExibidas = mostrarTodasCampanhas
  ? campanhasOrdenadas
  : campanhasOrdenadas.slice(0, 3);

const quantidadeCampanhasOcultas = Math.max(
  0,
  campanhas.length - 3
);

  // Identifica o texto e a cor da urgência.
  const obterTemaUrgencia = (urgencia) => {
    switch (urgencia) {
      case "Crítico":
        return {
          texto: "Crítico",
          cor: "#B91C1C",
          fundo: "#FEE2E2",
        };

      case "Alto":
        return {
          texto: "Alto",
          cor: "#C2410C",
          fundo: "#FFEDD5",
        };

      case "Médio":
        return {
          texto: "Médio",
          cor: "#A16207",
          fundo: "#FEF3C7",
        };

      default:
        return {
          texto: urgencia || "Radar",
          cor: "#64748B",
          fundo: "#F1F5F9",
        };
    }
  };

  if (loading) {
    return (
      <SafeAreaView
        style={[
          styles.container,
          { justifyContent: "center", alignItems: "center" },
        ]}
        edges={["top"]}
      >
        <ActivityIndicator size="large" color="#A72730" />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <StatusBar barStyle="dark-content" backgroundColor="#F4F7FA" />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Cabeçalho */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <View style={styles.avatarCircle}>
              <MaterialCommunityIcons
                name="account"
                size={40}
                color="#A72730"
              />
            </View>

            <Text style={styles.greetingText}>
              Olá, {primeiroNome}!
            </Text>
          </View>

          <View style={styles.bloodCircle}>
            <Text style={styles.bloodCircleText}>
              {tipoSanguineo}
            </Text>
          </View>
        </View>

        {/* Card Próxima Doação */}
        <View
          style={[
            styles.donationCard,
            { backgroundColor: temaDoacao.fundo },
          ]}
        >
          <View
            style={[
              styles.countdownRing,
              { borderColor: temaDoacao.borda },
            ]}
          >
            <Text
              style={[
                styles.countdownNumber,
                { color: temaDoacao.principal },
              ]}
            >
              {estadoDoacao === "indisponivel" ? "--" : diasParaDoar}
            </Text>

            <Text
              style={[
                styles.countdownLabel,
                { color: temaDoacao.principal },
              ]}
            >
              DIAS
            </Text>
          </View>

          <View style={styles.donationInfo}>
            <View style={styles.donationTitleRow}>
              <Text
                style={[
                  styles.cardTitle,
                  { color: temaDoacao.principal },
                ]}
              >
                Próxima Doação
              </Text>

              <MaterialCommunityIcons
                name={temaDoacao.icone}
                size={20}
                color={temaDoacao.principal}
              />
            </View>

            <Text
              style={[
                styles.donationDesc,
                { color: temaDoacao.principal },
              ]}
            >
              {temaDoacao.mensagem}
            </Text>
          </View>
        </View>

        {/* Radar de Alertas */}
        <View style={styles.radarCard}>
          <View style={styles.radarHeader}>
            <View style={styles.radarTitleRow}>
              <MaterialCommunityIcons
                name="target"
                size={22}
                color="#A72730"
              />

              <Text style={styles.radarTitle}>Radar</Text>
            </View>

            <Text style={styles.radarCount}>
              {alertasRadar.length}{" "}
              {alertasRadar.length === 1 ? "alerta" : "alertas"}
            </Text>
          </View>

          {alertasRadar.length > 0 ? (
            <>
              {alertasExibidos.map((alerta) => {
                const temaUrgencia = obterTemaUrgencia(
                  alerta.grau_urgencia
                );

                const expandido = alertaExpandidoId === alerta.id;

                const distanciaValida =
                  alerta.distancia_km != null &&
                  Number.isFinite(Number(alerta.distancia_km));

                return (
                  <View
                    key={alerta.id}
                    style={[
                      styles.alertaItem,
                      expandido && styles.alertaItemExpandido,
                    ]}
                  >
                    {/* Linha compacta do alerta */}
                    <Pressable
                      style={({ pressed }) => [
                        styles.alertaResumo,
                        pressed && styles.alertaResumoPressed,
                      ]}
                      onPress={() => handleExpandirAlerta(alerta.id)}
                    >
                      <View style={styles.alertaResumoPrincipal}>
                        <View style={styles.bloodBadge}>
                          <Text style={styles.bloodBadgeText}>
                            {alerta.tipo_sanguineo_alvo}
                          </Text>
                        </View>

                        <View style={styles.alertaResumoTexto}>
                          <Text
                            style={styles.hemocentroName}
                            numberOfLines={1}
                          >
                            {alerta.nome_hemocentro || "Hemocentro"}
                          </Text>

                          <View style={styles.alertaResumoSubtitulo}>
                            <Text
                              style={styles.locationText}
                              numberOfLines={1}
                            >
                              {distanciaValida
                                ? `${Number(alerta.distancia_km).toFixed(1)} km`
                                : "Ver detalhes"}
                            </Text>

                            <View
                              style={[
                                styles.urgencyDot,
                                { backgroundColor: temaUrgencia.cor },
                              ]}
                            />

                            <Text
                              style={[
                                styles.urgencyText,
                                { color: temaUrgencia.cor },
                              ]}
                            >
                              {temaUrgencia.texto}
                            </Text>
                          </View>
                        </View>
                      </View>

                      <MaterialCommunityIcons
                        name={expandido ? "chevron-up" : "chevron-down"}
                        size={24}
                        color="#64748B"
                      />
                    </Pressable>

                    {/* Detalhes expandidos */}
                    {expandido && (
                      <View style={styles.alertaDetalhes}>
                        <View style={styles.detalhesDivider} />

                        <View
                          style={[
                            styles.urgentTag,
                            {
                              backgroundColor: temaUrgencia.fundo,
                              alignSelf: "flex-start",
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.urgentTagText,
                              { color: temaUrgencia.cor },
                            ]}
                          >
                            {temaUrgencia.texto.toUpperCase()}
                          </Text>
                        </View>

                        <Text style={styles.alertaMensagem}>
                          {alerta.mensagem}
                        </Text>

                        <View style={styles.detalheLinha}>
                          <Ionicons
                            name="business-outline"
                            size={16}
                            color="#64748B"
                          />

                          <Text style={styles.detalheTexto}>
                            {alerta.nome_hemocentro || "Hemocentro"}
                          </Text>
                        </View>

                        <View style={styles.detalheLinha}>
                          <Ionicons
                            name="location-outline"
                            size={16}
                            color="#64748B"
                          />

                          <Text style={styles.detalheTexto}>
                            {[
                              alerta.cidade,
                              alerta.estado,
                            ]
                              .filter(Boolean)
                              .join(" - ") || "Localização não informada"}
                          </Text>
                        </View>

                        {distanciaValida && (
                          <View style={styles.detalheLinha}>
                            <MaterialCommunityIcons
                              name="map-marker-distance"
                              size={16}
                              color="#64748B"
                            />

                            <Text style={styles.detalheTexto}>
                              Distância:{" "}
                              {Number(alerta.distancia_km).toFixed(2)} km
                            </Text>
                          </View>
                        )}

                        <View style={styles.detalheLinha}>
                          <MaterialCommunityIcons
                            name="map-marker-radius-outline"
                            size={16}
                            color="#64748B"
                          />

                          <Text style={styles.detalheTexto}>
                            Raio de atendimento: {alerta.raio_km} km
                          </Text>
                        </View>

                        {alerta.duracao ? (
                          <View style={styles.detalheLinha}>
                            <MaterialCommunityIcons
                              name="clock-outline"
                              size={16}
                              color="#64748B"
                            />

                            <Text style={styles.detalheTexto}>
                              Duração: {alerta.duracao}
                            </Text>
                          </View>
                        ) : null}

                        <Pressable
                          style={({ pressed }) => [
                            styles.scheduleButton,
                            pressed && styles.buttonPressed,
                          ]}
                          onPress={() => handleAgendar(alerta)}
                        >
                          <MaterialCommunityIcons
                            name="calendar-check"
                            size={19}
                            color="#FFFFFF"
                          />

                          <Text style={styles.scheduleButtonText}>
                            Agendar doação
                          </Text>
                        </Pressable>
                      </View>
                    )}
                  </View>
                );
              })}

              {/* Ver mais / Ver menos */}
              {alertasRadar.length > 3 && (
                <Pressable
                  style={styles.seeMoreButton}
                  onPress={() => {
                    setMostrarTodosAlertas(!mostrarTodosAlertas);
                    setAlertaExpandidoId(null);
                  }}
                >
                  <Text style={styles.seeMoreText}>
                    {mostrarTodosAlertas
                      ? "Ver menos alertas"
                      : `Ver mais ${quantidadeOculta} alertas`}
                  </Text>

                  <MaterialCommunityIcons
                    name={
                      mostrarTodosAlertas
                        ? "chevron-up"
                        : "chevron-down"
                    }
                    size={20}
                    color="#A72730"
                  />
                </Pressable>
              )}
            </>
          ) : (
            <View style={styles.emptyState}>
              <MaterialCommunityIcons
                name="check-circle-outline"
                size={28}
                color="#64748B"
              />

              <Text style={styles.emptyStateText}>
                Nenhum alerta ativo compatível com seu tipo sanguíneo
                no momento.
              </Text>
            </View>
          )}
        </View>

       
{/* Campanhas */}
<View style={styles.campaignSection}>
  <View style={styles.campaignSectionHeader}>
    <View style={styles.radarTitleRow}>
      <MaterialCommunityIcons
        name="calendar-heart"
        size={22}
        color="#A72730"
      />

      <Text style={styles.radarTitle}>Campanhas</Text>
    </View>

    <Text style={styles.radarCount}>
      {campanhas.length}{" "}
      {campanhas.length === 1 ? "campanha" : "campanhas"}
    </Text>
  </View>

{campanhas.length > 0 ? (
  <>
    {campanhasExibidas.map((item) => {
      const expandido = campanhaExpandidaId === item.id;
      const confirmada = item.minha_participacao === "Confirmada";
      const processando = processandoCampanhaId === item.id;

      const meta = Number(item.meta_doacoes || 0);
      const arrecadado = Number(item.total_arrecadado || 0);

      const progresso =
        meta > 0
          ? Math.min((arrecadado / meta) * 100, 100)
          : 0;

      return (
        <View
          key={item.id}
          style={[
            styles.campaignItem,
            expandido && styles.campaignItemExpanded,
          ]}
        >
          {/* Resumo da campanha */}
          <Pressable
            style={styles.campaignSummary}
            onPress={() => handleExpandirCampanha(item.id)}
          >
            <View style={styles.campaignSummaryInfo}>
              <View style={styles.campaignNameRow}>
                <Text
                  style={styles.campaignTitle}
                  numberOfLines={1}
                >
                  {item.nome_campanha}
                </Text>

                {confirmada && (
                  <MaterialCommunityIcons
                    name="check-circle"
                    size={18}
                    color="#27804D"
                  />
                )}
              </View>

              <Text
                style={styles.campaignHemocentro}
                numberOfLines={1}
              >
                {item.nome_hemocentro || "Hemocentro"}
              </Text>
              {confirmada && (
              <Text style={styles.confirmedLabel}>
                ✓ Participação confirmada
              </Text>
            )}

              <Text style={styles.campaignMeta}>
                {item.total_participantes || 0} participantes
                {"  •  "}
                {arrecadado}/{meta} doações
              </Text>
            </View>

            <MaterialCommunityIcons
              name={expandido ? "chevron-up" : "chevron-down"}
              size={25}
              color="#64748B"
            />
          </Pressable>

          {/* Detalhes expandidos */}
          {expandido && (
            <View style={styles.campaignDetails}>
              <View style={styles.campaignDivider} />

              <View style={styles.campaignStatusRow}>
                <Text style={styles.campaignStatusLabel}>
                  {item.status || "Ativa"}
                </Text>

                {confirmada && (
                  <Text style={styles.confirmedLabel}>
                    Participação confirmada
                  </Text>
                )}
              </View>

              {item.descricao ? (
                <Text style={styles.campaignDescription}>
                  {item.descricao}
                </Text>
              ) : null}

              <View style={styles.campaignDetailLine}>
                <MaterialCommunityIcons
                  name="calendar-range"
                  size={17}
                  color="#64748B"
                />

                <Text style={styles.campaignDetailText}>
                  {item.data_inicio} até {item.data_fim}
                </Text>
              </View>

              {item.horario_funcionamento ? (
                <View style={styles.campaignDetailLine}>
                  <MaterialCommunityIcons
                    name="clock-outline"
                    size={17}
                    color="#64748B"
                  />

                  <Text style={styles.campaignDetailText}>
                    {item.horario_funcionamento}
                  </Text>
                </View>
              ) : null}

              <View style={styles.campaignDetailLine}>
                <MaterialCommunityIcons
                  name="map-marker-outline"
                  size={17}
                  color="#64748B"
                />

                <Text style={styles.campaignDetailText}>
                  {[
                    item.endereco,
                    item.bairro,
                    item.cidade,
                    item.estado,
                  ]
                    .filter(Boolean)
                    .join(", ") || "Endereço não informado"}
                </Text>
              </View>

              {/* Progresso da meta */}
              <View style={styles.progressHeader}>
                <Text style={styles.progressLabel}>
                  Progresso da campanha
                </Text>

                <Text style={styles.progressPercentage}>
                  {Math.round(progresso)}%
                </Text>
              </View>

              <View style={styles.progressBackground}>
                <View
                  style={[
                    styles.progressFill,
                    { width: `${progresso}%` },
                  ]}
                />
              </View>

              {/* Botão de participação */}
              <Pressable
                disabled={processando}
                style={({ pressed }) => [
                  styles.participationButton,
                  confirmada && styles.cancelParticipationButton,
                  pressed && styles.buttonPressed,
                  processando && { opacity: 0.6 },
                ]}
                onPress={() =>
                  handleParticipacaoCampanha(item)
                }
              >
                {processando ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <>
                    <MaterialCommunityIcons
                      name={
                        confirmada
                          ? "close-circle-outline"
                          : "hand-heart-outline"
                      }
                      size={19}
                      color="#FFFFFF"
                    />

                    <Text style={styles.participationButtonText}>
                      {confirmada
                        ? "Cancelar participação"
                        : "Participar da campanha"}
                    </Text>
                  </>
                )}
              </Pressable>
            </View>
          )}
        </View>
      );
 })}

    {campanhas.length > 3 && (
      <Pressable
        style={styles.seeMoreButton}
        onPress={() => {
          setMostrarTodasCampanhas(!mostrarTodasCampanhas);
          setCampanhaExpandidaId(null);
        }}
      >
        <Text style={styles.seeMoreText}>
          {mostrarTodasCampanhas
            ? "Ver menos campanhas"
            : `Ver todas as campanhas (${quantidadeCampanhasOcultas} restantes)`}
        </Text>

        <MaterialCommunityIcons
          name={mostrarTodasCampanhas ? "chevron-up" : "chevron-down"}
          size={20}
          color="#A72730"
        />
      </Pressable>
    )}
  </>
) : (
    <View style={styles.emptyCampaign}>
      <MaterialCommunityIcons
        name="calendar-blank-outline"
        size={28}
        color="#64748B"
      />

      <Text style={styles.emptyStateText}>
        Nenhuma campanha disponível no momento.
      </Text>
    </View>
  )}
</View>

          
      </ScrollView>

    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F4F7FA",
  },

  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 28,
  },

  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
    marginTop: 6,
  },

  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
  },

  avatarCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1.5,
    borderColor: "#A72730",
    backgroundColor: "#FFFFFF",
    justifyContent: "center",
    alignItems: "center",
  },

  greetingText: {
    fontSize: 21,
    fontWeight: "800",
    color: "#1D3557",
    marginLeft: 12,
    letterSpacing: -0.3,
  },

  bloodCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#A72730",
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#A72730",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },

  bloodCircleText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "800",
  },

  donationCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 22,
    padding: 20,
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },

  countdownRing: {
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: 4.5,
    justifyContent: "center",
    alignItems: "center",
  },

  countdownNumber: {
    fontSize: 22,
    fontWeight: "800",
    color: "#1D3557",
  },

  countdownLabel: {
    fontSize: 9.5,
    fontWeight: "700",
    color: "#64748B",
    letterSpacing: 0.5,
  },

  donationInfo: {
    flex: 1,
    marginLeft: 16,
  },

  cardTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: "#1D3557",
    marginBottom: 4,
  },

  donationDesc: {
    fontSize: 13,
    color: "#64748B",
    lineHeight: 18,
  },

  donationTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 4,
  },

  radarCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 22,
    padding: 18,
    marginBottom: 16,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },

  radarHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },

  radarTitleRow: {
    flexDirection: "row",
    alignItems: "center",
  },

  radarTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: "#1D3557",
    marginLeft: 8,
  },

  radarCount: {
    fontSize: 12,
    color: "#64748B",
    fontWeight: "600",
  },

  alertaItem: {
    borderBottomWidth: 1,
    borderBottomColor: "#E2E8F0",
  },

  alertaItemExpandido: {
    paddingBottom: 14,
  },

  alertaResumo: {
    minHeight: 72,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 10,
  },

  alertaResumoPressed: {
    opacity: 0.75,
  },

  alertaResumoPrincipal: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    marginRight: 8,
  },

  bloodBadge: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "#A72730",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },

  bloodBadgeText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "800",
  },

  alertaResumoTexto: {
    flex: 1,
  },

  hemocentroName: {
    fontSize: 13,
    fontWeight: "700",
    color: "#1D3557",
    marginBottom: 5,
  },

  alertaResumoSubtitulo: {
    flexDirection: "row",
    alignItems: "center",
  },

  locationText: {
    fontSize: 11.5,
    color: "#64748B",
  },

  urgencyDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    marginHorizontal: 7,
  },

  urgencyText: {
    fontSize: 11,
    fontWeight: "700",
  },

  alertaDetalhes: {
    paddingTop: 2,
  },

  detalhesDivider: {
    height: 1,
    backgroundColor: "#F1F5F9",
    marginBottom: 12,
  },

  urgentTag: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 7,
    marginBottom: 10,
  },

  urgentTagText: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.3,
  },

  alertaMensagem: {
    fontSize: 13,
    lineHeight: 19,
    color: "#1D3557",
    fontWeight: "500",
    marginBottom: 12,
  },

  detalheLinha: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 9,
  },

  detalheTexto: {
    fontSize: 12,
    color: "#64748B",
    marginLeft: 8,
    flex: 1,
  },

  scheduleButton: {
    width: "100%",
    height: 44,
    backgroundColor: "#A72730",
    borderRadius: 12,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginTop: 8,
  },

  scheduleButtonText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "700",
    marginLeft: 8,
  },

  seeMoreButton: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    paddingTop: 14,
    paddingBottom: 2,
  },

  seeMoreText: {
    color: "#A72730",
    fontSize: 13,
    fontWeight: "700",
    marginRight: 4,
  },

  campaignCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 22,
    padding: 20,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },

  campaignInfo: {
    flex: 1,
  },

  campaignTag: {
    color: "#A72730",
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 0.5,
    marginBottom: 2,
  },

  campaignTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: "#1D3557",
    marginBottom: 2,
  },

  campaignMeta: {
    fontSize: 12.5,
    color: "#64748B",
    fontWeight: "500",
  },

  viewCampaignButton: {
    backgroundColor: "#FFF1F2",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
  },

  viewCampaignText: {
    color: "#A72730",
    fontSize: 13,
    fontWeight: "700",
  },

  buttonPressed: {
    opacity: 0.88,
    transform: [{ scale: 0.99 }],
  },

  emptyState: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 8,
  },

  emptyStateText: {
    fontSize: 13,
    color: "#64748B",
    marginLeft: 10,
    flex: 1,
    lineHeight: 18,
  },

campaignSection: {
  backgroundColor: "#FFFFFF",
  borderRadius: 22,
  padding: 18,
  marginBottom: 16,
  shadowColor: "#000000",
  shadowOffset: { width: 0, height: 2 },
  shadowOpacity: 0.04,
  shadowRadius: 8,
  elevation: 2,
},

campaignSectionHeader: {
  flexDirection: "row",
  justifyContent: "space-between",
  alignItems: "center",
  marginBottom: 8,
},

campaignItem: {
  borderBottomWidth: 1,
  borderBottomColor: "#E2E8F0",
},

campaignItemExpanded: {
  paddingBottom: 14,
},

campaignSummary: {
  minHeight: 76,
  flexDirection: "row",
  alignItems: "center",
  justifyContent: "space-between",
  paddingVertical: 12,
},

campaignSummaryInfo: {
  flex: 1,
  marginRight: 10,
},

campaignNameRow: {
  flexDirection: "row",
  alignItems: "center",
  gap: 7,
},

campaignTitle: {
  fontSize: 14,
  fontWeight: "800",
  color: "#1D3557",
  flexShrink: 1,
},

campaignHemocentro: {
  fontSize: 12,
  color: "#64748B",
  marginTop: 4,
},

campaignMeta: {
  fontSize: 11,
  color: "#64748B",
  marginTop: 5,
},

campaignDetails: {
  paddingTop: 2,
},

campaignDivider: {
  height: 1,
  backgroundColor: "#F1F5F9",
  marginBottom: 12,
},

campaignStatusRow: {
  flexDirection: "row",
  justifyContent: "space-between",
  alignItems: "center",
  marginBottom: 10,
},

campaignStatusLabel: {
  fontSize: 11,
  fontWeight: "800",
  color: "#A72730",
  textTransform: "uppercase",
},

confirmedLabel: {
  fontSize: 10,
  color: "#27804D",
  fontWeight: "700",
},

campaignDescription: {
  fontSize: 13,
  lineHeight: 19,
  color: "#1D3557",
  marginBottom: 12,
},

campaignDetailLine: {
  flexDirection: "row",
  alignItems: "center",
  marginBottom: 10,
},

campaignDetailText: {
  flex: 1,
  fontSize: 12,
  color: "#64748B",
  marginLeft: 8,
},

progressHeader: {
  flexDirection: "row",
  justifyContent: "space-between",
  marginTop: 7,
  marginBottom: 7,
},

progressLabel: {
  fontSize: 11,
  color: "#64748B",
  fontWeight: "600",
},

progressPercentage: {
  fontSize: 11,
  color: "#A72730",
  fontWeight: "800",
},

progressBackground: {
  height: 7,
  backgroundColor: "#F1F5F9",
  borderRadius: 10,
  overflow: "hidden",
  marginBottom: 14,
},

progressFill: {
  height: 7,
  backgroundColor: "#A72730",
  borderRadius: 10,
},

participationButton: {
  height: 44,
  backgroundColor: "#A72730",
  borderRadius: 12,
  flexDirection: "row",
  alignItems: "center",
  justifyContent: "center",
},

cancelParticipationButton: {
  backgroundColor: "#64748B",
},

participationButtonText: {
  color: "#FFFFFF",
  fontSize: 13,
  fontWeight: "700",
  marginLeft: 8,
},

emptyCampaign: {
  flexDirection: "row",
  alignItems: "center",
  paddingVertical: 12,
},

});
