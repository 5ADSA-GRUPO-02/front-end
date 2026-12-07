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
  Image,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import SplashScreen from "../components/SplashScreen";
import OnboardingScreen from "../components/OnboardingScreen";
import StandardModal from "../components/StandardModal";
import api from "../services/api";
import { salvarToken, salvarUsuarioId } from "../services/doadorService";
import { useFeedback } from "../contexts/FeedbackContext";

export default function LoginScreen() {
  const { mostrarFeedback } = useFeedback();
  const [step, setStep] = useState("splash");
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const [modalVisible, setModalVisible] = useState(false);
  const [modalTitle, setModalTitle] = useState("");
  const [modalMessage, setModalMessage] = useState("");
  const [modalType, setModalType] = useState("error");

  if (step === "splash") {
    return <SplashScreen onFinish={() => setStep("onboarding")} />;
  }

  if (step === "onboarding") {
    return <OnboardingScreen onFinish={() => setStep("auth")} />;
  }

  const logar = async () => {
    if (!email.trim() || !password.trim()) {
      setModalTitle("Campos obrigatórios");
      setModalMessage("Por favor, preencha o e-mail e a senha para acessar sua conta.");
      setModalType("error");
      setModalVisible(true);
      return;
    }

    setLoading(true);
    try {
      const response = await api.post("/doador/login", {
        email: email.trim().toLowerCase(),
        senha: password,
      });

      if (response.status === 200 && response.data) {
        const { access_token, doador } = response.data;
        if (access_token) {
          await salvarToken(access_token);
        }
        if (doador?.id) {
          await salvarUsuarioId(doador.id);
        } else if (response.data.id) {
          await salvarUsuarioId(response.data.id);
        }
        router.replace("/tab");
      }
    } catch (error) {
      const status = error.response?.status;
      const detail = error.response?.data?.detail;
      const detailMessage = Array.isArray(detail)
        ? detail.map((item) => item.msg).filter(Boolean).join(" ")
        : detail;
      const msg =
        typeof detailMessage === "string"
          ? detailMessage
          : status === 401
          ? "E-mail ou senha incorretos."
          : error.message || "Não foi possível conectar com o servidor.";

      // console.error(`Erro no login (HTTP ${status || "sem resposta"}):`, msg);
      setModalTitle("Falha no login");
      setModalMessage(String(msg));
      setModalType("error");
      setModalVisible(true);
    } finally {
      setLoading(false);
    }
  };

  const googleLogin = () => {
    mostrarFeedback({
      tipo: "sucesso",
      titulo: "Google Login",
      mensagem: "Autenticação com Google conectando...",
      textoBotao: "OK",
      onConfirm: () => router.replace("/tab"),
    });
  };

  const esqueceuSenha = () => {
    mostrarFeedback({
      tipo: "alerta",
      titulo: "Recuperar Senha",
      mensagem: "Enviaremos um link de recuperação para seu e-mail cadastrado.",
      textoBotao: "Entendi",
    });
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
      <StatusBar barStyle="dark-content" backgroundColor="#F4F7FA" />

      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.keyboardAvoid}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* ── Cabeçalho ── */}
          <View style={styles.headerSection}>
            {/* Avatar circular placeholder (como na imagem de referência) */}
            <View style={styles.avatarPlaceholder} />

            <View style={styles.logoRow}>
              <Text style={styles.logoHemo}>Hemo</Text>
              <Text style={styles.logoConnect}>Connect</Text>
            </View>

            <Text style={styles.slogan}>
              Conectando corações, abastecendo vidas!
            </Text>
          </View>

          {/* ── Botão principal vermelho "Sou Doador" ── */}
          <Pressable
            style={({ pressed }) => [
              styles.btnDoador,
              pressed && styles.btnDoadorPressed,
            ]}
            // onPress={() => router.push("/cadastro")}
            accessibilityRole="button"
            accessibilityLabel="Sou Doador"
          >
            <Text style={styles.btnDoadorText}>Sou Doador</Text>
          </Pressable>

          {/* ── Formulário ── */}
          <View style={styles.formSection}>
            {/* E-mail */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>E-mail</Text>
              <TextInput
                style={styles.textInput}
                placeholder="aluno@sptech.school"
                placeholderTextColor="#94A3B8"
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                value={email}
                onChangeText={setEmail}
                accessibilityLabel="Campo de e-mail"
              />
            </View>

            {/* Senha */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Senha</Text>
              <View style={styles.passwordContainer}>
                <TextInput
                  style={styles.passwordInput}
                  placeholder="••••••••"
                  secureTextEntry={!showPassword}
                  placeholderTextColor="#94A3B8"
                  autoCapitalize="none"
                  autoCorrect={false}
                  value={password}
                  onChangeText={setPassword}
                  accessibilityLabel="Campo de senha"
                />
                <Pressable
                  hitSlop={12}
                  style={styles.eyeButton}
                  onPress={() => setShowPassword(!showPassword)}
                  accessibilityLabel={showPassword ? "Ocultar senha" : "Mostrar senha"}
                >
                  <MaterialCommunityIcons
                    name={showPassword ? "eye-outline" : "eye-off-outline"}
                    size={22}
                    color="#8E9DAE"
                  />
                </Pressable>
              </View>
            </View>

            {/* Esqueceu a senha */}
            <Pressable
              onPress={esqueceuSenha}
              style={styles.forgotPasswordButton}
              accessibilityRole="button"
            >
              <Text style={styles.forgotPasswordText}>Esqueceu a senha?</Text>
            </Pressable>

            {/* Botão Entrar */}
            <Pressable
              style={({ pressed }) => [
                styles.buttonPrimary,
                pressed && styles.buttonPressed,
                loading && styles.buttonDisabled,
              ]}
              onPress={logar}
              disabled={loading}
              accessibilityRole="button"
              accessibilityLabel="Entrar"
            >
              {loading ? (
                <ActivityIndicator color="#FFFFFF" size="small" />
              ) : (
                <Text style={styles.buttonPrimaryText}>Entrar</Text>
              )}
            </Pressable>

            {/* Botão Entrar com Google */}
            <Pressable
              style={({ pressed }) => [
                styles.buttonGoogle,
                pressed && styles.buttonGooglePressed,
              ]}
              onPress={googleLogin}
              accessibilityRole="button"
              accessibilityLabel="Entrar com Google"
            >
              <Image
                source={{
                  uri: "https://upload.wikimedia.org/wikipedia/commons/thumb/c/c1/Google_%22G%22_logo.svg/48px-Google_%22G%22_logo.svg.png",
                }}
                style={styles.googleIcon}
                resizeMode="contain"
              />
              <Text style={styles.buttonGoogleText}>Entrar com Google</Text>
            </Pressable>
          </View>

          {/* ── Rodapé ── */}
          <View style={styles.footerSection}>
            <Text style={styles.footerText}>Não tem uma conta? </Text>
            <Pressable onPress={() => router.push("/cadastro")} accessibilityRole="link">
              <Text style={styles.registerLink}>Criar conta</Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <StandardModal
        visible={modalVisible}
        title={modalTitle}
        message={modalMessage}
        type={modalType}
        onClose={() => setModalVisible(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#F4F7FA",
  },
  keyboardAvoid: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: 24,
    paddingBottom: 24,
  },

  // ── Cabeçalho ──
  headerSection: {
    alignItems: "center",
    marginBottom: 28,
  },
  avatarPlaceholder: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: "#E8D0D2",
    marginBottom: 20,
  },
  logoRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
  },
  logoHemo: {
    fontSize: 32,
    fontWeight: "800",
    color: "#A72730",
    letterSpacing: -0.5,
  },
  logoConnect: {
    fontSize: 32,
    fontWeight: "800",
    color: "#1D3557",
    letterSpacing: -0.5,
  },
  slogan: {
    fontSize: 14,
    fontWeight: "500",
    color: "#64748B",
    textAlign: "center",
  },

  // ── Botão Sou Doador ──
  btnDoador: {
    width: "100%",
    height: 52,
    backgroundColor: "#A72730",
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 28,
    shadowColor: "#A72730",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  btnDoadorPressed: {
    opacity: 0.88,
    transform: [{ scale: 0.98 }],
  },
  btnDoadorText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
  },

  // ── Formulário ──
  formSection: {
    width: "100%",
  },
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
  forgotPasswordButton: {
    alignSelf: "flex-end",
    marginTop: 4,
    marginBottom: 22,
  },
  forgotPasswordText: {
    fontSize: 13.5,
    fontWeight: "600",
    color: "#1D3557",
  },

  // ── Botão Entrar ──
  buttonPrimary: {
    width: "100%",
    height: 52,
    backgroundColor: "#1D3557",
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 12,
    shadowColor: "#1D3557",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 3,
  },
  buttonPrimaryText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
  },
  buttonPressed: {
    opacity: 0.88,
    transform: [{ scale: 0.99 }],
  },
  buttonDisabled: {
    opacity: 0.7,
  },

  // ── Botão Google ──
  buttonGoogle: {
    width: "100%",
    height: 52,
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#CBD5E1",
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1,
  },
  buttonGooglePressed: {
    backgroundColor: "#F8FAFC",
    transform: [{ scale: 0.99 }],
  },
  googleIcon: {
    width: 20,
    height: 20,
    marginRight: 10,
  },
  buttonGoogleText: {
    color: "#1D3557",
    fontSize: 15,
    fontWeight: "600",
  },

  // ── Rodapé ──
  footerSection: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginTop: 32,
    marginBottom: 8,
  },
  footerText: {
    fontSize: 14,
    color: "#64748B",
    fontWeight: "500",
  },
  registerLink: {
    fontSize: 14,
    color: "#A72730",
    fontWeight: "700",
  },
});
