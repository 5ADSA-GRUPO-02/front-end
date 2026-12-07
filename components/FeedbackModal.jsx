
import React from "react";
import {
  View,
  Text,
  StyleSheet,
  Modal,
  Pressable,
} from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";

export default function FeedbackModal({
  visible = false,
  tipo = "sucesso",
  titulo = "Ação concluída!",
  mensagem = "",
  textoBotao = "Concluir",
  onConfirm = () => {},
  onRequestClose,
}) {
  const configuracaoTipo = {
    sucesso: {
      icone: "check-circle-outline",
      corIcone: "#10B981",
      corFundoIcone: "#E6F7F2",
      corBotao: "#1D3557",
    },
    alerta: {
      icone: "alert-outline",
      corIcone: "#A72730",
      corFundoIcone: "#FCECEF",
      corBotao: "#A72730",
    },
    radar: {
      icone: "broadcast",
      corIcone: "#A72730",
      corFundoIcone: "#FCECEF",
      corBotao: "#A72730",
    },
    erro: {
      icone: "close-circle-outline",
      corIcone: "#EF4444",
      corFundoIcone: "#FEE2E2",
      corBotao: "#1D3557",
    },
  };

  const estiloAtual =
    configuracaoTipo[tipo] || configuracaoTipo.sucesso;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onRequestClose || onConfirm}
    >
      <View style={styles.overlay}>
        <View style={styles.modalCard}>
          <View
            style={[
              styles.iconCircle,
              { backgroundColor: estiloAtual.corFundoIcone },
            ]}
          >
            <MaterialCommunityIcons
              name={estiloAtual.icone}
              size={46}
              color={estiloAtual.corIcone}
            />
          </View>

          <Text style={styles.title}>{titulo}</Text>

          <Text style={styles.message}>{mensagem}</Text>

          <Pressable
            style={({ pressed }) => [
              styles.confirmButton,
              { backgroundColor: estiloAtual.corBotao },
              pressed && styles.buttonPressed,
            ]}
            onPress={onConfirm}
            accessibilityRole="button"
            accessibilityLabel={textoBotao}
          >
            <Text style={styles.confirmButtonText}>
              {textoBotao}
            </Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.6)",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 24,
  },

  modalCard: {
    width: "100%",
    maxWidth: 400,
    backgroundColor: "#FFFFFF",
    borderRadius: 24,
    paddingVertical: 30,
    paddingHorizontal: 24,
    alignItems: "center",
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 8,
  },

  iconCircle: {
    width: 84,
    height: 84,
    borderRadius: 42,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 20,
  },

  title: {
    fontSize: 21,
    fontWeight: "800",
    color: "#1D3557",
    textAlign: "center",
    marginBottom: 10,
    letterSpacing: -0.3,
  },

  message: {
    fontSize: 14.5,
    color: "#64748B",
    textAlign: "center",
    lineHeight: 22,
    marginBottom: 26,
    paddingHorizontal: 8,
  },

  confirmButton: {
    width: "100%",
    height: 52,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.12,
    shadowRadius: 5,
    elevation: 2,
  },

  confirmButtonText: {
    fontSize: 16,
    fontWeight: "700",
    color: "#FFFFFF",
  },

  buttonPressed: {
    opacity: 0.88,
    transform: [{ scale: 0.99 }],
  },
});
