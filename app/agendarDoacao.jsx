
import React, { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import {
  criarAgendamento,
  obterDoadorAtual,
  obterHemocentros,
} from "../services/doadorService";
import StandardModal from "../components/StandardModal";

const HORARIOS = ["08:00", "09:30", "11:00", "13:30", "15:00", "16:30"];

function formatarData(data) {
  return data
    .toLocaleDateString("pt-BR", {
      weekday: "short",
      day: "2-digit",
      month: "2-digit",
    })
    .replace(".", "");
}

function obterDatasDisponiveis() {
  const hoje = new Date();

  return Array.from({ length: 7 }, (_, index) => {
    const data = new Date(hoje);
    data.setDate(hoje.getDate() + index);
    return data;
  });
}

export default function AgendarDoacaoScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
console.log("PARÂMETROS RECEBIDOS NO AGENDAMENTO:", params);
  // Normaliza o parâmetro recebido pela navegação.
  const hemocentroId = Array.isArray(params.hemocentroId)
    ? params.hemocentroId[0]
    : params.hemocentroId;

  const datas = useMemo(obterDatasDisponiveis, []);

  const [hemocentros, setHemocentros] = useState([]);
  const [doador, setDoador] = useState(null);
  const [hemocentroSelecionado, setHemocentroSelecionado] = useState(null);
  const [dataSelecionada, setDataSelecionada] = useState(datas[0]);
  const [horarioSelecionado, setHorarioSelecionado] = useState(null);

  const [loading, setLoading] = useState(true);
  const [salvando, setSalvando] = useState(false);

  const [modal, setModal] = useState({
    visible: false,
    title: "",
    message: "",
    type: "success",
    afterClose: null,
  });

  // Define quais hemocentros serão apresentados na tela.
  // Quando vem do mapa, mostra somente o hemocentro selecionado.
  // Quando entra diretamente, mostra todos.
  const hemocentrosExibidos = useMemo(() => {
    if (hemocentroId) {
      return hemocentros.filter(
        (unidade) => String(unidade.id) === String(hemocentroId)
      );
    }

    return hemocentros;
  }, [hemocentros, hemocentroId]);

  const mostrarModal = (
    title,
    message,
    type = "error",
    afterClose = null
  ) => {
    setModal({
      visible: true,
      title,
      message,
      type,
      afterClose,
    });
  };

  const fecharModal = () => {
    const afterClose = modal.afterClose;

    setModal((current) => ({
      ...current,
      visible: false,
      afterClose: null,
    }));

    if (afterClose) {
      afterClose();
    }
  };



  // Carrega os dados do doador e os hemocentros.
  useEffect(() => {
    async function carregarDados() {
      try {
        setLoading(true);

        const [unidades, dadosDoador] = await Promise.all([
          obterHemocentros(),
          obterDoadorAtual(),
        ]);

        const listaUnidades = Array.isArray(unidades)
          ? unidades
          : [];

        // Atualiza os dados da tela
        setDoador(dadosDoador);
        setHemocentros(listaUnidades);

        // ==========================================
        // DEBUG: VERIFICAR HEMOCENTRO RECEBIDO
        // ==========================================

        console.log("ID RECEBIDO:", hemocentroId);

        console.log(
          "HEMOCENTROS DISPONÍVEIS:",
          listaUnidades.map((u) => ({
            id: u.id,
            nome: u.nome,
          }))
        );

        const unidadeEncontrada = listaUnidades.find(
          (u) => String(u.id) === String(hemocentroId)
        );

        console.log(
          "HEMOCENTRO ENCONTRADO:",
          unidadeEncontrada
        );

        // ==========================================
        // SELECIONAR HEMOCENTRO
        // ==========================================

        if (hemocentroId) {
          setHemocentroSelecionado(unidadeEncontrada || null);
        } else {
          setHemocentroSelecionado(listaUnidades[0] || null);
        }

      } catch (error) {
        console.error(
          "Erro ao carregar dados do agendamento:",
          error
        );

        mostrarModal(
          "Erro",
          "Não foi possível carregar os locais de doação."
        );
      } finally {
        setLoading(false);
      }
    }

    carregarDados();
  }, [hemocentroId]);


  // Confirma o agendamento.
  const confirmarAgendamento = async () => {
    if (!doador?.id) {
      mostrarModal(
        "Sessão não encontrada",
        "Entre novamente para realizar um agendamento."
      );
      return;
    }

    if (!hemocentroSelecionado) {
      mostrarModal(
        "Hemocentro não selecionado",
        "Selecione um hemocentro válido para continuar."
      );
      return;
    }

    if (!dataSelecionada || !horarioSelecionado) {
      mostrarModal(
        "Dados incompletos",
        "Escolha a data e o horário da sua doação."
      );
      return;
    }

    const dataHora = new Date(dataSelecionada);
    const [hora, minuto] = horarioSelecionado.split(":");

    dataHora.setHours(
      Number(hora),
      Number(minuto),
      0,
      0
    );

    try {
      setSalvando(true);

      await criarAgendamento({
        usuario_id: doador.id,
        hemocentro_id: hemocentroSelecionado.id,
        data_hora: dataHora.toISOString(),
      });

      mostrarModal(
        "Agendamento confirmado",
        `Sua doação foi agendada para ${dataHora.toLocaleDateString(
          "pt-BR"
        )} às ${horarioSelecionado}.`,
        "success",
        () => router.replace("/tab")
      );
    } catch (error) {
      const detail = error.response?.data?.detail;

      mostrarModal(
        "Não foi possível agendar",
        typeof detail === "string"
          ? detail
          : "Tente novamente em alguns instantes."
      );
    } finally {
      setSalvando(false);
    }
  };

  if (loading) {
    return (
      <SafeAreaView
        style={styles.container}
        edges={["top"]}
      >
        <ActivityIndicator
          size="large"
          color="#A72730"
          style={styles.loader}
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      style={styles.container}
      edges={["top", "bottom"]}
    >
      <StatusBar
        barStyle="dark-content"
        backgroundColor="#F4F7FA"
      />

      {/* Cabeçalho */}
      <View style={styles.header}>
        <Pressable
          onPress={() => router.back()}
          hitSlop={10}
        >
          <Ionicons
            name="chevron-back"
            size={28}
            color="#1D3557"
          />
        </Pressable>

        <Text style={styles.headerTitle}>
          Agendar doação
        </Text>

        <View style={styles.headerSpacer} />
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.title}>
          Escolha como participar
        </Text>

        <Text style={styles.subtitle}>
          Selecione o hemocentro, a melhor data e um horário disponível.
        </Text>

        {/* Local de doação */}
        <Text style={styles.sectionTitle}>
          Local de doação
        </Text>

        {hemocentros.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyText}>
              Nenhum hemocentro disponível.
            </Text>
          </View>
        ) : hemocentroId && !hemocentroSelecionado ? (
          <View style={styles.emptyCard}>
            <Ionicons
              name="alert-circle-outline"
              size={24}
              color="#A72730"
            />

            <Text style={styles.emptyText}>
              Não foi possível localizar o hemocentro selecionado.
              Volte ao mapa e selecione outra unidade.
            </Text>
          </View>
        ) : (
          hemocentrosExibidos.map((hemocentro) => {
            const selecionado =
              String(hemocentroSelecionado?.id) ===
              String(hemocentro.id);

            return (
              <Pressable
                key={hemocentro.id}
                style={[
                  styles.locationCard,
                  selecionado && styles.selectedCard,
                ]}
                onPress={() => {
                  // Quando o hemocentro veio do mapa,
                  // não permite alterar a seleção.
                  if (!hemocentroId) {
                    setHemocentroSelecionado(hemocentro);
                  }
                }}
              >
                <View style={styles.locationIcon}>
                  <MaterialCommunityIcons
                    name="hospital-building"
                    size={23}
                    color="#A72730"
                  />
                </View>

                <View style={styles.locationInfo}>
                  <Text style={styles.locationName}>
                    {hemocentro.nome}
                  </Text>

                  <Text style={styles.locationAddress}>
                    {[
                      hemocentro.endereco,
                      hemocentro.bairro,
                      hemocentro.cidade,
                    ]
                      .filter(Boolean)
                      .join(", ") || "Endereço não informado"}
                  </Text>

                  {hemocentroId && (
                    <Text style={styles.selectedLabel}>
                      Hemocentro selecionado pelo mapa
                    </Text>
                  )}
                </View>

                <Ionicons
                  name={
                    selecionado
                      ? "checkmark-circle"
                      : "radio-button-off"
                  }
                  size={23}
                  color={
                    selecionado
                      ? "#16A34A"
                      : "#94A3B8"
                  }
                />
              </Pressable>
            );
          })
        )}

        {/* Data */}
        <Text style={styles.sectionTitle}>
          Data
        </Text>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
        >
          {datas.map((data) => {
            const selecionada =
              data.toDateString() ===
              dataSelecionada.toDateString();

            return (
              <Pressable
                key={data.toISOString()}
                style={[
                  styles.dateCard,
                  selecionada && styles.dateCardSelected,
                ]}
                onPress={() => {
                  setDataSelecionada(data);
                  setHorarioSelecionado(null);
                }}
              >
                <Text
                  style={[
                    styles.dateText,
                    selecionada && styles.selectedText,
                  ]}
                >
                  {formatarData(data)}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Horários */}
        <Text style={styles.sectionTitle}>
          Horário
        </Text>

        <View style={styles.timesGrid}>
          {HORARIOS.map((horario) => {
            const selecionado =
              horario === horarioSelecionado;

            return (
              <Pressable
                key={horario}
                style={[
                  styles.timeCard,
                  selecionado && styles.timeCardSelected,
                ]}
                onPress={() =>
                  setHorarioSelecionado(horario)
                }
              >
                <Text
                  style={[
                    styles.timeText,
                    selecionado && styles.selectedText,
                  ]}
                >
                  {horario}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Confirmação */}
        <Pressable
          style={({ pressed }) => [
            styles.confirmButton,
            pressed && styles.pressed,
            (salvando ||
              !hemocentroSelecionado ||
              (hemocentroId && !hemocentrosExibidos.length)) &&
              styles.disabledButton,
          ]}
          onPress={confirmarAgendamento}
          disabled={
            salvando ||
            !hemocentroSelecionado ||
            (hemocentroId && !hemocentrosExibidos.length)
          }
        >
          {salvando ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.confirmText}>
              Confirmar agendamento
            </Text>
          )}
        </Pressable>
      </ScrollView>

      {/* Modal */}
      <StandardModal
        visible={modal.visible}
        title={modal.title}
        message={modal.message}
        type={modal.type}
        onClose={fecharModal}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F4F7FA",
  },

  loader: {
    flex: 1,
  },

  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 14,
    backgroundColor: "#FFFFFF",
  },

  headerTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: "#1D3557",
  },

  headerSpacer: {
    width: 28,
  },

  content: {
    padding: 20,
    paddingBottom: 36,
  },

  title: {
    fontSize: 24,
    fontWeight: "800",
    color: "#1D3557",
  },

  subtitle: {
    color: "#64748B",
    fontSize: 14,
    lineHeight: 20,
    marginTop: 6,
    marginBottom: 24,
  },

  sectionTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: "#1D3557",
    marginTop: 18,
    marginBottom: 10,
  },

  locationCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    padding: 14,
    marginBottom: 10,
  },

  selectedCard: {
    borderColor: "#A72730",
    backgroundColor: "#FFF7F7",
  },

  locationIcon: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "#FFF1F2",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },

  locationInfo: {
    flex: 1,
  },

  locationName: {
    color: "#1D3557",
    fontWeight: "700",
    fontSize: 14,
  },

  locationAddress: {
    color: "#64748B",
    fontSize: 12,
    marginTop: 3,
  },

  selectedLabel: {
    color: "#16A34A",
    fontSize: 11,
    fontWeight: "700",
    marginTop: 5,
  },

  emptyCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 18,
    alignItems: "center",
    gap: 8,
  },

  emptyText: {
    color: "#64748B",
    textAlign: "center",
    lineHeight: 19,
  },

  dateCard: {
    minWidth: 78,
    paddingVertical: 13,
    paddingHorizontal: 10,
    borderRadius: 12,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    marginRight: 8,
    alignItems: "center",
  },

  dateCardSelected: {
    backgroundColor: "#A72730",
    borderColor: "#A72730",
  },

  dateText: {
    color: "#1D3557",
    fontWeight: "700",
    textTransform: "capitalize",
  },

  selectedText: {
    color: "#FFFFFF",
  },

  timesGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },

  timeCard: {
    width: "30%",
    paddingVertical: 13,
    borderRadius: 12,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    alignItems: "center",
  },

  timeCardSelected: {
    backgroundColor: "#A72730",
    borderColor: "#A72730",
  },

  timeText: {
    color: "#1D3557",
    fontWeight: "700",
  },

  confirmButton: {
    height: 52,
    borderRadius: 15,
    backgroundColor: "#A72730",
    justifyContent: "center",
    alignItems: "center",
    marginTop: 30,
  },

  confirmText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "800",
  },

  disabledButton: {
    opacity: 0.5,
  },

  pressed: {
    opacity: 0.85,
  },
});
