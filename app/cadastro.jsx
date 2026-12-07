import React, { useState } from "react";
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
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useFeedback } from "../contexts/FeedbackContext";

const TOTAL_STEPS = 3;

export default function CadastroScreen() {
  const { mostrarFeedback } = useFeedback();
  const [currentStep] = useState(1);

  // Dados pessoais
  const [nomeCompleto, setNomeCompleto] = useState("");
  const [nomeSocial, setNomeSocial] = useState("");
  const [dataNascimento, setDataNascimento] = useState("");
  const [cpf, setCpf] = useState("");
  const [telefone, setTelefone] = useState("");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [confirmarSenha, setConfirmarSenha] = useState("");
  const [showSenha, setShowSenha] = useState(false);
  const [showConfirmarSenha, setShowConfirmarSenha] = useState(false);

  const handleContinuar = () => {
    if (!nomeCompleto.trim() || !dataNascimento.trim() || !cpf.trim() || !telefone.trim() || !email.trim() || !senha.trim()) {
      mostrarFeedback({
        tipo: "alerta",
        titulo: "Campos obrigatórios",
        mensagem: "Por favor, preencha todos os campos obrigatórios para continuar.",
        textoBotao: "Entendi",
      });
      return;
    }

    if (senha.length < 8) {
      mostrarFeedback({
        tipo: "alerta",
        titulo: "Senha curta",
        mensagem: "A senha deve conter no mínimo 8 caracteres.",
        textoBotao: "Entendi",
      });
      return;
    }

    if (senha !== confirmarSenha) {
      mostrarFeedback({
        tipo: "alerta",
        titulo: "Senhas divergentes",
        mensagem: "A confirmação de senha precisa ser igual à senha digitada.",
        textoBotao: "Entendi",
      });
      return;
    }

    // Converte DD/MM/AAAA para YYYY-MM-DD
    let dataIso = dataNascimento;
    const parts = dataNascimento.split("/");
    if (parts.length === 3 && parts[2].length === 4) {
      dataIso = `${parts[2]}-${parts[1]}-${parts[0]}`;
    }

    router.push({
      pathname: "/cadastroDoador",
      params: {
        nome_completo: nomeCompleto.trim(),
        nome_social: nomeSocial.trim(),
        data_nascimento: dataIso,
        cpf: cpf.trim(),
        telefone: telefone.trim(),
        email: email.trim(),
        senha: senha,
      },
    });
  };

  // ── Formatar CPF: 000.000.000-00 ──
  const formatCpf = (text) => {
    const digits = text.replace(/\D/g, "").slice(0, 11);
    let formatted = digits;
    if (digits.length > 9) {
      formatted = `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)}-${digits.slice(9)}`;
    } else if (digits.length > 6) {
      formatted = `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6)}`;
    } else if (digits.length > 3) {
      formatted = `${digits.slice(0, 3)}.${digits.slice(3)}`;
    }
    setCpf(formatted);
  };

  // ── Formatar Data: DD/MM/AAAA ──
  const formatData = (text) => {
    const digits = text.replace(/\D/g, "").slice(0, 8);
    let formatted = digits;
    if (digits.length > 4) {
      formatted = `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
    } else if (digits.length > 2) {
      formatted = `${digits.slice(0, 2)}/${digits.slice(2)}`;
    }
    setDataNascimento(formatted);
  };

  // ── Formatar Telefone: (00) 00000-0000 ──
  const formatTelefone = (text) => {
    const digits = text.replace(/\D/g, "").slice(0, 11);
    let formatted = digits;
    if (digits.length > 7) {
      formatted = `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
    } else if (digits.length > 2) {
      formatted = `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
    } else if (digits.length > 0) {
      formatted = `(${digits}`;
    }
    setTelefone(formatted);
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* ── Header com progresso ── */}
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <Text style={styles.stepLabel}>Dados Pessoais</Text>
          <Text style={styles.stepCounter}>Passo {currentStep} de {TOTAL_STEPS}</Text>
        </View>
        {/* Barra de progresso */}
        <View style={styles.progressTrack}>
          <View
            style={[
              styles.progressFill,
              { width: `${(currentStep / TOTAL_STEPS) * 100}%` },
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
          {/* ── Título da seção ── */}
          <Text style={styles.sectionTitle}>Sobre você</Text>

          {/* Nome completo */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Nome completo</Text>
            <TextInput
              style={styles.textInput}
              placeholder="Aluno Sptech"
              placeholderTextColor="#94A3B8"
              value={nomeCompleto}
              onChangeText={setNomeCompleto}
              autoCapitalize="words"
              accessibilityLabel="Nome completo"
            />
          </View>

          {/* Nome social */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Nome social</Text>
            <TextInput
              style={styles.textInput}
              placeholder="Como prefere ser chamado (opcional)"
              placeholderTextColor="#94A3B8"
              value={nomeSocial}
              onChangeText={setNomeSocial}
              autoCapitalize="words"
              accessibilityLabel="Nome social"
            />
          </View>

          {/* Data de nascimento */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Data de nascimento</Text>
            <TextInput
              style={styles.textInput}
              placeholder="DD/MM/AAAA"
              placeholderTextColor="#94A3B8"
              value={dataNascimento}
              onChangeText={formatData}
              keyboardType="numeric"
              maxLength={10}
              accessibilityLabel="Data de nascimento"
            />
          </View>

          {/* CPF + Telefone em linha */}
          <View style={styles.rowGroup}>
            <View style={[styles.inputGroup, styles.halfLeft]}>
              <Text style={styles.inputLabel}>CPF</Text>
              <TextInput
                style={styles.textInput}
                placeholder="000.000.000-00"
                placeholderTextColor="#94A3B8"
                value={cpf}
                onChangeText={formatCpf}
                keyboardType="numeric"
                maxLength={14}
                accessibilityLabel="CPF"
              />
            </View>
            <View style={[styles.inputGroup, styles.halfRight]}>
              <Text style={styles.inputLabel}>Telefone</Text>
              <TextInput
                style={styles.textInput}
                placeholder="(00) 00000-0000"
                placeholderTextColor="#94A3B8"
                value={telefone}
                onChangeText={formatTelefone}
                keyboardType="phone-pad"
                maxLength={15}
                accessibilityLabel="Telefone"
              />
            </View>
          </View>

          {/* E-mail */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>E-mail</Text>
            <TextInput
              style={styles.textInput}
              placeholder="aluno@sptech.school"
              placeholderTextColor="#94A3B8"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              accessibilityLabel="E-mail"
            />
          </View>

          {/* Senha */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Senha</Text>
            <View style={styles.passwordContainer}>
              <TextInput
                style={styles.passwordInput}
                placeholder="••••••••"
                placeholderTextColor="#94A3B8"
                value={senha}
                onChangeText={setSenha}
                secureTextEntry={!showSenha}
                autoCapitalize="none"
                autoCorrect={false}
                accessibilityLabel="Senha"
              />
              <Pressable
                hitSlop={12}
                style={styles.eyeButton}
                onPress={() => setShowSenha(!showSenha)}
                accessibilityLabel={showSenha ? "Ocultar senha" : "Mostrar senha"}
              >
                <MaterialCommunityIcons
                  name={showSenha ? "eye-outline" : "eye-off-outline"}
                  size={22}
                  color="#8E9DAE"
                />
              </Pressable>
            </View>
          </View>

          {/* Confirmar senha */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Confirmar senha</Text>
            <View style={styles.passwordContainer}>
              <TextInput
                style={styles.passwordInput}
                placeholder="••••••••"
                placeholderTextColor="#94A3B8"
                value={confirmarSenha}
                onChangeText={setConfirmarSenha}
                secureTextEntry={!showConfirmarSenha}
                autoCapitalize="none"
                autoCorrect={false}
                accessibilityLabel="Confirmar senha"
              />
              <Pressable
                hitSlop={12}
                style={styles.eyeButton}
                onPress={() => setShowConfirmarSenha(!showConfirmarSenha)}
                accessibilityLabel={showConfirmarSenha ? "Ocultar confirmação" : "Mostrar confirmação"}
              >
                <MaterialCommunityIcons
                  name={showConfirmarSenha ? "eye-outline" : "eye-off-outline"}
                  size={22}
                  color="#8E9DAE"
                />
              </Pressable>
            </View>
          </View>

          {/* ── Rodapé ── */}
          <View style={styles.footer}>
            {/* Botão Continuar */}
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

            {/* Link Voltar */}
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
    paddingBottom: 32,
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

  // CPF + Telefone em linha
  rowGroup: {
    flexDirection: "row",
    gap: 12,
  },
  halfLeft: {
    flex: 1,
  },
  halfRight: {
    flex: 1,
  },

  // Senha
  passwordContainer: {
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
  passwordInput: {
    flex: 1,
    fontSize: 15,
    color: "#1E293B",
  },
  eyeButton: {
    padding: 4,
    justifyContent: "center",
    alignItems: "center",
  },

  // ── Rodapé ──
  footer: {
    marginTop: 8,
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
