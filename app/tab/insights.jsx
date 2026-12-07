import React, {
  useCallback,
  useState,
  useRef
} from "react";
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  StatusBar,
  ActivityIndicator,
  RefreshControl,
  Pressable,
} from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";

import { obterInsightsRede } from "../../services/doadorService";

const CORES = {
  vermelho: "#A72730",
  azul: "#1D3557",
  fundo: "#F4F7FA",
  branco: "#FFFFFF",
  texto: "#1E293B",
  secundario: "#64748B",
  borda: "#E2E8F0",
  verde: "#27804D",
  amarelo: "#D97706",
};

const formatarNumero = (valor) =>
  Number(valor || 0).toLocaleString("pt-BR");

const formatarDecimal = (valor, casas = 1) =>
  Number(valor || 0).toLocaleString("pt-BR", {
    minimumFractionDigits: casas,
    maximumFractionDigits: casas,
  });

const MESES = [
  "Jan", "Fev", "Mar", "Abr",
  "Mai", "Jun", "Jul", "Ago",
  "Set", "Out", "Nov", "Dez",
];

// Card de indicador
function IndicadorCard({ titulo, valor, unidade, icone, cor }) {
  return (
    <View style={styles.indicadorCard}>
      <View style={[styles.indicadorIcone, { backgroundColor: `${cor}15` }]}>
        <MaterialCommunityIcons
          name={icone}
          size={22}
          color={cor}
        />
      </View>

      <Text style={styles.indicadorTitulo}>{titulo}</Text>

      <View style={styles.indicadorValorLinha}>
        <Text style={styles.indicadorValor}>{valor}</Text>
        {unidade ? (
          <Text style={styles.indicadorUnidade}>{unidade}</Text>
        ) : null}
      </View>
    </View>
  );
}

// Gráfico de evolução mensal
function GraficoEvolucao({ dados = [] }) {
  const maiorValor = Math.max(
    ...dados.map((item) => Number(item.total_doacoes || 0)),
    1
  );

  return (
    <View style={styles.chartContainer}>
      {dados.length > 0 ? (
        <>
          <View style={styles.chartBars}>
            {dados.map((item, index) => {
              const valor = Number(item.total_doacoes || 0);
              const altura = valor > 0
                ? Math.max((valor / maiorValor) * 105, 5)
                : 3;

              const mesNumero = String(item.mes || "").split("/")[0];
              const mesNome = MESES[Number(mesNumero) - 1] || mesNumero;

              return (
                <View key={`${item.mes}-${index}`} style={styles.chartColumn}>
                  <Text style={styles.chartValue}>
                    {valor > 0 ? valor : ""}
                  </Text>

                  <View style={styles.chartBarArea}>
                    <View
                      style={[
                        styles.chartBar,
                        {
                          height: altura,
                          backgroundColor:
                            valor > 0 ? CORES.vermelho : "#E2E8F0",
                        },
                      ]}
                    />
                  </View>

                  <Text style={styles.chartMonth}>{mesNome}</Text>
                </View>
              );
            })}
          </View>

          <Text style={styles.chartFootnote}>
            Quantidade de doações confirmadas por mês
          </Text>
        </>
      ) : (
        <Text style={styles.emptyText}>
          Ainda não existem dados de evolução mensal.
        </Text>
      )}
    </View>
  );
}

// Gráfico de distribuição por tipo sanguíneo
function GraficoDoacoesTipo({ dados = [] }) {
  const maiorValor = Math.max(
    ...dados.map((item) => Number(item.total_doacoes || 0)),
    1
  );

  const dadosOrdenados = [...dados].sort(
    (a, b) =>
      Number(b.total_doacoes || 0) -
      Number(a.total_doacoes || 0)
  );

  return (
    <View>
      {dadosOrdenados.length > 0 ? (
        dadosOrdenados.map((item, index) => {
          const total = Number(item.total_doacoes || 0);
          const percentual = (total / maiorValor) * 100;

          return (
            <View key={`${item.tipo_sanguineo}-${index}`} style={styles.tipoLinha}>
              <View style={styles.tipoBadge}>
                <Text style={styles.tipoBadgeTexto}>
                  {item.tipo_sanguineo}
                </Text>
              </View>

              <View style={styles.tipoBarraArea}>
                <View style={styles.tipoBarraFundo}>
                  <View
                    style={[
                      styles.tipoBarraPreenchida,
                      { width: `${percentual}%` },
                    ]}
                  />
                </View>
              </View>

              <Text style={styles.tipoQuantidade}>
                {formatarNumero(total)}
              </Text>
            </View>
          );
        })
      ) : (
        <Text style={styles.emptyText}>
          Ainda não existem doações confirmadas por tipo sanguíneo.
        </Text>
      )}
    </View>
  );
}

// Cobertura do estoque cadastrado
function GraficoEstoque({ dados = [] }) {
  const dadosOrdenados = [...dados].sort(
    (a, b) =>
      Number(a.cobertura_percentual || 0) -
      Number(b.cobertura_percentual || 0)
  );

  const obterCorCobertura = (percentual) => {
    if (percentual <= 30) return CORES.vermelho;
    if (percentual <= 60) return CORES.amarelo;
    return CORES.verde;
  };

  return (
    <View>
      {dadosOrdenados.length > 0 ? (
        dadosOrdenados.map((item, index) => {
          const percentual = Number(item.cobertura_percentual || 0);
          const percentualVisual = Math.min(Math.max(percentual, 0), 100);
          const cor = obterCorCobertura(percentual);

          return (
            <View
              key={`${item.tipo_sanguineo}-${index}`}
              style={styles.estoqueItem}
            >
              <View style={styles.estoqueTopo}>
                <View style={styles.estoqueTipo}>
                  <Text style={styles.estoqueTipoTexto}>
                    {item.tipo_sanguineo}
                  </Text>

                  <Text style={styles.estoqueQuantidade}>
                    {formatarNumero(item.total_bolsas)} bolsas cadastradas
                  </Text>
                </View>

                <Text style={[styles.estoquePercentual, { color: cor }]}>
                  {formatarDecimal(percentual)}%
                </Text>
              </View>

              <View style={styles.estoqueBarraFundo}>
                <View
                  style={[
                    styles.estoqueBarraPreenchida,
                    {
                      width: `${percentualVisual}%`,
                      backgroundColor: cor,
                    },
                  ]}
                />
              </View>

              <Text style={styles.estoqueCapacidade}>
                Capacidade recomendada:{" "}
                {formatarNumero(item.capacidade_recomendada)}
              </Text>
            </View>
          );
        })
      ) : (
        <Text style={styles.emptyText}>
          Ainda não existem dados de estoque para exibir.
        </Text>
      )}
    </View>
  );
}

// Insights gerados pela inteligência artificial
function CardInsight({ item, index }) {
  const icones = [
    "heart-pulse",
    "water-outline",
    "chart-line",
  ];

  return (
    <View style={styles.insightCard}>
      <View style={styles.insightHeader}>
        <View style={styles.insightIcone}>
          <MaterialCommunityIcons
            name={icones[index] || "lightbulb-outline"}
            size={21}
            color={CORES.vermelho}
          />
        </View>

        <View style={styles.insightTituloArea}>
          <Text style={styles.insightTitulo}>
            {item.titulo || "Insight da rede"}
          </Text>

          {item.periodo ? (
            <Text style={styles.insightPeriodo}>
              {item.periodo}
            </Text>
          ) : null}
        </View>
      </View>

      <Text style={styles.insightDescricao}>
        {item.descricao}
      </Text>

      {item.indicador ? (
        <View style={styles.insightIndicador}>
          <MaterialCommunityIcons
            name="chart-box-outline"
            size={16}
            color={CORES.azul}
          />

          <Text style={styles.insightIndicadorTexto}>
            {item.indicador}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

export default function InsightsScreen() {
  const [dados, setDados] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [erro, setErro] = useState(false);

const dadosRef = useRef(null);

const carregarInsights = useCallback(async (atualizacaoManual = false) => {
  try {
    if (atualizacaoManual) {
      setRefreshing(true);
    } else if (!dadosRef.current) {
      setLoading(true);
    }

    setErro(false);

    const resposta = await obterInsightsRede();

    dadosRef.current = resposta;
    setDados(resposta);

  } catch (error) {
    console.error("Erro ao carregar tela de Insights:", error);
    setErro(true);

  } finally {
    setLoading(false);
    setRefreshing(false);
  }
}, []);

useFocusEffect(
  useCallback(() => {
    if (!dadosRef.current) {
      carregarInsights();
    }
  }, [carregarInsights])
);

  const resumo = dados?.resumo || {};
  const graficos = dados?.graficos || {};
  const insights = Array.isArray(dados?.insights)
    ? dados.insights
    : [];

  if (loading && !dados) {
    return (
      <SafeAreaView style={styles.container} edges={["top"]}>
        <StatusBar barStyle="dark-content" backgroundColor={CORES.fundo} />

        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={CORES.vermelho} />
          <Text style={styles.loadingText}>
            Preparando os indicadores da rede...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <StatusBar barStyle="dark-content" backgroundColor={CORES.fundo} />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => carregarInsights(true)}
            colors={[CORES.vermelho]}
            tintColor={CORES.vermelho}
          />
        }
      >
        {/* Cabeçalho */}
        <View style={styles.header}>
          <View>
            <Text style={styles.headerTitulo}>Inteligência</Text>
            <Text style={styles.headerSubtitulo}>
              O impacto coletivo da rede HemoConnect
            </Text>
          </View>

          <View style={styles.headerIcone}>
            <MaterialCommunityIcons
              name="chart-box"
              size={25}
              color={CORES.vermelho}
            />
          </View>
        </View>

        {erro && !dados ? (
          <View style={styles.erroCard}>
            <MaterialCommunityIcons
              name="cloud-alert-outline"
              size={34}
              color={CORES.vermelho}
            />

            <Text style={styles.erroTitulo}>
              Não foi possível carregar os indicadores
            </Text>

            <Text style={styles.erroDescricao}>
              Verifique sua conexão e tente novamente.
            </Text>

            <Pressable
              style={styles.botaoTentarNovamente}
              onPress={() => carregarInsights()}
            >
              <Text style={styles.botaoTentarTexto}>
                Tentar novamente
              </Text>
            </Pressable>
          </View>
        ) : (
          <>
            {erro && (
              <View style={styles.avisoAtualizacao}>
                <MaterialCommunityIcons
                  name="alert-circle-outline"
                  size={17}
                  color={CORES.amarelo}
                />
                <Text style={styles.avisoAtualizacaoTexto}>
                  Não foi possível atualizar. Exibindo os últimos dados carregados.
                </Text>
              </View>
            )}

            {/* Indicadores gerais */}
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitulo}>Visão geral da rede</Text>
              <Text style={styles.sectionSubtitulo}>
                Dados registrados no HemoConnect
              </Text>
            </View>

            <View style={styles.indicadoresGrid}>
              <IndicadorCard
                titulo="Doações confirmadas"
                valor={formatarNumero(resumo.total_doacoes)}
                icone="water-check"
                cor={CORES.vermelho}
              />

              <IndicadorCard
                titulo="Volume coletado"
                valor={formatarDecimal(resumo.volume_total_litros, 2)}
                unidade="L"
                icone="water"
                cor={CORES.azul}
              />

              <IndicadorCard
                titulo="Hemocentros"
                valor={formatarNumero(resumo.total_hemocentros)}
                icone="hospital-building"
                cor={CORES.verde}
              />
            </View>

            {/* Evolução mensal */}
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitulo}>
                Evolução das doações
              </Text>
              <Text style={styles.sectionSubtitulo}>
                Acompanhe os registros ao longo dos meses
              </Text>
            </View>

            <View style={styles.card}>
              <GraficoEvolucao
                dados={graficos.evolucao_mensal || []}
              />
            </View>

            {/* Doações por tipo */}
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitulo}>
                Doações por tipo sanguíneo
              </Text>
              <Text style={styles.sectionSubtitulo}>
                Distribuição das doações confirmadas
              </Text>
            </View>

            <View style={styles.card}>
              <GraficoDoacoesTipo
                dados={graficos.doacoes_por_tipo || []}
              />
            </View>

            {/* Estoque */}
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitulo}>
                Estoque por tipo sanguíneo
              </Text>
              <Text style={styles.sectionSubtitulo}>
                Cobertura em relação à capacidade recomendada
              </Text>
            </View>

            <View style={styles.card}>
              <View style={styles.estoqueLegenda}>
                <View style={styles.legendaItem}>
                  <View style={[styles.legendaPonto, { backgroundColor: CORES.vermelho }]} />
                  <Text style={styles.legendaTexto}>Baixa</Text>
                </View>

                <View style={styles.legendaItem}>
                  <View style={[styles.legendaPonto, { backgroundColor: CORES.amarelo }]} />
                  <Text style={styles.legendaTexto}>Moderada</Text>
                </View>

                <View style={styles.legendaItem}>
                  <View style={[styles.legendaPonto, { backgroundColor: CORES.verde }]} />
                  <Text style={styles.legendaTexto}>Maior</Text>
                </View>
              </View>

              <GraficoEstoque
                dados={graficos.estoque_por_tipo || []}
              />

              <Text style={styles.notaEstoque}>
                Os valores representam o estoque cadastrado na rede e não
                necessariamente bolsas liberadas para transfusão.
              </Text>
            </View>

            {/* Inteligência artificial */}
            <View style={styles.sectionHeader}>
              <View style={styles.iaTituloLinha}>
                <MaterialCommunityIcons
                  name="creation"
                  size={21}
                  color={CORES.vermelho}
                />

                <Text style={styles.sectionTitulo}>
                  Inteligência HemoConnect
                </Text>
              </View>

              <Text style={styles.sectionSubtitulo}>
                Análises geradas com apoio de inteligência artificial
              </Text>
            </View>

            {insights.length > 0 ? (
              insights.map((item, index) => (
                <CardInsight
                  key={`${item.titulo}-${index}`}
                  item={item}
                  index={index}
                />
              ))
            ) : (
              <View style={styles.card}>
                <Text style={styles.emptyText}>
                  Ainda não há análises disponíveis.
                </Text>
              </View>
            )}

            <View style={styles.footer}>
              <MaterialCommunityIcons
                name="information-outline"
                size={16}
                color={CORES.secundario}
              />

              <Text style={styles.footerTexto}>
                Os indicadores refletem os dados registrados na rede HemoConnect.
                As informações são atualizadas conforme os registros do sistema.
              </Text>
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: CORES.fundo,
  },

  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 30,
  },

  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 26,
    marginTop: 5,
  },

  headerTitulo: {
    fontSize: 24,
    fontWeight: "800",
    color: CORES.azul,
    letterSpacing: -0.5,
  },

  headerSubtitulo: {
    fontSize: 12,
    color: CORES.secundario,
    marginTop: 4,
  },

  headerIcone: {
    width: 46,
    height: 46,
    borderRadius: 15,
    backgroundColor: "#F8E9EA",
    alignItems: "center",
    justifyContent: "center",
  },

  sectionHeader: {
    marginBottom: 12,
    marginTop: 8,
  },

  sectionTitulo: {
    fontSize: 17,
    fontWeight: "800",
    color: CORES.azul,
  },

  sectionSubtitulo: {
    fontSize: 12,
    color: CORES.secundario,
    marginTop: 4,
  },

  indicadoresGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginBottom: 22,
  },

  indicadorCard: {
    flexGrow: 1,
    flexBasis: "30%",
    minWidth: 95,
    backgroundColor: CORES.branco,
    borderRadius: 17,
    padding: 13,
    minHeight: 130,
    justifyContent: "space-between",
    elevation: 2,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.035,
    shadowRadius: 6,
  },

  indicadorIcone: {
    width: 35,
    height: 35,
    borderRadius: 11,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 12,
  },

  indicadorTitulo: {
    fontSize: 11,
    color: CORES.secundario,
    fontWeight: "600",
    lineHeight: 15,
  },

  indicadorValorLinha: {
    flexDirection: "row",
    alignItems: "baseline",
    flexWrap: "wrap",
    marginTop: 7,
  },

  indicadorValor: {
    fontSize: 21,
    color: CORES.azul,
    fontWeight: "800",
  },

  indicadorUnidade: {
    fontSize: 11,
    color: CORES.secundario,
    marginLeft: 4,
    fontWeight: "600",
  },

  card: {
    backgroundColor: CORES.branco,
    borderRadius: 20,
    padding: 17,
    marginBottom: 22,
    elevation: 2,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.035,
    shadowRadius: 7,
  },

  chartContainer: {
    width: "100%",
  },

  chartBars: {
    height: 155,
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
  },

  chartColumn: {
    flex: 1,
    alignItems: "center",
    height: "100%",
    justifyContent: "flex-end",
  },

  chartValue: {
    fontSize: 9,
    color: CORES.azul,
    fontWeight: "700",
    height: 15,
  },

  chartBarArea: {
    height: 110,
    width: "70%",
    justifyContent: "flex-end",
    alignItems: "center",
  },

  chartBar: {
    width: "100%",
    maxWidth: 17,
    borderTopLeftRadius: 5,
    borderTopRightRadius: 5,
  },

  chartMonth: {
    fontSize: 9,
    color: CORES.secundario,
    marginTop: 7,
  },

  chartFootnote: {
    fontSize: 10,
    color: CORES.secundario,
    marginTop: 13,
    textAlign: "center",
  },

  tipoLinha: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 15,
  },

  tipoBadge: {
    width: 42,
    height: 34,
    borderRadius: 9,
    backgroundColor: "#F8E9EA",
    justifyContent: "center",
    alignItems: "center",
  },

  tipoBadgeTexto: {
    fontSize: 12,
    fontWeight: "800",
    color: CORES.vermelho,
  },

  tipoBarraArea: {
    flex: 1,
    marginHorizontal: 12,
  },

  tipoBarraFundo: {
    height: 9,
    backgroundColor: "#F1F5F9",
    borderRadius: 10,
    overflow: "hidden",
  },

  tipoBarraPreenchida: {
    height: "100%",
    backgroundColor: CORES.vermelho,
    borderRadius: 10,
  },

  tipoQuantidade: {
    width: 32,
    textAlign: "right",
    fontSize: 12,
    fontWeight: "800",
    color: CORES.azul,
  },

  estoqueLegenda: {
    flexDirection: "row",
    gap: 15,
    marginBottom: 20,
    flexWrap: "wrap",
  },

  legendaItem: {
    flexDirection: "row",
    alignItems: "center",
  },

  legendaPonto: {
    width: 7,
    height: 7,
    borderRadius: 4,
    marginRight: 5,
  },

  legendaTexto: {
    fontSize: 10,
    color: CORES.secundario,
  },

  estoqueItem: {
    marginBottom: 19,
  },

  estoqueTopo: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },

  estoqueTipo: {
    flex: 1,
  },

  estoqueTipoTexto: {
    fontSize: 13,
    fontWeight: "800",
    color: CORES.azul,
  },

  estoqueQuantidade: {
    fontSize: 10,
    color: CORES.secundario,
    marginTop: 2,
  },

  estoquePercentual: {
    fontSize: 14,
    fontWeight: "800",
  },

  estoqueBarraFundo: {
    height: 9,
    backgroundColor: "#F1F5F9",
    borderRadius: 10,
    overflow: "hidden",
  },

  estoqueBarraPreenchida: {
    height: "100%",
    borderRadius: 10,
  },

  estoqueCapacidade: {
    fontSize: 10,
    color: CORES.secundario,
    marginTop: 5,
  },

  notaEstoque: {
    fontSize: 10,
    lineHeight: 15,
    color: CORES.secundario,
    marginTop: 2,
  },

  iaTituloLinha: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },

  insightCard: {
    backgroundColor: CORES.branco,
    borderRadius: 18,
    padding: 17,
    marginBottom: 12,
    borderLeftWidth: 3,
    borderLeftColor: CORES.vermelho,
    elevation: 1,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.025,
    shadowRadius: 5,
  },

  insightHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },

  insightIcone: {
    width: 39,
    height: 39,
    borderRadius: 12,
    backgroundColor: "#F8E9EA",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 11,
  },

  insightTituloArea: {
    flex: 1,
  },

  insightTitulo: {
    fontSize: 14,
    fontWeight: "800",
    color: CORES.azul,
  },

  insightPeriodo: {
    fontSize: 10,
    color: CORES.secundario,
    marginTop: 3,
  },

  insightDescricao: {
    fontSize: 12,
    lineHeight: 19,
    color: CORES.texto,
  },

  insightIndicador: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F4F7FA",
    borderRadius: 9,
    padding: 10,
    marginTop: 13,
  },

  insightIndicadorTexto: {
    flex: 1,
    fontSize: 11,
    color: CORES.azul,
    fontWeight: "700",
    marginLeft: 7,
  },

  emptyText: {
    fontSize: 12,
    color: CORES.secundario,
    textAlign: "center",
    paddingVertical: 15,
    lineHeight: 18,
  },

  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },

  loadingText: {
    fontSize: 13,
    color: CORES.secundario,
    marginTop: 14,
  },

  erroCard: {
    backgroundColor: CORES.branco,
    borderRadius: 20,
    padding: 25,
    alignItems: "center",
    marginTop: 30,
  },

  erroTitulo: {
    fontSize: 16,
    fontWeight: "800",
    color: CORES.azul,
    textAlign: "center",
    marginTop: 14,
  },

  erroDescricao: {
    fontSize: 12,
    color: CORES.secundario,
    textAlign: "center",
    marginTop: 7,
  },

  botaoTentarNovamente: {
    backgroundColor: CORES.vermelho,
    paddingHorizontal: 22,
    paddingVertical: 11,
    borderRadius: 11,
    marginTop: 18,
  },

  botaoTentarTexto: {
    color: CORES.branco,
    fontSize: 12,
    fontWeight: "700",
  },

  avisoAtualizacao: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FEF3C7",
    padding: 11,
    borderRadius: 10,
    marginBottom: 18,
  },

  avisoAtualizacaoTexto: {
    flex: 1,
    fontSize: 11,
    color: "#92400E",
    marginLeft: 7,
  },

  footer: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginTop: 10,
    paddingHorizontal: 3,
  },

  footerTexto: {
    flex: 1,
    fontSize: 10,
    color: CORES.secundario,
    lineHeight: 15,
    marginLeft: 7,
  },
});
