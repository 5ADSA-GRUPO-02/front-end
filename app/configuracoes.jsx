import React, { useState } from "react";
import {
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Switch,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import StandardModal from "../components/StandardModal";
import { obterDoadorAtual, removerSessao } from "../services/doadorService";

const initialPreferences = {
  alertas: true,
  campanhas: true,
  lembretes: true,
  localizacao: false,
  dadosCompartilhados: false,
};

function Section({ title, children }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <View style={styles.optionsCard}>{children}</View>
    </View>
  );
}

function OptionRow({ label, onPress, value, onValueChange, destructive = false }) {
  return (
    <Pressable
      style={styles.optionRow}
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onValueChange ? "switch" : "button"}
      accessibilityLabel={label}
    >
      <Text style={[styles.optionLabel, destructive && styles.destructiveLabel]}>
        {label}
      </Text>
      {onValueChange ? (
        <Switch
          value={value}
          onValueChange={onValueChange}
          trackColor={{ false: "#CBD5E1", true: "#A72730" }}
          thumbColor="#FFFFFF"
        />
      ) : (
        <Ionicons name="chevron-forward" size={18} color="#94A3B8" />
      )}
    </Pressable>
  );
}

export default function ConfiguracoesScreen() {
  const router = useRouter();
  const [preferences, setPreferences] = useState(initialPreferences);
  const [modal, setModal] = useState({
    visible: false,
    title: "",
    message: "",
    type: "success",
    afterClose: null,
  });

  const mostrarModal = (title, message, type = "success", afterClose = null) => {
    setModal({ visible: true, title, message, type, afterClose });
  };

  const fecharModal = () => {
    const afterClose = modal.afterClose;
    setModal((current) => ({ ...current, visible: false, afterClose: null }));
    if (afterClose) afterClose();
  };

  const abrirDadosPessoais = async () => {
    const doador = await obterDoadorAtual();
    mostrarModal(
      "Dados pessoais",
      [
        `Nome: ${doador?.nome_completo || "Não informado"}`,
        `E-mail: ${doador?.email || "Não informado"}`,
        `Telefone: ${doador?.telefone || "Não informado"}`,
        `Tipo sanguíneo: ${doador?.tipo_sanguineo || "Não informado"}`,
      ].join("\n")
    );
  };

  const sair = async () => {
    await removerSessao();
    mostrarModal(
      "Sessão encerrada",
      "Você saiu da conta. Até a próxima!",
      "success",
      () => router.replace("/")
    );
  };

  const atualizarPreferencia = (nome, valor) => {
    setPreferences((current) => ({ ...current, [nome]: valor }));
  };

  return (
    <SafeAreaView style={styles.container} edges={["top", "bottom"]}>
      <StatusBar barStyle="dark-content" backgroundColor="#F4F7FA" />
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} hitSlop={10}>
            <Ionicons name="chevron-back" size={28} color="#1D3557" />
          </Pressable>
          <Text style={styles.title}>Configurações</Text>
          <View style={styles.headerSpacer} />
        </View>

        <Section title="MINHA CONTA">
          <OptionRow label="Dados pessoais" onPress={abrirDadosPessoais} />
          <OptionRow
            label="Alterar senha"
            onPress={() =>
              mostrarModal(
                "Alterar senha",
                "Essa opção estará disponível em uma próxima atualização."
              )
            }
          />
        </Section>

        <Section title="NOTIFICAÇÕES">
          <OptionRow
            label="Alertas críticos"
            value={preferences.alertas}
            onValueChange={(value) => atualizarPreferencia("alertas", value)}
          />
          <OptionRow
            label="Campanhas"
            value={preferences.campanhas}
            onValueChange={(value) => atualizarPreferencia("campanhas", value)}
          />
          <OptionRow
            label="Lembretes"
            value={preferences.lembretes}
            onValueChange={(value) => atualizarPreferencia("lembretes", value)}
          />
          <OptionRow
            label="Conquistas"
            onPress={() =>
              mostrarModal(
                "Conquistas",
                "Acompanhe suas conquistas e o impacto das suas doações no seu perfil."
              )
            }
          />
        </Section>

        <Section title="PRIVACIDADE">
          <OptionRow
            label="Localização"
            value={preferences.localizacao}
            onValueChange={(value) => atualizarPreferencia("localizacao", value)}
          />
          <OptionRow
            label="Dados compartilhados"
            value={preferences.dadosCompartilhados}
            onValueChange={(value) =>
              atualizarPreferencia("dadosCompartilhados", value)
            }
          />
        </Section>

        <Section title="APLICATIVO">
          <OptionRow
            label="Termos"
            onPress={() =>
              mostrarModal(
                "Termos de uso",
                "O HemoConnect conecta doadores e hemocentros. A elegibilidade final para a doação cabe à equipe técnica do hemocentro."
              )
            }
          />
          <OptionRow
            label="Política de privacidade"
            onPress={() =>
              mostrarModal(
                "Política de privacidade",
                "Seus dados são utilizados para identificar seu perfil, facilitar agendamentos e enviar comunicações que você autorizou."
              )
            }
          />
        </Section>

        <Pressable
          style={({ pressed }) => [styles.logoutButton, pressed && styles.pressed]}
          onPress={sair}
        >
          <Text style={styles.logoutText}>Sair</Text>
        </Pressable>
      </ScrollView>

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
  container: { flex: 1, backgroundColor: "#F4F7FA" },
  content: { paddingHorizontal: 26, paddingTop: 16, paddingBottom: 32 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 30,
  },
  title: { fontSize: 22, fontWeight: "800", color: "#1D3557" },
  headerSpacer: { width: 28 },
  section: { marginBottom: 18 },
  sectionTitle: {
    color: "#94A3B8",
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 0.3,
    marginBottom: 7,
  },
  optionsCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    overflow: "hidden",
  },
  optionRow: {
    minHeight: 50,
    paddingHorizontal: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottomWidth: 1,
    borderBottomColor: "#E2E8F0",
  },
  optionLabel: { color: "#1D3557", fontSize: 13, fontWeight: "600" },
  destructiveLabel: { color: "#A72730" },
  logoutButton: {
    height: 48,
    borderWidth: 1.5,
    borderColor: "#A72730",
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 2,
  },
  logoutText: { color: "#A72730", fontSize: 14, fontWeight: "800" },
  pressed: { opacity: 0.82 },
});
