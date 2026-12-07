
import React, { useState, useRef, useEffect } from "react";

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
  Animated,
  Easing,
} from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";

import {
  enviarMensagemChat,
  transcreverAudio,
} from "../../services/iaService";

import {
  useAudioStream,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
} from "expo-audio";
import { useFeedback } from "../../contexts/FeedbackContext";


export default function ChatbotScreen() {
  const { mostrarFeedback } = useFeedback();
  const [mensagem, setMensagem] = useState("");
  const [carregando, setCarregando] = useState(false);
  const [gravando, setGravando] = useState(false);

  const scrollViewRef = useRef(null);
  const arquivoAudioRef = useRef(null);

  // Captura de áudio
  const { stream } = useAudioStream({
    sampleRate: 16000,
    channels: 1,
    encoding: "int16",
  });

  // Histórico inicial do chatbot
  const [mensagens, setMensagens] = useState([
    {
      id: 1,
      remetente: "bot",
      texto:
        "Olá! Sou o assistente do HemoIA. Como posso te apoiar hoje com suas dúvidas sobre doação de sangue e triagem?",
      hora: new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      }),
    },
  ]);

  // Animação pulsante do microfone
  const animacaoMicrofone = useRef(
    new Animated.Value(1)
  ).current;

  useEffect(() => {
    let animacao;

    if (gravando) {
      animacao = Animated.loop(
        Animated.sequence([
          Animated.timing(animacaoMicrofone, {
            toValue: 1.35,
            duration: 650,
            easing: Easing.out(Easing.ease),
            useNativeDriver: true,
          }),

          Animated.timing(animacaoMicrofone, {
            toValue: 1,
            duration: 650,
            easing: Easing.in(Easing.ease),
            useNativeDriver: true,
          }),
        ])
      );

      animacao.start();
    } else {
      animacaoMicrofone.setValue(1);
    }

    return () => {
      if (animacao) {
        animacao.stop();
      }
    };
  }, [gravando, animacaoMicrofone]);

  // Rola automaticamente até a última mensagem
  const rolarParaFim = () => {
    setTimeout(() => {
      scrollViewRef.current?.scrollToEnd({
        animated: true,
      });
    }, 100);
  };

  // Processa mensagens digitadas e transcrições de áudio
  const processarMensagemChat = async (textoFormatado) => {
    if (!textoFormatado || !textoFormatado.trim()) return;

    const horaAtual = new Date().toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });

    const novaMensagemUsuario = {
      id: Date.now(),
      remetente: "usuario",
      texto: textoFormatado.trim(),
      hora: horaAtual,
    };

    const novoHistorico = [
      ...mensagens,
      novaMensagemUsuario,
    ];

    setMensagens(novoHistorico);
    setCarregando(true);

    rolarParaFim();

    try {
      const historicoEnvio = novoHistorico
        .slice(-6)
        .map((m) => ({
          role:
            m.remetente === "bot"
              ? "assistant"
              : "user",
          content: m.texto,
        }));

      const data = await enviarMensagemChat(
        textoFormatado.trim(),
        historicoEnvio
      );

      const novaMensagemBot = {
        id: Date.now() + 1,
        remetente: "bot",
        texto:
          data.resposta ||
          "Desculpe, não consegui gerar uma resposta.",
        hora: new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
        provedor: data.provedor,
      };

      setMensagens((prev) => [
        ...prev,
        novaMensagemBot,
      ]);

    } catch (error) {
      setMensagens((prev) => [
        ...prev,
        {
          id: Date.now() + 1,
          remetente: "bot",
          texto:
            error.message ||
            "Não consegui processar sua dúvida no momento.",
          hora: new Date().toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          }),
        },
      ]);

    } finally {
      setCarregando(false);
      rolarParaFim();
    }
  };

  // Envio de mensagem digitada
  const handleEnviar = async () => {
    const textoFormatado = mensagem.trim();

    if (
      !textoFormatado ||
      carregando ||
      gravando
    ) {
      return;
    }

    setMensagem("");

    await processarMensagemChat(textoFormatado);
  };

  // Inicia ou encerra a gravação de áudio
  const handleMicrofone = async () => {
    if (carregando) return;

    // SEGUNDO TOQUE: encerra a gravação
    if (gravando) {
      setGravando(false);
      setCarregando(true);

      try {
        const resultadoAudio =
          await stream.stopFileRecordingAsync();

        stream.stop();

        arquivoAudioRef.current = null;

        if (!resultadoAudio?.uri) {
          throw new Error(
            "Não foi possível localizar o arquivo de áudio."
          );
        }

        console.log(
          "Arquivo WAV:",
          resultadoAudio.uri
        );

        console.log(
          "Duração:",
          resultadoAudio.duration
        );

        console.log(
          "Formato:",
          resultadoAudio.encoding
        );

        // Envia o áudio para o backend
        const resultado = await transcreverAudio(
          resultadoAudio.uri
        );

        const textoTranscrito =
          resultado.transcricao?.trim();

        if (!textoTranscrito) {
          throw new Error(
            "Nenhuma fala foi identificada no áudio."
          );
        }

        console.log(
          "Transcrição:",
          textoTranscrito
        );

        // Encaminha a transcrição ao chatbot
        await processarMensagemChat(
          textoTranscrito
        );

      } catch (error) {
  mostrarFeedback({
    tipo: "erro",
    titulo: "Falha na transcrição",
    mensagem: error.message,
    textoBotao: "Entendi",
  });

        mostrarFeedback({
          tipo: "erro",
          titulo: "Erro no áudio",
          mensagem:
            error.message ||
            "Não foi possível processar sua gravação.",
          textoBotao: "Entendi",
        });

        setCarregando(false);

        if (stream.isStreaming) {
          stream.stop();
        }

        arquivoAudioRef.current = null;
      }

      return;
    }

    // PRIMEIRO TOQUE: inicia a gravação
    try {
      const permissao =
        await requestRecordingPermissionsAsync();

      if (!permissao.granted) {
        mostrarFeedback({
          tipo: "alerta",
          titulo: "Permissão necessária",
          mensagem: "Permita o acesso ao microfone para utilizar a transcrição por voz.",
          textoBotao: "Entendi",
        });

        return;
      }

      await setAudioModeAsync({
        allowsRecording: true,
        playsInSilentMode: true,
      });

      await stream.start();

      const arquivo =
        await stream.startFileRecordingAsync({
          format: "wav",
        });

      arquivoAudioRef.current = arquivo.uri;

      setGravando(true);

      console.log(
        "Gravação iniciada:",
        arquivo.uri
      );

    } catch (error) {
      console.error(
        "Erro ao iniciar gravação:",
        error
      );

      mostrarFeedback({
        tipo: "erro",
        titulo: "Erro ao gravar",
        mensagem: "Não foi possível iniciar o microfone. Verifique as permissões.",
        textoBotao: "Entendi",
      });

      if (stream.isStreaming) {
        stream.stop();
      }

      arquivoAudioRef.current = null;
      setGravando(false);
    }
  };

  return (
    <SafeAreaView
      style={styles.container}
      edges={["top"]}
    >
      <StatusBar
        barStyle="dark-content"
        backgroundColor="#F4F7FA"
      />

      {/* CABEÇALHO */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Pressable
            style={styles.backButton}
            onPress={() => router.back()}
            hitSlop={8}
          >
            <Ionicons
              name="arrow-back"
              size={20}
              color="#1D3557"
            />
          </Pressable>

          <View>
            <Text style={styles.headerTitle}>
              HemoIA
            </Text>

            <Text style={styles.headerSubtitle}>
              Assistente Virtual Especialista
            </Text>
          </View>
        </View>

        <MaterialCommunityIcons
          name="robot-outline"
          size={24}
          color="#1D3557"
        />
      </View>

      {/* ÁREA DO CHAT */}
      <KeyboardAvoidingView
        style={styles.keyboardAvoid}
        behavior={
          Platform.OS === "ios"
            ? "padding"
            : "height"
        }
        keyboardVerticalOffset={0}
      >
        <ScrollView
          ref={scrollViewRef}
          style={styles.messagesScroll}
          contentContainerStyle={
            styles.messagesContainer
          }
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          onContentSizeChange={rolarParaFim}
        >
          {mensagens.map((msg) => {
            const isBot =
              msg.remetente === "bot";

            return (
              <View
                key={msg.id}
                style={[
                  styles.messageRow,
                  isBot
                    ? styles.rowBot
                    : styles.rowUser,
                ]}
              >
                {isBot && (
                  <View style={styles.botAvatar}>
                    <MaterialCommunityIcons
                      name="robot-outline"
                      size={17}
                      color="#FFFFFF"
                    />
                  </View>
                )}

                <View
                  style={[
                    styles.bubble,
                    isBot
                      ? styles.bubbleBot
                      : styles.bubbleUser,
                  ]}
                >
                  <Text
                    style={[
                      styles.messageText,
                      isBot
                        ? styles.textBot
                        : styles.textUser,
                    ]}
                  >
                    {msg.texto}
                  </Text>

                  <Text
                    style={[
                      styles.timestampText,
                      isBot
                        ? styles.timeBot
                        : styles.timeUser,
                    ]}
                  >
                    {msg.hora}
                  </Text>
                </View>
              </View>
            );
          })}

          {/* INDICADOR DE PROCESSAMENTO */}
          {carregando && (
            <View
              style={[
                styles.messageRow,
                styles.rowBot,
              ]}
            >
              <View style={styles.botAvatar}>
                <MaterialCommunityIcons
                  name="robot-outline"
                  size={17}
                  color="#FFFFFF"
                />
              </View>

              <View
                style={[
                  styles.bubble,
                  styles.bubbleBot,
                  styles.loadingBubble,
                ]}
              >
                <ActivityIndicator
                  size="small"
                  color="#FFFFFF"
                />

                <Text
                  style={[
                    styles.messageText,
                    styles.textBot,
                    { marginLeft: 8 },
                  ]}
                >
                  HemoIA está processando...
                </Text>
              </View>
            </View>
          )}
        </ScrollView>

        {/* ÁREA DE ENVIO */}
        <View style={styles.inputContainer}>
          {/* INDICADOR DE GRAVAÇÃO */}
          {gravando && (
            <View
              style={styles.recordingIndicator}
            >
              <View style={styles.recordingDot} />

              <Text style={styles.recordingText}>
                Gravando áudio... Toque para finalizar
              </Text>
            </View>
          )}

          <View style={styles.inputBar}>
            {/* CAMPO DE TEXTO */}
            <View style={styles.inputCapsule}>
              <TextInput
                style={styles.textInput}
                placeholder="Pergunte sobre doação, requisitos..."
                placeholderTextColor="#94A3B8"
                value={mensagem}
                onChangeText={setMensagem}
                onSubmitEditing={handleEnviar}
                returnKeyType="send"
                editable={!carregando && !gravando}
              />

              <Pressable
                onPress={handleEnviar}
                disabled={
                  !mensagem.trim() ||
                  carregando ||
                  gravando
                }
                hitSlop={8}
              >
                <Ionicons
                  name="paper-plane-outline"
                  size={20}
                  color={
                    mensagem.trim() &&
                    !carregando &&
                    !gravando
                      ? "#A72730"
                      : "#94A3B8"
                  }
                />
              </Pressable>
            </View>

            {/* BOTÃO DE MICROFONE */}
            <View style={styles.micWrapper}>
              {gravando && (
                <Animated.View
                  style={[
                    styles.micPulse,
                    {
                      transform: [
                        {
                          scale: animacaoMicrofone,
                        },
                      ],
                      opacity:
                        animacaoMicrofone.interpolate({
                          inputRange: [1, 1.35],
                          outputRange: [0.6, 0],
                        }),
                    },
                  ]}
                />
              )}

              <Pressable
                style={({ pressed }) => [
                  styles.micButton,
                  gravando &&
                    styles.micButtonRecording,
                  pressed && styles.buttonPressed,
                ]}
                onPress={handleMicrofone}
                disabled={carregando}
              >
                <Ionicons
                  name={
                    gravando ? "stop" : "mic"
                  }
                  size={22}
                  color="#FFFFFF"
                />
              </Pressable>
            </View>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

// ESTILOS
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F4F7FA",
  },

  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: "#E2E8F0",
    backgroundColor: "#F4F7FA",
  },

  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
  },

  backButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "#E2E8F0",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },

  headerTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: "#1D3557",
  },

  headerSubtitle: {
    fontSize: 11,
    color: "#64748B",
    fontWeight: "500",
  },

  keyboardAvoid: {
    flex: 1,
  },

  messagesScroll: {
    flex: 1,
  },

  messagesContainer: {
    paddingHorizontal: 16,
    paddingTop: 20,
    paddingBottom: 24,
    gap: 16,
  },

  messageRow: {
    flexDirection: "row",
    alignItems: "flex-end",
  },

  rowBot: {
    justifyContent: "flex-start",
  },

  rowUser: {
    justifyContent: "flex-end",
  },

  botAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#1D3557",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 8,
    marginBottom: 4,
  },

  bubble: {
    maxWidth: "76%",
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },

  bubbleBot: {
    backgroundColor: "#1D3557",
    borderTopLeftRadius: 4,
  },

  loadingBubble: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
  },

  bubbleUser: {
    backgroundColor: "#FFFFFF",
    borderTopRightRadius: 4,
    shadowColor: "#000000",
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },

  messageText: {
    fontSize: 13.5,
    lineHeight: 19,
  },

  textBot: {
    color: "#FFFFFF",
  },

  textUser: {
    color: "#1D3557",
  },

  timestampText: {
    fontSize: 10,
    marginTop: 4,
  },

  timeBot: {
    color: "#94A3B8",
  },

  timeUser: {
    color: "#94A3B8",
  },

  inputContainer: {
    backgroundColor: "#F4F7FA",
  },

  inputBar: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 10,
    backgroundColor: "#F4F7FA",
  },

  inputCapsule: {
    flex: 1,
    height: 48,
    backgroundColor: "#E6EDF4",
    borderRadius: 24,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
  },

  textInput: {
    flex: 1,
    fontSize: 14,
    color: "#1D3557",
    marginRight: 8,
  },

  micWrapper: {
    width: 48,
    height: 48,
    justifyContent: "center",
    alignItems: "center",
  },

  micButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "#A72730",
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#A72730",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },

  micButtonRecording: {
    backgroundColor: "#1D3557",
  },

  micPulse: {
    position: "absolute",
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "#A72730",
  },

  buttonPressed: {
    opacity: 0.88,
    transform: [{ scale: 0.98 }],
  },

  recordingIndicator: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 8,
    gap: 8,
  },

  recordingDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: "#A72730",
  },

  recordingText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#A72730",
  },
});
