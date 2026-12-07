import React, { useState, useRef } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  StatusBar,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router, useLocalSearchParams } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useFeedback } from "../contexts/FeedbackContext";

const TOTAL_STEPS = 3;
const CURRENT_STEP = 2;

const BLOOD_TYPES = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-", "N/A"];

export default function CadastroDoadorScreen() {
  const { mostrarFeedback } = useFeedback();
  const paramsPasso1 = useLocalSearchParams();

  // ── Saúde ──
  const [tipoSanguineo, setTipoSanguineo] = useState("");
  const [peso, setPeso] = useState("");
  const [altura, setAltura] = useState("");

  // ── Endereço ──
  const [cep, setCep] = useState("");
  const [loadingCep, setLoadingCep] = useState(false);
  const [rua, setRua] = useState("");
  const [numero, setNumero] = useState("");
  const [complemento, setComplemento] = useState("");
  const [bairro, setBairro] = useState("");
  const [cidade, setCidade] = useState("");
  const [estado, setEstado] = useState("");

  // Refs para navegação entre campos
  const numeroRef = useRef(null);
  const complementoRef = useRef(null);

  // ── Busca ViaCEP ──
  const buscarCep = async (cepRaw) => {
    const digits = cepRaw.replace(/\D/g, "");
    if (digits.length !== 8) return;

    setLoadingCep(true);
    try {
      const response = await fetch(`https://viacep.com.br/ws/${digits}/json/`);
      const data = await response.json();

      if (data.erro) {
        mostrarFeedback({
          tipo: "alerta",
          titulo: "CEP não encontrado",
          mensagem: "Verifique o CEP digitado e tente novamente.",
          textoBotao: "Entendi",
        });
        setRua("");
        setBairro("");
        setCidade("");
        setEstado("");
      } else {
        setRua(data.logradouro || "");
        setBairro(data.bairro || "");
        setCidade(data.localidade || "");
        setEstado(data.uf || "");
        // Foca no campo Número após preencher o endereço
        setTimeout(() => numeroRef.current?.focus(), 300);
      }
    } catch {
      mostrarFeedback({
        tipo: "erro",
        titulo: "Erro de conexão",
        mensagem: "Não foi possível buscar o CEP. Verifique sua conexão.",
        textoBotao: "Entendi",
      });
    } finally {
      setLoadingCep(false);
    }
  };

  // ── Formatadores ──
  const formatCep = (text) => {
    const digits = text.replace(/\D/g, "").slice(0, 8);
    const formatted = digits.length > 5
      ? `${digits.slice(0, 5)}-${digits.slice(5)}`
      : digits;
    setCep(formatted);
    if (digits.length === 8) buscarCep(digits);
  };

  const formatPeso = (text) => {
    const clean = text.replace(/[^0-9.]/g, "").replace(/(\..*)\./g, "$1");
    setPeso(clean);
  };

  const formatAltura = (text) => {
    const clean = text.replace(/[^0-9.]/g, "").replace(/(\..*)\./g, "$1");
    setAltura(clean);
  };

  const handleContinuar = () => {
    if (!tipoSanguineo) {
      mostrarFeedback({
        tipo: "alerta",
        titulo: "Tipo Sanguíneo",
        mensagem: "Por favor, selecione seu tipo sanguíneo.",
        textoBotao: "Entendi",
      });
      return;
    }

    if (!cep.trim()) {
      mostrarFeedback({
        tipo: "alerta",
        titulo: "CEP obrigatório",
        mensagem: "Por favor, informe seu CEP.",
        textoBotao: "Entendi",
      });
      return;
    }

    router.push({
      pathname: "/cadastroPreferencias",
      params: {
        ...paramsPasso1,
        tipo_sanguineo: tipoSanguineo,
        peso: peso ? String(peso) : "",
        altura: altura ? String(altura) : "",
        cep: cep.trim(),
        logradouro: rua.trim(),
        numero: numero.trim(),
        complemento: complemento.trim(),
        bairro: bairro.trim(),
        cidade: cidade.trim(),
        estado: estado.trim(),
      },
    });
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* ── Header com progresso ── */}
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <Text style={styles.stepLabel}>Saúde e Perfil</Text>
          <Text style={styles.stepCounter}>
            Passo {CURRENT_STEP} de {TOTAL_STEPS}
          </Text>
        </View>
        <View style={styles.progressTrack}>
          <View
            style={[
              styles.progressFill,
              { width: `${(CURRENT_STEP / TOTAL_STEPS) * 100}%` },
            ]}
          />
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
          <Text style={styles.sectionTitle}>Informações para seu perfil</Text>

          {/* ── Tipo Sanguíneo ── */}
          <View style={styles.blockGroup}>
            <Text style={styles.inputLabel}>Tipo Sanguíneo</Text>
            <View style={styles.bloodTypeGrid}>
              {BLOOD_TYPES.map((type) => {
                const isSelected = tipoSanguineo === type;
                return (
                  <Pressable
                    key={type}
                    style={[
                      styles.bloodTypeChip,
                      isSelected && styles.bloodTypeChipSelected,
                    ]}
                    onPress={() => setTipoSanguineo(type)}
                    accessibilityLabel={`Tipo sanguíneo ${type}`}
                    accessibilityRole="radio"
                  >
                    <Text
                      style={[
                        styles.bloodTypeText,
                        isSelected && styles.bloodTypeTextSelected,
                      ]}
                    >
                      {type}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* ── Peso e Altura ── */}
          <View style={styles.rowGroup}>
            <View style={[styles.inputGroup, styles.halfLeft]}>
              <Text style={styles.inputLabel}>Peso (kg)</Text>
              <TextInput
                style={styles.textInput}
                placeholder="Ex: 78"
                placeholderTextColor="#94A3B8"
                value={peso}
                onChangeText={formatPeso}
                keyboardType="decimal-pad"
                returnKeyType="next"
                accessibilityLabel="Peso em quilogramas"
              />
            </View>
            <View style={[styles.inputGroup, styles.halfRight]}>
              <Text style={styles.inputLabel}>Altura (m)</Text>
              <TextInput
                style={styles.textInput}
                placeholder="Ex: 1.78"
                placeholderTextColor="#94A3B8"
                value={altura}
                onChangeText={formatAltura}
                keyboardType="decimal-pad"
                returnKeyType="next"
                accessibilityLabel="Altura em metros"
              />
            </View>
          </View>

          {/* ── Divisor ── */}
          <View style={styles.divider}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerLabel}>Endereço</Text>
            <View style={styles.dividerLine} />
          </View>

          {/* ── CEP (campo principal com ViaCEP) ── */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>CEP</Text>
            <View style={styles.cepContainer}>
              <TextInput
                style={styles.cepInput}
                placeholder="00000-000"
                placeholderTextColor="#94A3B8"
                value={cep}
                onChangeText={formatCep}
                keyboardType="numeric"
                maxLength={9}
                returnKeyType="search"
                onSubmitEditing={() => buscarCep(cep)}
                accessibilityLabel="CEP"
              />
              {loadingCep ? (
                <ActivityIndicator
                  size="small"
                  color="#A72730"
                  style={styles.cepIcon}
                />
              ) : (
                <Pressable
                  style={styles.cepIcon}
                  onPress={() => buscarCep(cep)}
                  accessibilityLabel="Buscar CEP"
                >
                  <MaterialCommunityIcons
                    name="magnify"
                    size={20}
                    color={cep.replace(/\D/g, "").length === 8 ? "#A72730" : "#94A3B8"}
                  />
                </Pressable>
              )}
            </View>
            <Text style={styles.cepHint}>
              Digite o CEP para preencher o endereço automaticamente
            </Text>
          </View>

          {/* ── Rua ── */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Rua / Logradouro</Text>
            <TextInput
              style={styles.textInput}
              placeholder="Ex: Rua das Flores"
              placeholderTextColor="#94A3B8"
              value={rua}
              onChangeText={setRua}
              autoCapitalize="words"
              returnKeyType="next"
              accessibilityLabel="Rua ou logradouro"
            />
          </View>

          {/* ── Número + Complemento em linha ── */}
          <View style={styles.rowGroup}>
            <View style={[styles.inputGroup, styles.smallLeft]}>
              <Text style={styles.inputLabel}>Número</Text>
              <TextInput
                ref={numeroRef}
                style={styles.textInput}
                placeholder="Ex: 123"
                placeholderTextColor="#94A3B8"
                value={numero}
                onChangeText={setNumero}
                keyboardType="numeric"
                returnKeyType="next"
                onSubmitEditing={() => complementoRef.current?.focus()}
                accessibilityLabel="Número"
              />
            </View>
            <View style={[styles.inputGroup, styles.bigRight]}>
              <Text style={styles.inputLabel}>Complemento</Text>
              <TextInput
                ref={complementoRef}
                style={styles.textInput}
                placeholder="Apto, Bloco... (opcional)"
                placeholderTextColor="#94A3B8"
                value={complemento}
                onChangeText={setComplemento}
                autoCapitalize="words"
                returnKeyType="next"
                accessibilityLabel="Complemento"
              />
            </View>
          </View>

          {/* ── Bairro ── */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Bairro</Text>
            <TextInput
              style={styles.textInput}
              placeholder="Ex: Centro"
              placeholderTextColor="#94A3B8"
              value={bairro}
              onChangeText={setBairro}
              autoCapitalize="words"
              returnKeyType="next"
              accessibilityLabel="Bairro"
            />
          </View>

          {/* ── Cidade + Estado em linha ── */}
          <View style={styles.rowGroup}>
            <View style={[styles.inputGroup, styles.bigLeft]}>
              <Text style={styles.inputLabel}>Cidade</Text>
              <TextInput
                style={styles.textInput}
                placeholder="São Paulo"
                placeholderTextColor="#94A3B8"
                value={cidade}
                onChangeText={setCidade}
                autoCapitalize="words"
                returnKeyType="next"
                accessibilityLabel="Cidade"
              />
            </View>
            <View style={[styles.inputGroup, styles.smallRight]}>
              <Text style={styles.inputLabel}>UF</Text>
              <TextInput
                style={styles.textInput}
                placeholder="SP"
                placeholderTextColor="#94A3B8"
                value={estado}
                onChangeText={(t) => setEstado(t.toUpperCase().slice(0, 2))}
                autoCapitalize="characters"
                maxLength={2}
                returnKeyType="done"
                accessibilityLabel="UF - Estado"
              />
            </View>
          </View>

          {/* ── Info box ── */}
          <View style={styles.infoBox}>
            <MaterialCommunityIcons
              name="information-outline"
              size={18}
              color="#1D3557"
              style={styles.infoIcon}
            />
            <Text style={styles.infoText}>
              Essas informações ajudam o HemoConnect a encontrar necessidades
              compatíveis. A elegibilidade para doação será determinada pelo hemocentro.
            </Text>
          </View>

          {/* ── Rodapé ── */}
          <View style={styles.footer}>
            <Pressable
              style={({ pressed }) => [
                styles.buttonPrimary,
                pressed && styles.buttonPressed,
              ]}
              onPress={handleContinuar}
              accessibilityRole="button"
              accessibilityLabel="Continuar"
            >
              <Text style={styles.buttonPrimaryText}>Continuar</Text>
            </Pressable>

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
    fontSize: 22,
    fontWeight: "800",
    color: "#1D3557",
    letterSpacing: -0.3,
    marginBottom: 20,
  },

  // ── Tipo Sanguíneo ──
  blockGroup: {
    marginBottom: 18,
  },
  bloodTypeGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginTop: 8,
  },
  bloodTypeChip: {
    minWidth: 56,
    height: 44,
    paddingHorizontal: 14,
    borderRadius: 22,
    borderWidth: 1.5,
    borderColor: "#CBD5E1",
    backgroundColor: "#FFFFFF",
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 2,
    elevation: 1,
  },
  bloodTypeChipSelected: {
    backgroundColor: "#A72730",
    borderColor: "#A72730",
    shadowColor: "#A72730",
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 3,
  },
  bloodTypeText: {
    fontSize: 14,
    fontWeight: "700",
    color: "#1D3557",
  },
  bloodTypeTextSelected: {
    color: "#FFFFFF",
  },

  // ── Campos ──
  inputGroup: {
    marginBottom: 16,
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: "600",
    color: "#1E293B",
    marginBottom: 6,
  },
  textInput: {
    height: 52,
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    paddingHorizontal: 16,
    fontSize: 15,
    color: "#1E293B",
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 2,
    elevation: 1,
  },

  // ── CEP ──
  cepContainer: {
    height: 52,
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 2,
    elevation: 1,
  },
  cepInput: {
    flex: 1,
    fontSize: 15,
    color: "#1E293B",
  },
  cepIcon: {
    padding: 4,
    justifyContent: "center",
    alignItems: "center",
  },
  cepHint: {
    fontSize: 11.5,
    color: "#94A3B8",
    marginTop: 4,
    marginLeft: 2,
  },

  // ── Layout em linha ──
  rowGroup: {
    flexDirection: "row",
    gap: 12,
  },
  halfLeft: { flex: 1 },
  halfRight: { flex: 1 },
  smallLeft: { flex: 0.9 },
  bigRight: { flex: 1.5 },
  bigLeft: { flex: 1.6 },
  smallRight: { flex: 0.8 },

  // ── Divisor ──
  divider: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 18,
    gap: 10,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: "#E2E8F0",
  },
  dividerLabel: {
    fontSize: 12,
    fontWeight: "700",
    color: "#94A3B8",
    textTransform: "uppercase",
    letterSpacing: 1,
  },

  // ── Info box ──
  infoBox: {
    flexDirection: "row",
    backgroundColor: "#EBF3FA",
    borderRadius: 12,
    padding: 14,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: "#C8DFEE",
    gap: 10,
  },
  infoIcon: {
    marginTop: 1,
  },
  infoText: {
    flex: 1,
    fontSize: 12.5,
    color: "#1D3557",
    lineHeight: 18,
    fontWeight: "500",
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
