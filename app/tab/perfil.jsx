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
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { obterDoadorAtual, obterHistoricoDoacoes } from "../../services/doadorService";
import { obterMinhasConquistas } from "../../services/conquista_service";

export default function PerfilScreen() {
  const router = useRouter();
  const [doador, setDoador] = useState(null);
  const [historico, setHistorico] = useState([]);
  const [conquistas, setConquistas] = useState([]);
const [carregandoConquistas, setCarregandoConquistas] = useState(true);
const [erroConquistas, setErroConquistas] = useState(false);

  const carregarPerfil = async () => {
  try {
    const dados = await obterDoadorAtual();

    if (dados) {
      setDoador(dados);

      if (dados.id) {
        const hist = await obterHistoricoDoacoes(dados.id);
        setHistorico(hist || []);
      }
    }
  } catch (err) {
    console.error("Erro ao carregar perfil:", err);
  }
};

const carregarConquistas = async () => {
  try {
    setCarregandoConquistas(true);
    setErroConquistas(false);

    console.log("Buscando conquistas...");

    const resultado = await obterMinhasConquistas();

    console.log("Conquistas recebidas:", resultado);

    setConquistas(Array.isArray(resultado) ? resultado : []);
  } catch (error) {
    console.error(
      "Erro ao buscar conquistas:",
      error.response?.data || error.message
    );

    setErroConquistas(true);
    setConquistas([]);
  } finally {
    console.log("Finalizando carregamento das conquistas");
    setCarregandoConquistas(false);
  }
};
useFocusEffect(
  useCallback(() => {
    carregarPerfil();
    carregarConquistas();
  }, [])
);
  const handleConfiguracoes = () => {
    router.push("/configuracoes");
  };

  const nomeExibicao = doador?.nome_completo || doador?.nome_social || "N/A";
  const tipoSanguineo = doador?.tipo_sanguineo || "N/A";
  const anoCadastro = doador?.criado_em
    ? new Date(doador.criado_em).getFullYear()
    : new Date().getFullYear();

  // Estatísticas calculadas
  const totalMl = historico.reduce((acc, curr) => acc + (curr.quantidade_ml || 0), 0);
  const litrosFormatados = totalMl > 0 ? `${(totalMl / 1000).toFixed(1).replace(".", ",")} L` : "0 L";
  const vidasImpactadas = historico.length * 4;

  const formatarData = (dataStr) => {
    if (!dataStr) return "N/A";
    try {
      const d = new Date(dataStr);
      if (isNaN(d.getTime())) return "N/A";
      return d.toLocaleDateString("pt-BR");
    } catch {
      return "N/A";
    }
  };

  const ultimaDoacaoFormatada = doador?.ultima_doacao
    ? formatarData(doador.ultima_doacao)
    : (historico.length > 0 ? formatarData(historico[0].data_doacao) : "N/A");

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <StatusBar barStyle="dark-content" backgroundColor="#F4F7FA" />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <View style={styles.profileInfo}>
            <View style={styles.avatarCircle}>
              <MaterialCommunityIcons name="account" size={45} color="#A72730" />
            </View>
            <View style={styles.nameBlock}>
              <Text style={styles.userName}>{nomeExibicao}</Text>
              <Text style={styles.userSubtitle}>Doador(a) desde {anoCadastro}</Text>
            </View>
          </View>

          <View style={styles.headerActions}>
            <View style={styles.bloodBadge}>
              <Text style={styles.bloodBadgeText}>{tipoSanguineo}</Text>
            </View>
            <Pressable
              style={styles.settingsButton}
              onPress={handleConfiguracoes}
              hitSlop={8}
            >
              <Ionicons name="settings-outline" size={20} color="#1D3557" />
            </Pressable>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Estatísticas de Saúde</Text>

          <View style={styles.statsContainer}>
            <View style={styles.statCard}>
              <View style={[styles.statIconBox, styles.bgRedSoft]}>
                <MaterialCommunityIcons
                  name="water-outline"
                  size={24}
                  color="#A72730"
                />
              </View>
              <View style={styles.statDetails}>
                <Text style={styles.statLabel}>Litros Doados</Text>
                <Text style={styles.statValue}>{litrosFormatados}</Text>
              </View>
            </View>

            <View style={styles.statCard}>
              <View style={[styles.statIconBox, styles.bgGreenSoft]}>
                <MaterialCommunityIcons
                  name="heart-outline"
                  size={24}
                  color="#16A34A"
                />
              </View>
              <View style={styles.statDetails}>
                <Text style={styles.statLabel}>Vidas impactadas</Text>
                <Text style={styles.statValue}>{vidasImpactadas}</Text>
              </View>
            </View>

            <View style={styles.statCard}>
              <View style={[styles.statIconBox, styles.bgBlueSoft]}>
                <Ionicons name="alarm-outline" size={24} color="#1D3557" />
              </View>
              <View style={styles.statDetails}>
                <Text style={styles.statLabel}>Última Doação</Text>
                <Text style={styles.statValue}>{ultimaDoacaoFormatada}</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Informações Pessoais */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Dados Cadastrais</Text>
          <View style={styles.detailsCard}>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>E-mail</Text>
              <Text style={styles.detailValue}>{doador?.email || "N/A"}</Text>
            </View>
            <View style={styles.detailDivider} />
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Telefone</Text>
              <Text style={styles.detailValue}>{doador?.telefone || "N/A"}</Text>
            </View>
            <View style={styles.detailDivider} />
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Peso / Altura</Text>
              <Text style={styles.detailValue}>
                {doador?.peso ? `${doador.peso} kg` : "N/A"} • {doador?.altura ? `${doador.altura} m` : "N/A"}
              </Text>
            </View>
            <View style={styles.detailDivider} />
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Cidade / UF</Text>
              <Text style={styles.detailValue}>
                {doador?.cidade && doador?.estado ? `${doador.cidade} - ${doador.estado}` : "N/A"}
              </Text>
            </View>
          </View>
        </View>
<View style={styles.section}>
  <Text style={styles.sectionTitle}>Conquistas</Text>

{carregandoConquistas ? (
  <ActivityIndicator size="large" color="#A72730" />

) : erroConquistas ? (
  <Text style={styles.emptyAchievementsText}>
    Não foi possível carregar suas conquistas.
  </Text>

) : conquistas.length === 0 ? (
  <Text style={styles.emptyAchievementsText}>
    Nenhuma conquista cadastrada.
  </Text>

) : (
    <View style={styles.achievementsRow}>
      {conquistas.map((conquista) => {
        const desbloqueada = conquista.desbloqueada;

        return (
          <View
            key={conquista.id}
            style={[
              styles.achievementCard,
              !desbloqueada && styles.achievementLocked,
            ]}
          >
            <View
              style={[
                styles.badgeIconCircle,
                desbloqueada
                  ? styles.bgAmberBadge
                  : styles.bgLockedBadge,
              ]}
            >
              <MaterialCommunityIcons
                name={
                  desbloqueada
                    ? "medal-outline"
                    : "lock-outline"
                }
                size={26}
                color={desbloqueada ? "#D97706" : "#94A3B8"}
              />
            </View>

            <Text style={styles.achievementTitle}>
              {conquista.titulo}
            </Text>

            <Text style={styles.achievementSub}>
              {conquista.descricao || "Conquista especial"}
            </Text>

            <Text
              style={[
                styles.achievementStatus,
                desbloqueada
                  ? styles.statusUnlocked
                  : styles.statusLocked,
              ]}
            >
              {desbloqueada ? "Desbloqueada" : "Bloqueada"}
            </Text>

            {desbloqueada && conquista.data_conquista && (
              <Text style={styles.achievementDate}>
                {formatarData(conquista.data_conquista)}
              </Text>
            )}
          </View>
        );
      })}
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
    marginBottom: 26,
    marginTop: 6,
  },
  profileInfo: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  avatarCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1.5,
    borderColor: "#A72730",
    backgroundColor: "#FFFFFF",
  },
  nameBlock: {
    marginLeft: 12,
  },
  userName: {
    fontSize: 19,
    fontWeight: "800",
    color: "#1D3557",
    letterSpacing: -0.3,
    marginBottom: 2,
  },
  userSubtitle: {
    fontSize: 12.5,
    color: "#64748B",
    fontWeight: "500",
  },
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  bloodBadge: {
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
    elevation: 2,
  },
  bloodBadgeText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "800",
  },
  settingsButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#FFFFFF",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: "800",
    color: "#1D3557",
    marginBottom: 14,
  },
  statsContainer: {
    gap: 12,
  },
  statCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  statIconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 14,
  },
  bgRedSoft: {
    backgroundColor: "#FCECEF",
  },
  bgGreenSoft: {
    backgroundColor: "#DCFCE7",
  },
  bgBlueSoft: {
    backgroundColor: "#EBF3FA",
  },
  statDetails: {
    flex: 1,
  },
  statLabel: {
    fontSize: 12.5,
    color: "#64748B",
    fontWeight: "500",
    marginBottom: 2,
  },
  statValue: {
    fontSize: 18,
    fontWeight: "800",
    color: "#1D3557",
  },achievementsRow: {
  flexDirection: "row",
  flexWrap: "wrap",
  justifyContent: "space-between",
  gap: 12,
},

achievementCard: {
  width: "48%",
  backgroundColor: "#FFFFFF",
  borderRadius: 18,
  paddingVertical: 18,
  paddingHorizontal: 12,
  alignItems: "center",
  shadowColor: "#000000",
  shadowOffset: { width: 0, height: 2 },
  shadowOpacity: 0.04,
  shadowRadius: 6,
  elevation: 2,
},

achievementLocked: {
  backgroundColor: "#F8FAFC",
  borderWidth: 1,
  borderColor: "#E2E8F0",
  elevation: 0,
  shadowOpacity: 0,
},

bgLockedBadge: {
  backgroundColor: "#E2E8F0",
},

achievementStatus: {
  fontSize: 11,
  fontWeight: "700",
  marginTop: 9,
},

statusUnlocked: {
  color: "#16A34A",
},

statusLocked: {
  color: "#94A3B8",
},

achievementDate: {
  fontSize: 10,
  color: "#64748B",
  marginTop: 4,
},

emptyAchievements: {
  backgroundColor: "#FFFFFF",
  borderRadius: 16,
  padding: 24,
  alignItems: "center",
  gap: 8,
},

emptyAchievementsText: {
  color: "#64748B",
  fontSize: 13,
  textAlign: "center",
},
  badgeIconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 10,
  },
  bgAmberBadge: {
    backgroundColor: "#FEF9C3",
  },
  bgBlueBadge: {
    backgroundColor: "#EFF6FF",
  },
  bgRedBadge: {
    backgroundColor: "#FCECEF",
  },
  achievementTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: "#1D3557",
    textAlign: "center",
    marginBottom: 2,
  },
  achievementSub: {
    fontSize: 11,
    color: "#64748B",
    fontWeight: "500",
    textAlign: "center",
  },
  detailsCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  detailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 12,
  },
  detailLabel: {
    fontSize: 13.5,
    color: "#64748B",
    fontWeight: "600",
  },
  detailValue: {
    fontSize: 14,
    color: "#1D3557",
    fontWeight: "700",
  },
  detailDivider: {
    height: 1,
    backgroundColor: "#F1F5F9",
  },
});
