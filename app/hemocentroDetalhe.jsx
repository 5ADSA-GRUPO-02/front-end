import React, { useState, useEffect } from "react";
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
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import api from "../services/api";

export default function HemocentroDetalheScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const hemocentroId = params.hemocentroId;

  const [hemocentro, setHemocentro] = useState(null);
  const [estoque, setEstoque] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    carregarDados();
  }, [hemocentroId]);

  const carregarDados = async () => {
    try {
      setLoading(true);

      const respHemo = await api.get(`/hemocentro/unidades/${hemocentroId}`);
      setHemocentro(respHemo.data);

      const respEstoque = await api.get(
        `/hemocentro/unidades/${hemocentroId}/estoque`
      );
      setEstoque(respEstoque.data || []);
    } catch (err) {
      console.error("Erro ao carregar hemocentro:", err);
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case "Crítico":
        return "#DC2626";
      case "Alerta":
        return "#F59E0B";
      case "Normal":
        return "#10B981";
      case "Estável":
        return "#3B82F6";
      default:
        return "#64748B";
    }
  };

  const getStatusLabel = (status) => {
    switch (status) {
      case "Crítico":
        return "Crítico";
      case "Alerta":
        return "Alerta";
      case "Normal":
        return "Disponível";
      case "Estável":
        return "Disponível";
      default:
        return status || "—";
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

  if (!hemocentro) {
    return (
      <SafeAreaView style={styles.container} edges={["top", "bottom"]}>
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>Hemocentro não encontrado.</Text>
          <Pressable onPress={() => router.back()} style={styles.backLink}>
            <Text style={styles.backLinkText}>Voltar</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  const enderecoFormatado =
    hemocentro.endereco_completo ||
    [
      hemocentro.endereco,
      hemocentro.bairro,
      hemocentro.cidade && hemocentro.estado
        ? `${hemocentro.cidade} — ${hemocentro.estado}`
        : null,
    ]
      .filter(Boolean)
      .join(", ") ||
    "Endereço não informado";

  // Seleciona até 3 tipos de estoque para exibir (prioriza críticos)
  const estoquePrioritario = [...estoque]
    .sort((a, b) => {
      const prioridade = { Crítico: 0, Alerta: 1, Normal: 2, Estável: 3 };
      return (prioridade[a.status_estoque] ?? 4) - (prioridade[b.status_estoque] ?? 4);
    })
    .slice(0, 3);

  // Encontra o estoque mais crítico para exibir no destaque
  const estoqueCritico = estoque.find((e) => e.status_estoque === "Crítico");

  return (
    <SafeAreaView
  style={styles.container}
  edges={["top", "bottom"]}
>
      <StatusBar barStyle="light-content" backgroundColor="#1D3557" />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header escuro com nome e info */}
        <View style={styles.heroCard}>
          <Pressable
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <Ionicons name="chevron-back" size={24} color="#FFFFFF" />
          </Pressable>

          <Text style={styles.heroName}>{hemocentro.nome}</Text>

          <View style={styles.heroMetaRow}>
            <View style={styles.heroMetaItem}>
              <Ionicons name="star" size={14} color="#FBBF24" />
              <Text style={styles.heroMetaText}>
                {" "}
                {hemocentro.avaliacao || "5.0"}
              </Text>
            </View>
            <Text style={styles.heroDot}>•</Text>
            <View style={styles.heroMetaItem}>
              <Ionicons name="location-sharp" size={14} color="#A72730" />
              <Text style={styles.heroMetaText}> {hemocentro.cidade || "—"}</Text>
            </View>
          </View>
        </View>

        {/* Informações */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>Informações</Text>

          <View style={styles.infoTable}>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Endereço</Text>
              <Text style={styles.infoValue}>{enderecoFormatado}</Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Telefone</Text>
              <Text style={styles.infoValue}>
                {hemocentro.telefone || "Não informado"}
              </Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Horário</Text>
              <Text style={styles.infoValue}>
                {hemocentro.horario_funcionamento || "Não informado"}
              </Text>
            </View>
            <View style={[styles.infoRow, { borderBottomWidth: 0 }]}>
              <Text style={styles.infoLabel}>Atendimento</Text>
              <Text style={styles.infoValue}>
                {hemocentro.tipo_atendimento || "Com agendamento"}
              </Text>
            </View>
          </View>
        </View>

        {/* Estoque */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>Estoque</Text>

          <View style={styles.estoqueRow}>
            {estoquePrioritario.map((item) => (
              <View
                key={item.id}
                style={[
                  styles.estoqueBadge,
                  {
                    borderColor: getStatusColor(item.status_estoque),
                  },
                ]}
              >
                <View
                  style={[
                    styles.estoqueBadgeCircle,
                    { backgroundColor: getStatusColor(item.status_estoque) },
                  ]}
                >
                  <Text style={styles.estoqueBadgeType}>
                    {item.tipo_sanguineo}
                  </Text>
                </View>
                <Text
                  style={[
                    styles.estoqueBadgeLabel,
                    { color: getStatusColor(item.status_estoque) },
                  ]}
                >
                  {getStatusLabel(item.status_estoque)}
                </Text>
              </View>
            ))}
          </View>
        </View>

        {/* Alerta crítico */}
        {estoqueCritico && (
          <View style={styles.alertCard}>
            <View style={styles.alertBadge}>
              <Text style={styles.alertBadgeText}>
                {estoqueCritico.tipo_sanguineo}
              </Text>
            </View>
            <Text style={styles.alertText}>Necessidade urgente.</Text>
          </View>
        )}

        {/* Botão Agendar */}
        <Pressable
          style={({ pressed }) => [
            styles.ctaButton,
            pressed && styles.buttonPressed,
          ]}
          onPress={() =>
            router.push({
              pathname: "/agendarDoacao",
              params: {
                hemocentroId: hemocentro.id,
                hemocentroNome: hemocentro.nome,
              },
            })
          }
        >
          <Text style={styles.ctaButtonText}>Agendar doação</Text>
        </Pressable>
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
    paddingBottom: 70,
  },
  errorContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  errorText: {
    fontSize: 16,
    color: "#64748B",
    marginBottom: 12,
  },
  backLink: {
    padding: 8,
  },
  backLinkText: {
    color: "#A72730",
    fontWeight: "700",
    fontSize: 15,
  },

  // Hero
  heroCard: {
    backgroundColor: "#1D3557",
    paddingTop: 16,
    paddingBottom: 28,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(255,255,255,0.15)",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
  },
  heroName: {
    fontSize: 22,
    fontWeight: "800",
    color: "#FFFFFF",
    marginBottom: 8,
  },
  heroMetaRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  heroMetaItem: {
    flexDirection: "row",
    alignItems: "center",
  },
  heroMetaText: {
    color: "rgba(255,255,255,0.85)",
    fontSize: 13,
    fontWeight: "600",
  },
  heroDot: {
    color: "rgba(255,255,255,0.4)",
    marginHorizontal: 8,
    fontSize: 10,
  },

  // Section
  sectionCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 22,
    padding: 20,
    marginHorizontal: 20,
    marginTop: 16,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: "#1D3557",
    marginBottom: 14,
  },

  // Info Table
  infoTable: {},
  infoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  infoLabel: {
    fontSize: 13,
    fontWeight: "700",
    color: "#64748B",
  },
  infoValue: {
    fontSize: 13,
    color: "#1D3557",
    fontWeight: "500",
    textAlign: "right",
    flex: 1,
    marginLeft: 16,
  },

  // Estoque
  estoqueRow: {
    flexDirection: "row",
    justifyContent: "space-around",
  },
  estoqueBadge: {
    alignItems: "center",
    borderWidth: 1.5,
    borderRadius: 16,
    paddingVertical: 10,
    paddingHorizontal: 12,
    minWidth: 80,
  },
  estoqueBadgeCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 6,
  },
  estoqueBadgeType: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "800",
  },
  estoqueBadgeLabel: {
    fontSize: 11,
    fontWeight: "700",
  },

  // Alert
  alertCard: {
    backgroundColor: "#FFF1F2",
    borderRadius: 16,
    padding: 16,
    marginHorizontal: 20,
    marginTop: 16,
    flexDirection: "row",
    alignItems: "center",
  },
  alertBadge: {
    backgroundColor: "#A72730",
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  alertBadgeText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "800",
  },
  alertText: {
    fontSize: 14,
    fontWeight: "700",
    color: "#A72730",
  },

  // CTA
  ctaButton: {
    backgroundColor: "#A72730",
    height: 52,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
    marginHorizontal: 20,
    marginTop: 24,
    shadowColor: "#A72730",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  ctaButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
  },
  buttonPressed: {
    opacity: 0.88,
    transform: [{ scale: 0.98 }],
  },
});
