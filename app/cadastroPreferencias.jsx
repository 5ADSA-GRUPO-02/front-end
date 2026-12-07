import React, { useState } from "react";
import api from "../services/api";
import { salvarUsuarioId } from "../services/doadorService";
import StandardModal from "../components/StandardModal";
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  StatusBar,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Switch,
  Linking,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router, useLocalSearchParams } from "expo-router";
import { useFeedback } from "../contexts/FeedbackContext";

const TOTAL_STEPS = 3;
const CURRENT_STEP = 3;

// ── Linha de preferência com Switch ──
function PreferenceRow({ emoji, label, value, onValueChange }) {
  return (
    <View style={styles.prefRow}>
      <Text style={styles.prefEmoji}>{emoji}</Text>
      <Text style={styles.prefLabel}>{label}</Text>
      <Switch
        value={value}
        onValueChange={onValueChange}
        trackColor={{ false: "#CBD5E1", true: "#A72730" }}
        thumbColor="#FFFFFF"
        ios_backgroundColor="#CBD5E1"
        accessibilityLabel={label}
      />
    </View>
  );
}

// ── Checkbox de aceite ──
function CheckboxRow({ label, checked, onPress, onLinkPress, linkLabel }) {
  return (
    <Pressable
      style={styles.checkboxRow}
      onPress={onPress}
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      accessibilityLabel={label}
    >
      <View style={[styles.checkbox, checked && styles.checkboxChecked]}>
        {checked && (
          <Text style={styles.checkboxTick}>✓</Text>
        )}
      </View>
      <View style={styles.checkboxTextWrap}>
        <Text style={styles.checkboxLabel}>
          {label}{" "}
          {linkLabel && (
            <Text
              style={styles.checkboxLink}
              onPress={onLinkPress}
              accessibilityRole="link"
            >
              {linkLabel}
            </Text>
          )}
        </Text>
      </View>
    </Pressable>
  );
}

export default function CadastroPreferenciasScreen() {
  const { mostrarFeedback } = useFeedback();
  const params = useLocalSearchParams();

  // ── Notificações ──
  const [alertasNecessidade, setAlertasNecessidade] = useState(true);
  const [lembretesDoacao, setLembretesDoacao] = useState(true);
  const [campanhas, setCampanhas] = useState(true);

  // ── Termos ──
  const [aceitouTermos, setAceitouTermos] = useState(false);
  const [aceitouPrivacidade, setAceitouPrivacidade] = useState(false);

  const [modalVisible, setModalVisible] = useState(false);
  const [modalTitle, setModalTitle] = useState("");
  const [modalMessage, setModalMessage] = useState("");
  const [modalType, setModalType] = useState("success");

  const handleCriarConta = async () => {
    if (!aceitouTermos || !aceitouPrivacidade) {
      setModalTitle("Aceite necessário");
      setModalMessage("Para criar sua conta, você precisa aceitar os Termos de Uso e a Política de Privacidade.");
      setModalType("error");
      setModalVisible(true);
      return;
    }

    if (!params.cpf || !params.email) {
      setModalTitle("Dados incompletos");
      setModalMessage("Não encontramos seus dados pessoais. Por favor, volte e inicie o cadastro pelo primeiro passo.");
      setModalType("error");
      setModalVisible(true);
      return;
    }

    const payload = {
      nome_completo: params.nome_completo,
      nome_social: params.nome_social || null,
      data_nascimento: params.data_nascimento,
      cpf: params.cpf,
      telefone: params.telefone,
      email: params.email,
      senha: params.senha,
      tipo_sanguineo: params.tipo_sanguineo || "N/A",
      peso: params.peso ? parseFloat(params.peso) : null,
      altura: params.altura ? parseFloat(params.altura) : null,
      genero_biologico: params.genero_biologico || null,
      cep: params.cep || "",
      logradouro: params.logradouro || null,
      numero: params.numero || null,
      complemento: params.complemento || null,
      bairro: params.bairro || null,
      cidade: params.cidade || null,
      estado: params.estado || null,
      receber_alertas_sangue: alertasNecessidade,
      receber_lembretes: lembretesDoacao,
      receber_campanhas: campanhas,
      receber_conquistas: true,
      aceite_termos: aceitouTermos,
      aceite_privacidade: aceitouPrivacidade,
    };

    try {
      const response = await api.post('/doador/cadastro', payload);
      if (response.status === 201 || response.status === 200) {
        if (response.data?.id) {
          await salvarUsuarioId(response.data.id);
        }
        setModalTitle("Conta criada!");
        setModalMessage(`Bem-vindo ao HemoConnect, ${response.data.nome_completo}! Seu cadastro foi realizado com sucesso.`);
        setModalType("success");
        setModalVisible(true);
      } else {
        throw new Error(`Status inesperado: ${response.status}`);
      }
    } catch (error) {
     // console.error("Erro na requisição:", error);
      let msg = "Não foi possível conectar com o servidor.";
      const detail = error.response?.data?.detail;

      if (typeof detail === "string") {
        msg = detail;
      } else if (Array.isArray(detail)) {
        msg = detail.map((err) => `${err.loc?.[1] || "campo"}: ${err.msg}`).join("\n");
      } else if (error.message) {
        msg = error.message;
      }

      setModalTitle("Erro no cadastro");
      setModalMessage(String(msg));
      setModalType("error");
      setModalVisible(true);
    }
  };

  const abrirTermos = () => {
    Linking.openURL("https://hemoconnect.com/termos").catch(() =>
      mostrarFeedback({
        tipo: "erro",
        titulo: "Erro",
        mensagem: "Não foi possível abrir os Termos de Uso.",
        textoBotao: "Entendi",
      })
    );
  };

  const abrirPrivacidade = () => {
    Linking.openURL("https://hemoconnect.com/privacidade").catch(() =>
      mostrarFeedback({
        tipo: "erro",
        titulo: "Erro",
        mensagem: "Não foi possível abrir a Política de Privacidade.",
        textoBotao: "Entendi",
      })
    );
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* ── Header com progresso ── */}
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <Text style={styles.stepLabel}>Preferências</Text>
          <Text style={styles.stepCounter}>
            Passo {CURRENT_STEP} de {TOTAL_STEPS}
          </Text>
        </View>
        <View style={styles.progressTrack}>
          <View style={styles.progressFill} />
        </View>
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.flex}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* ── Título ── */}
          <Text style={styles.sectionTitle}>Quase pronto!</Text>

          {/* ── Bloco de notificações ── */}
          <View style={styles.prefCard}>
            <PreferenceRow
              emoji="🔔"
              label="Alertas de necessidade de sangue"
              value={alertasNecessidade}
              onValueChange={setAlertasNecessidade}
            />
            <View style={styles.prefDivider} />
            <PreferenceRow
              emoji="📅"
              label="Lembretes de doação"
              value={lembretesDoacao}
              onValueChange={setLembretesDoacao}
            />
            <View style={styles.prefDivider} />
            <PreferenceRow
              emoji="🖤"
              label="Campanhas"
              value={campanhas}
              onValueChange={setCampanhas}
            />
          </View>

          {/* Subtexto de notificações */}
          <Text style={styles.prefHint}>
            Alertas, Lembretes e Campanhas, serão utilizados para você receber
            notificações dos hemocentros.
          </Text>

          {/* ── Espaçador ── */}
          <View style={styles.spacer} />

          {/* ── Checkboxes de aceite ── */}
          <CheckboxRow
            label="Aceito os"
            linkLabel="Termos de Uso"
            checked={aceitouTermos}
            onPress={() => setAceitouTermos(!aceitouTermos)}
            onLinkPress={abrirTermos}
          />

          <CheckboxRow
            label="Li e aceito a"
            linkLabel="Política de Privacidade"
            checked={aceitouPrivacidade}
            onPress={() => setAceitouPrivacidade(!aceitouPrivacidade)}
            onLinkPress={abrirPrivacidade}
          />

          {/* ── Aviso legal ── */}
          <Text style={styles.legalText}>
            Ao clicar em "Criar minha conta", você declara estar ciente de que
            as informações de saúde preenchidas no HemoConnect não garantem a
            elegibilidade final, cabendo a análise técnica aos hemocentros
            oficiais.
          </Text>

          {/* ── Rodapé ── */}
          <View style={styles.footer}>
            <Pressable
              style={({ pressed }) => [
                styles.buttonPrimary,
                pressed && styles.buttonPressed,
                (!aceitouTermos || !aceitouPrivacidade) && styles.buttonDisabled,
              ]}
              onPress={handleCriarConta}
              accessibilityRole="button"
              accessibilityLabel="Criar minha conta"
            >
              <Text style={styles.buttonPrimaryText}>Criar minha conta</Text>
            </Pressable>
            <StandardModal
              visible={modalVisible}
              title={modalTitle}
              message={modalMessage}
              type={modalType}
              onClose={() => {
                setModalVisible(false);
                if (modalType === "success") {
                  router.replace("/tab");
                }
              }}
            />

            <Pressable
              onPress={() => router.back()}
              style={styles.linkButton}
              accessibilityRole="button"
              accessibilityLabel="Voltar"
            >
              <Text style={styles.linkText}>Voltar</Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  flex: {
    flex: 1,
  },

  // ── Header ──
  header: {
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  headerTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  stepLabel: {
    fontSize: 14,
    fontWeight: "700",
    color: "#A72730",
  },
  stepCounter: {
    fontSize: 13,
    fontWeight: "500",
    color: "#94A3B8",
  },
  progressTrack: {
    height: 4,
    backgroundColor: "#E2E8F0",
    borderRadius: 2,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    width: "100%",
    backgroundColor: "#A72730",
    borderRadius: 2,
  },

  // ── Conteúdo ──
  scrollContent: {
    paddingHorizontal: 24,
    paddingTop: 20,
    paddingBottom: 40,
    backgroundColor: "#F4F7FA",
    flexGrow: 1,
  },
  sectionTitle: {
    fontSize: 26,
    fontWeight: "800",
    color: "#1D3557",
    letterSpacing: -0.3,
    marginBottom: 24,
  },

  // ── Card de preferências ──
  prefCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  prefRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 16,
  },
  prefEmoji: {
    fontSize: 20,
    marginRight: 12,
    width: 28,
    textAlign: "center",
  },
  prefLabel: {
    flex: 1,
    fontSize: 14.5,
    fontWeight: "600",
    color: "#1E293B",
    lineHeight: 20,
  },
  prefDivider: {
    height: 1,
    backgroundColor: "#F1F5F9",
    marginLeft: 40,
  },
  prefHint: {
    fontSize: 12,
    color: "#94A3B8",
    lineHeight: 17,
    marginTop: 10,
    marginBottom: 8,
    paddingHorizontal: 2,
  },

  // ── Espaçador ──
  spacer: {
    height: 24,
  },

  // ── Checkboxes ──
  checkboxRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    padding: 16,
    marginBottom: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 2,
    elevation: 1,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: "#CBD5E1",
    backgroundColor: "#FFFFFF",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
    flexShrink: 0,
  },
  checkboxChecked: {
    backgroundColor: "#1D3557",
    borderColor: "#1D3557",
  },
  checkboxTick: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "800",
    lineHeight: 16,
  },
  checkboxTextWrap: {
    flex: 1,
  },
  checkboxLabel: {
    fontSize: 14,
    fontWeight: "500",
    color: "#1E293B",
    lineHeight: 20,
  },
  checkboxLink: {
    color: "#A72730",
    fontWeight: "700",
    textDecorationLine: "underline",
  },

  // ── Aviso legal ──
  legalText: {
    fontSize: 11.5,
    color: "#94A3B8",
    lineHeight: 17,
    marginTop: 10,
    marginBottom: 24,
    paddingHorizontal: 2,
  },

  // ── Rodapé ──
  footer: {
    marginTop: 4,
  },
  buttonPrimary: {
    width: "100%",
    height: 52,
    backgroundColor: "#1D3557",
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#1D3557",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 3,
    marginBottom: 4,
  },
  buttonDisabled: {
    backgroundColor: "#94A3B8",
    shadowOpacity: 0,
    elevation: 0,
  },
  buttonPressed: {
    opacity: 0.9,
    transform: [{ scale: 0.99 }],
  },
  buttonPrimaryText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
  },
  linkButton: {
    alignItems: "center",
    marginTop: 14,
    paddingVertical: 6,
  },
  linkText: {
    color: "#A72730",
    fontSize: 15,
    fontWeight: "700",
  },
});
