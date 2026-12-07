
import React, { useState, useRef, useEffect, useMemo } from "react";

import {
   StyleSheet,
  Text,
  View,
  Pressable,
  StatusBar,
  LogBox,
  Modal,
  ActivityIndicator,
  ScrollView,
  TextInput,
} from "react-native";

import { CameraView, useCameraPermissions } from "expo-camera";
import { SafeAreaView } from "react-native-safe-area-context";
import { useIsFocused } from "expo-router";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";

import { enviarComprovanteOCR } from "../../services/iaService";

import {
  registrarDoacao,
  obterHemocentros,
} from "../../services/doadorService";
import { useFeedback } from "../../contexts/FeedbackContext";

LogBox.ignoreLogs([
  "The <CameraView> component does not support children",
]);

export default function CameraScreen() {
  const { mostrarFeedback } = useFeedback();
  const [permission, requestPermission] = useCameraPermissions();

  const [facing, setFacing] = useState("back");
  const [torch, setTorch] = useState(false);
  const [scanned, setScanned] = useState(false);

  const [modo, setModo] = useState("ocr");
  const [buscaHemocentro, setBuscaHemocentro] = useState("");

  const [processandoOcr, setProcessandoOcr] = useState(false);
  const [resultadoOcr, setResultadoOcr] = useState(null);

  const [hemocentros, setHemocentros] = useState([]);
  const [hemocentroSelecionado, setHemocentroSelecionado] =
    useState(null);

  const [carregandoHemocentros, setCarregandoHemocentros] =
    useState(false);

  const [salvandoDoacao, setSalvandoDoacao] = useState(false);

  const cameraRef = useRef(null);
  const isFocused = useIsFocused();

  // ==========================================
  // CARREGAR HEMOCENTROS
  // ==========================================

  // Remove acentos, normaliza espaços e deixa tudo minúsculo.
const normalizarTexto = (texto) => {
  return String(texto || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/\s+/g, " ");
};

// Filtra os hemocentros usando o nome identificado pelo OCR
// ou o texto digitado manualmente pelo usuário.
const hemocentrosFiltrados = useMemo(() => {
  const termo = normalizarTexto(buscaHemocentro);

  if (!termo) {
    return hemocentros;
  }

  return hemocentros.filter((item) => {
    const nome = normalizarTexto(item.nome);

    return nome.includes(termo) || termo.includes(nome);
  });
}, [hemocentros, buscaHemocentro]);

  useEffect(() => {
    async function carregarHemocentros() {
      try {
        setCarregandoHemocentros(true);

        const dados = await obterHemocentros();

        setHemocentros(Array.isArray(dados) ? dados : []);
      } catch (error) {
        console.error("Erro ao carregar hemocentros:", error);

        mostrarFeedback({
          tipo: "erro",
          titulo: "Erro",
          mensagem: "Não foi possível carregar os hemocentros.",
          textoBotao: "Entendi",
        });
      } finally {
        setCarregandoHemocentros(false);
      }
    }

    carregarHemocentros();
  }, []);

  // ==========================================
  // REGISTRAR DOAÇÃO NO BANCO
  // ==========================================

  async function salvarDoacaoOCR() {
    if (salvandoDoacao) return;

    try {
      if (!resultadoOcr?.dados) {
        mostrarFeedback({
          tipo: "alerta",
          titulo: "Atenção",
          mensagem: "Nenhum comprovante foi processado.",
          textoBotao: "Entendi",
        });
        return;
      }

      const dadosOCR = resultadoOcr.dados;

      if (!dadosOCR.comprovante_valido) {
        mostrarFeedback({
          tipo: "alerta",
          titulo: "Revisão necessária",
          mensagem: "O comprovante não foi identificado como válido. Verifique as informações antes de continuar.",
          textoBotao: "Entendi",
        });
        return;
      }

      if (!hemocentroSelecionado) {
        mostrarFeedback({
          tipo: "alerta",
          titulo: "Atenção",
          mensagem: "Selecione o hemocentro da doação.",
          textoBotao: "Entendi",
        });
        return;
      }

      if (!dadosOCR.data_doacao) {
        mostrarFeedback({
          tipo: "alerta",
          titulo: "Data não identificada",
          mensagem: "Não foi possível identificar a data da doação.",
          textoBotao: "Entendi",
        });
        return;
      }

      // O backend espera AAAA-MM-DD.
      const dataDoacao = String(dadosOCR.data_doacao).trim();

      const formatoISO = /^\d{4}-\d{2}-\d{2}$/;

      if (!formatoISO.test(dataDoacao)) {
        mostrarFeedback({
          tipo: "alerta",
          titulo: "Data inválida",
          mensagem: "A data extraída pelo OCR precisa estar no formato AAAA-MM-DD. Verifique o comprovante.",
          textoBotao: "Entendi",
        });
        return;
      }

      // Confere se a data realmente existe.
      const [ano, mes, dia] = dataDoacao.split("-").map(Number);

      const dataValidada = new Date(ano, mes - 1, dia);

      if (
        dataValidada.getFullYear() !== ano ||
        dataValidada.getMonth() !== mes - 1 ||
        dataValidada.getDate() !== dia
      ) {
        mostrarFeedback({
          tipo: "alerta",
          titulo: "Data inválida",
          mensagem: "A data identificada no comprovante não é válida.",
          textoBotao: "Entendi",
        });
        return;
      }

      setSalvandoDoacao(true);

      const payload = {
        hemocentro_id: Number(hemocentroSelecionado),
        data_doacao: dataDoacao,
        quantidade_ml: 450,
      };

      console.log("Enviando registro de doação:", payload);

      const resposta = await registrarDoacao(payload);

      console.log("Doação registrada:", resposta);

      mostrarFeedback({
        tipo: "sucesso",
        titulo: "Registro realizado!",
        mensagem: `Sua doação foi enviada para validação.\n\nStatus: ${resposta.status}`,
        textoBotao: "OK",
        onConfirm: () => {
          setResultadoOcr(null);
          setHemocentroSelecionado(null);
        },
      });
    } catch (error) {
      console.error("Erro ao salvar doação:", error);

      mostrarFeedback({
        tipo: "erro",
        titulo: "Erro ao registrar",
        mensagem:
          error.message ||
          "Não foi possível registrar sua doação.",
        textoBotao: "Entendi",
      });
    } finally {
      setSalvandoDoacao(false);
    }
  }

  // ==========================================
  // PERMISSÕES DA CÂMERA
  // ==========================================

  if (!permission) {
    return (
      <View style={styles.centerContainer}>
        <StatusBar
          barStyle="dark-content"
          backgroundColor="#F4F7FA"
        />

        <Text style={styles.loadingText}>
          Carregando câmera...
        </Text>
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <SafeAreaView style={styles.permissionContainer}>
        <StatusBar
          barStyle="dark-content"
          backgroundColor="#F4F7FA"
        />

        <View style={styles.permissionContent}>
          <View style={styles.iconCircle}>
            <MaterialCommunityIcons
              name="camera-outline"
              size={48}
              color="#A72730"
            />
          </View>

          <Text style={styles.permissionTitle}>
            Permissão da Câmera
          </Text>

          <Text style={styles.permissionDescription}>
            Precisamos de acesso à câmera para escanear
            comprovantes de doação via IA (OCR)
          </Text>

          <Pressable
            style={({ pressed }) => [
              styles.permissionButton,
              pressed && styles.buttonPressed,
            ]}
            onPress={requestPermission}
          >
            <Text style={styles.permissionButtonText}>
              Permitir Acesso à Câmera
            </Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  if (!isFocused) {
    return <View style={styles.container} />;
  }

  
  // ==========================================
  // CONTROLES DA CÂMERA
  // ==========================================

  const toggleFacing = () => {
    setFacing((prev) =>
      prev === "back" ? "front" : "back"
    );
  };

  const toggleTorch = () => {
    setTorch((prev) => !prev);
  };

  // ==========================================
  // CAPTURAR E PROCESSAR OCR
  // ==========================================

  const capturarComprovante = async () => {
    if (!cameraRef.current || processandoOcr) return;

    try {
      setProcessandoOcr(true);

      const foto = await cameraRef.current.takePictureAsync({
        quality: 0.8,
      });

      if (!foto?.uri) {
        throw new Error(
          "Não foi possível capturar a imagem da câmera."
        );
      }
        const resultado = await enviarComprovanteOCR(foto.uri);

        console.log("Resultado OCR:", resultado);

        const nomeHemocentroOCR =
          resultado?.dados?.hemocentro || "";

        setHemocentroSelecionado(null);

        // Preenche a busca com o nome identificado pela IA.
        setBuscaHemocentro(nomeHemocentroOCR);

        setResultadoOcr(resultado);
    } catch (error) {
      console.error("Erro no OCR:", error);

      mostrarFeedback({
        tipo: "erro",
        titulo: "Erro na Análise",
        mensagem:
          error.message ||
          "Falha ao analisar o comprovante com IA.",
        textoBotao: "Entendi",
      });
    } finally {
      setProcessandoOcr(false);
    }
  };

  // ==========================================
  // INTERFACE
  // ==========================================

  return (
    <View style={styles.container}>
      <StatusBar
        barStyle="light-content"
        backgroundColor="transparent"
        translucent
      />

      <CameraView
        ref={cameraRef}
        style={styles.camera}
        facing={facing}
        enableTorch={torch}
        barcodeScannerSettings={
          modo === "qrcode"
            ? {
                barcodeTypes: ["qr"],
              }
            : undefined
        }
        onBarcodeScanned={
          modo === "qrcode" && !scanned
            ? handleBarcodeScanned
            : undefined
        }
      >
        <SafeAreaView
          style={styles.overlay}
          edges={["top", "bottom"]}
        >
          {/* BARRA SUPERIOR */}

          <View style={styles.topBar}>
            <View style={styles.titleArea}>
              <Text style={styles.cameraTitle}>
                {modo === "ocr"
                  ? "Validação OCR IA"
                  : "Leitura de QR Code"}
              </Text>

              <Text style={styles.cameraSubtitle}>
                {modo === "ocr"
                  ? "Enquadre o comprovante de doação"
                  : "Aponte para o código QR"}
              </Text>
            </View>

            <View style={styles.topActions}>
              <Pressable
                style={[
                  styles.actionBtn,
                  torch && styles.actionBtnActive,
                ]}
                onPress={toggleTorch}
                hitSlop={8}
              >
                <Ionicons
                  name={
                    torch ? "flash" : "flash-outline"
                  }
                  size={22}
                  color={torch ? "#A72730" : "#FFFFFF"}
                />
              </Pressable>

              <Pressable
                style={styles.actionBtn}
                onPress={toggleFacing}
                hitSlop={8}
              >
                <Ionicons
                  name="camera-reverse-outline"
                  size={22}
                  color="#FFFFFF"
                />
              </Pressable>
            </View>
          </View>

          {/* SELETOR DE MODO */}

          <View style={styles.modeSelectorContainer}>
            <Pressable
              style={[
                styles.modeTab,
                modo === "ocr" && styles.modeTabActive,
              ]}
              onPress={() => setModo("ocr")}
            >
              <MaterialCommunityIcons
                name="card-text-outline"
                size={18}
                color={
                  modo === "ocr" ? "#FFFFFF" : "#CBD5E1"
                }
              />

              <Text
                style={[
                  styles.modeTabText,
                  modo === "ocr" &&
                    styles.modeTabTextActive,
                ]}
              >
                Comprovante OCR
              </Text>
            </Pressable>

            
          </View>

          {/* ÁREA DA CÂMERA */}

          <View style={styles.scannerTargetArea}>
            <View
              style={[
                styles.scannerBox,
                modo === "ocr"
                  ? styles.scannerBoxDoc
                  : styles.scannerBoxQR,
              ]}
            >
              <View style={[styles.corner, styles.topLeft]} />
              <View style={[styles.corner, styles.topRight]} />
              <View style={[styles.corner, styles.bottomLeft]} />
              <View style={[styles.corner, styles.bottomRight]} />

              {modo === "qrcode" && (
                <View style={styles.laserLine} />
              )}
            </View>
          </View>

          {/* BARRA INFERIOR */}

          <View style={styles.bottomBar}>
            {modo === "ocr" ? (
              <View style={styles.ocrControls}>
                <View style={styles.hintCapsule}>
                  <MaterialCommunityIcons
                    name="file-document-outline"
                    size={16}
                    color="#FFFFFF"
                    style={styles.hintIcon}
                  />

                  <Text style={styles.hintText}>
                    Mantenha o documento legível e bem iluminado
                  </Text>
                </View>

                <Pressable
                  style={({ pressed }) => [
                    styles.shutterButtonOuter,
                    pressed && styles.buttonPressed,
                  ]}
                  onPress={capturarComprovante}
                  disabled={processandoOcr}
                >
                  <View style={styles.shutterButtonInner}>
                    {processandoOcr ? (
                      <ActivityIndicator
                        size="small"
                        color="#A72730"
                      />
                    ) : (
                      <MaterialCommunityIcons
                        name="camera"
                        size={28}
                        color="#A72730"
                      />
                    )}
                  </View>
                </Pressable>
              </View>
            ) : (
              <View style={styles.qrControls}>
                <View style={styles.hintCapsule}>
                  <MaterialCommunityIcons
                    name="qrcode-scan"
                    size={18}
                    color="#FFFFFF"
                    style={styles.hintIcon}
                  />

              
                </View>

                {scanned && (
                  <Pressable
                    style={styles.rescanButton}
                    onPress={() => setScanned(false)}
                  >
                    <Text style={styles.rescanText}>
                      Escanear Novamente
                    </Text>
                  </Pressable>
                )}
              </View>
            )}
          </View>
        </SafeAreaView>
      </CameraView>

      {/* MODAL DE CARREGAMENTO OCR */}

      <Modal
        visible={processandoOcr}
        transparent
        animationType="fade"
      >
        <View style={styles.modalOverlay}>
          <View style={styles.loadingCard}>
            <ActivityIndicator
              size="large"
              color="#A72730"
            />

            <Text style={styles.loadingCardTitle}>
              Analisando Comprovante
            </Text>

            <Text style={styles.loadingCardDesc}>
              A inteligência artificial está extraindo
              dados da sua doação...
            </Text>
          </View>
        </View>
      </Modal>

      {/* MODAL DO RESULTADO OCR */}

      <Modal
        visible={!!resultadoOcr}
        transparent
        animationType="slide"
        onRequestClose={() => {
          if (!salvandoDoacao) {
            setResultadoOcr(null);
            setHemocentroSelecionado(null);
          }
        }}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.resultCard}>
            {/* CABEÇALHO */}

            <View style={styles.resultHeader}>
              <View style={styles.resultHeaderIcon}>
                <MaterialCommunityIcons
                  name={
                    resultadoOcr?.dados?.comprovante_valido
                      ? "check-decagram"
                      : "alert-circle"
                  }
                  size={32}
                  color={
                    resultadoOcr?.dados?.comprovante_valido
                      ? "#10B981"
                      : "#F59E0B"
                  }
                />
              </View>

              <View style={{ flex: 1 }}>
                <Text style={styles.resultTitle}>
                  {resultadoOcr?.dados?.comprovante_valido
                    ? "Comprovante Válido!"
                    : "Revisão Necessária"}
                </Text>

                <Text style={styles.resultBadge}>
                  Analisado via{" "}
                  {resultadoOcr?.provedor?.toUpperCase()} (
                  {resultadoOcr?.modelo})
                </Text>
              </View>

              <Pressable
                onPress={() => {
                  if (!salvandoDoacao) {
                    setResultadoOcr(null);
                    setHemocentroSelecionado(null);
                  }
                }}
                style={styles.closeBtn}
                disabled={salvandoDoacao}
              >
                <Ionicons
                  name="close"
                  size={24}
                  color="#64748B"
                />
              </Pressable>
            </View>

            <ScrollView
              style={styles.resultBody}
              showsVerticalScrollIndicator={false}
            >
              {/* DADOS EXTRAÍDOS */}

              <View style={styles.dataRow}>
                <Text style={styles.dataLabel}>
                  Nome do Doador:
                </Text>

                <Text style={styles.dataValue}>
                  {resultadoOcr?.dados?.nome_doador ||
                    "Não identificado"}
                </Text>
              </View>

              <View style={styles.dataRow}>
                <Text style={styles.dataLabel}>
                  Data da Doação:
                </Text>

                <Text style={styles.dataValue}>
                  {resultadoOcr?.dados?.data_doacao ||
                    "Não identificada"}
                </Text>
              </View>

              <View style={styles.dataRow}>
                <Text style={styles.dataLabel}>
                  Hemocentro identificado pelo OCR:
                </Text>

                <Text style={styles.dataValue}>
                  {resultadoOcr?.dados?.hemocentro ||
                    "Não identificado"}
                </Text>
              </View>

              <View style={styles.dataRow}>
                <Text style={styles.dataLabel}>
                  Tipo Sanguíneo:
                </Text>

                <Text style={styles.dataValueHighlight}>
                  {resultadoOcr?.dados?.tipo_sanguineo ||
                    "Não identificado"}
                </Text>
              </View>

              {/* SELEÇÃO DO HEMOCENTRO */}

            
{/* SELEÇÃO E FILTRAGEM DO HEMOCENTRO */}

<View style={styles.hemocentroSection}>
  <Text style={styles.selectionTitle}>
    Confirmar hemocentro
  </Text>

  <Text style={styles.selectionDescription}>
    A IA identificou o nome da unidade. Confira os resultados
    e selecione o hemocentro correto.
  </Text>

  {/* CAMPO DE BUSCA */}

  <View style={styles.searchHemocentroContainer}>
    <Ionicons
      name="search-outline"
      size={20}
      color="#64748B"
    />

    <TextInput
      style={styles.searchHemocentroInput}
      placeholder="Buscar hemocentro..."
      placeholderTextColor="#94A3B8"
      value={buscaHemocentro}
      onChangeText={setBuscaHemocentro}
      autoCapitalize="none"
    />

    {buscaHemocentro.length > 0 && (
      <Pressable
        onPress={() => setBuscaHemocentro("")}
      >
        <Ionicons
          name="close-circle"
          size={20}
          color="#94A3B8"
        />
      </Pressable>
    )}
  </View>

  {carregandoHemocentros ? (
    <ActivityIndicator
      color="#A72730"
      style={{ marginVertical: 18 }}
    />
  ) : hemocentrosFiltrados.length > 0 ? (
    <>
      <Text style={styles.resultCount}>
        {hemocentrosFiltrados.length} hemocentro(s) encontrado(s)
      </Text>

      {hemocentrosFiltrados.map((item) => (
        <Pressable
          key={item.id}
          style={[
            styles.hemocentroOption,
            hemocentroSelecionado === item.id &&
              styles.hemocentroOptionSelected,
          ]}
          onPress={() => setHemocentroSelecionado(item.id)}
          disabled={salvandoDoacao}
        >
          <View style={{ flex: 1 }}>
            <Text style={styles.hemocentroName}>
              {item.nome}
            </Text>
          </View>

          {hemocentroSelecionado === item.id && (
            <Ionicons
              name="checkmark-circle"
              size={22}
              color="#A72730"
            />
          )}
        </Pressable>
      ))}
    </>
  ) : (
    <View style={styles.noHemocentroResults}>
      <MaterialCommunityIcons
        name="hospital-building"
        size={30}
        color="#94A3B8"
      />

      <Text style={styles.emptyHemocentros}>
        Nenhum hemocentro encontrado.
      </Text>

      <Text style={styles.selectionDescription}>
        Você pode apagar a busca para visualizar todas as unidades.
      </Text>

      <Pressable
        style={styles.showAllButton}
        onPress={() => setBuscaHemocentro("")}
      >
        <Text style={styles.showAllButtonText}>
          Mostrar todos os hemocentros
        </Text>
      </Pressable>
    </View>
  )}
</View>

            </ScrollView>

            {/* BOTÃO DE CONFIRMAÇÃO */}

            <Pressable
              style={[
                styles.confirmBtn,
                (salvandoDoacao ||
                  !hemocentroSelecionado ||
                  !resultadoOcr?.dados?.comprovante_valido) &&
                  styles.confirmBtnDisabled,
              ]}
              onPress={salvarDoacaoOCR}
              disabled={
                salvandoDoacao ||
                !hemocentroSelecionado ||
                !resultadoOcr?.dados?.comprovante_valido
              }
            >
              {salvandoDoacao ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.confirmBtnText}>
                  Confirmar e registrar doação
                </Text>
              )}
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}

// ==========================================
// ESTILOS
// ==========================================

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#000000",
  },

  camera: {
    flex: 1,
    width: "100%",
    height: "100%",
  },

  centerContainer: {
    flex: 1,
    backgroundColor: "#F4F7FA",
    justifyContent: "center",
    alignItems: "center",
  },

  loadingText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#1D3557",
  },

  permissionContainer: {
    flex: 1,
    backgroundColor: "#F4F7FA",
    justifyContent: "center",
    paddingHorizontal: 28,
  },

  permissionContent: {
    alignItems: "center",
  },

  iconCircle: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: "#FCECEF",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 20,
    borderWidth: 1.5,
    borderColor: "#FADCE2",
  },

  permissionTitle: {
    fontSize: 22,
    fontWeight: "800",
    color: "#1D3557",
    marginBottom: 10,
    textAlign: "center",
  },

  permissionDescription: {
    fontSize: 14.5,
    color: "#64748B",
    textAlign: "center",
    lineHeight: 22,
    marginBottom: 28,
  },

  permissionButton: {
    width: "100%",
    height: 52,
    backgroundColor: "#A72730",
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#A72730",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 3,
  },

  permissionButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
  },

  buttonPressed: {
    opacity: 0.88,
    transform: [{ scale: 0.99 }],
  },

  overlay: {
    flex: 1,
    backgroundColor: "transparent",
    justifyContent: "space-between",
  },

  topBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 22,
    paddingTop: 16,
    backgroundColor: "rgba(0, 0, 0, 0.45)",
    paddingBottom: 10,
  },

  titleArea: {
    flex: 1,
  },

  cameraTitle: {
    color: "#FFFFFF",
    fontSize: 19,
    fontWeight: "800",
    letterSpacing: -0.3,
  },

  cameraSubtitle: {
    color: "#E2E8F0",
    fontSize: 12,
    marginTop: 2,
  },

  topActions: {
    flexDirection: "row",
    gap: 10,
  },

  actionBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "rgba(255, 255, 255, 0.25)",
    justifyContent: "center",
    alignItems: "center",
  },

  actionBtnActive: {
    backgroundColor: "#FFFFFF",
  },

  modeSelectorContainer: {
    flexDirection: "row",
    alignSelf: "center",
    backgroundColor: "rgba(0, 0, 0, 0.55)",
    borderRadius: 24,
    padding: 4,
    marginTop: 8,
  },

  modeTab: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    gap: 6,
  },

  modeTabActive: {
    backgroundColor: "#A72730",
  },

  modeTabText: {
    color: "#CBD5E1",
    fontSize: 13,
    fontWeight: "600",
  },

  modeTabTextActive: {
    color: "#FFFFFF",
    fontWeight: "700",
  },

  scannerTargetArea: {
    alignItems: "center",
    justifyContent: "center",
    marginVertical: 10,
  },

  scannerBox: {
    position: "relative",
    justifyContent: "center",
    alignItems: "center",
  },

  scannerBoxQR: {
    width: 250,
    height: 250,
  },

  scannerBoxDoc: {
    width: "86%",
    height: 280,
    backgroundColor: "rgba(255, 255, 255, 0.04)",
  },

  corner: {
    position: "absolute",
    width: 28,
    height: 28,
    borderColor: "#A72730",
  },

  topLeft: {
    top: 0,
    left: 0,
    borderTopWidth: 4,
    borderLeftWidth: 4,
    borderTopLeftRadius: 12,
  },

  topRight: {
    top: 0,
    right: 0,
    borderTopWidth: 4,
    borderRightWidth: 4,
    borderTopRightRadius: 12,
  },

  bottomLeft: {
    bottom: 0,
    left: 0,
    borderBottomWidth: 4,
    borderLeftWidth: 4,
    borderBottomLeftRadius: 12,
  },

  bottomRight: {
    bottom: 0,
    right: 0,
    borderBottomWidth: 4,
    borderRightWidth: 4,
    borderBottomRightRadius: 12,
  },

  laserLine: {
    width: "85%",
    height: 2,
    backgroundColor: "#A72730",
    opacity: 0.8,
  },

  bottomBar: {
    paddingHorizontal: 24,
    paddingBottom: 24,
    alignItems: "center",
    backgroundColor: "rgba(0, 0, 0, 0.55)",
    paddingTop: 14,
  },

  ocrControls: {
    alignItems: "center",
    width: "100%",
  },

  qrControls: {
    alignItems: "center",
    width: "100%",
  },

  hintCapsule: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(0, 0, 0, 0.65)",
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    marginBottom: 16,
  },

  hintIcon: {
    marginRight: 8,
  },

  hintText: {
    color: "#FFFFFF",
    fontSize: 12.5,
    fontWeight: "600",
  },

  shutterButtonOuter: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: "rgba(255, 255, 255, 0.35)",
    justifyContent: "center",
    alignItems: "center",
  },

  shutterButtonInner: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: "#FFFFFF",
    justifyContent: "center",
    alignItems: "center",
  },

  rescanButton: {
    marginTop: 8,
    backgroundColor: "#A72730",
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 12,
  },

  rescanText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "700",
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.65)",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 20,
  },

  loadingCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 28,
    alignItems: "center",
    width: "85%",
  },

  loadingCardTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: "#1D3557",
    marginTop: 16,
    marginBottom: 6,
  },

  loadingCardDesc: {
    fontSize: 13,
    color: "#64748B",
    textAlign: "center",
    lineHeight: 18,
  },

  resultCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 22,
    padding: 22,
    width: "100%",
    maxHeight: "85%",
  },

  resultHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
    gap: 12,
  },

  resultHeaderIcon: {
    justifyContent: "center",
    alignItems: "center",
  },

  resultTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: "#1D3557",
  },

  resultBadge: {
    fontSize: 11,
    color: "#64748B",
    marginTop: 2,
  },

  closeBtn: {
    padding: 4,
  },

  resultBody: {
    marginVertical: 10,
  },

  dataRow: {
    marginBottom: 12,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },

  dataLabel: {
    fontSize: 12,
    color: "#64748B",
    fontWeight: "600",
    marginBottom: 2,
  },

  dataValue: {
    fontSize: 15,
    color: "#1D3557",
    fontWeight: "700",
  },

  dataValueHighlight: {
    fontSize: 16,
    color: "#A72730",
    fontWeight: "800",
  },

  hemocentroSection: {
    marginTop: 8,
    marginBottom: 12,
  },

  selectionTitle: {
    fontSize: 14,
    fontWeight: "800",
    color: "#1D3557",
  },

  selectionDescription: {
    fontSize: 12,
    color: "#64748B",
    marginTop: 4,
    marginBottom: 10,
  },

  hemocentroOption: {
    flexDirection: "row",
    alignItems: "center",
    padding: 13,
    marginTop: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    backgroundColor: "#FFFFFF",
  },

  hemocentroOptionSelected: {
    borderColor: "#A72730",
    backgroundColor: "#FCECEF",
  },

  hemocentroName: {
    fontSize: 14,
    fontWeight: "700",
    color: "#1D3557",
  },

  emptyHemocentros: {
    color: "#64748B",
    fontSize: 13,
    marginVertical: 12,
  },

  confirmBtn: {
    marginTop: 12,
    backgroundColor: "#A72730",
    paddingVertical: 15,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },

  confirmBtnDisabled: {
    opacity: 0.45,
  },

  confirmBtnText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "700",
  },
  searchHemocentroContainer: {
  flexDirection: "row",
  alignItems: "center",
  backgroundColor: "#F4F7FA",
  borderWidth: 1,
  borderColor: "#E2E8F0",
  borderRadius: 12,
  paddingHorizontal: 12,
  marginTop: 12,
  marginBottom: 10,
  height: 48,
  gap: 8,
},

searchHemocentroInput: {
  flex: 1,
  color: "#1D3557",
  fontSize: 14,
},

resultCount: {
  fontSize: 11,
  color: "#64748B",
  marginBottom: 6,
  fontWeight: "600",
},

noHemocentroResults: {
  alignItems: "center",
  paddingVertical: 20,
},

showAllButton: {
  marginTop: 12,
  backgroundColor: "#FCECEF",
  paddingHorizontal: 16,
  paddingVertical: 10,
  borderRadius: 10,
},

showAllButtonText: {
  color: "#A72730",
  fontSize: 13,
  fontWeight: "700",
},
});
