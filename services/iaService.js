import api from "./api";

/**
 * Envia mensagem para o chatbot HemoIA.
 * @param {string} mensagem - Texto digitado pelo usuário.
 * @param {Array<{role: string, content: string}>} [historico=[]] - Histórico prévio opcional da conversa.
 * @returns {Promise<{resposta: string, provedor: string, modelo: string}>}
 */
export async function enviarMensagemChat(mensagem, historico = []) {
  try {
    const response = await api.post("/ia/chat", {
      mensagem,
      historico: historico.length > 0 ? historico : undefined,
    });
    return response.data;
  } catch (error) {
    console.error("Erro ao comunicar com HemoIA:", error);
    const detalhe =
      error.response?.data?.detail ||
      "Desculpe, estou enfrentando instabilidades temporárias no servidor. Tente novamente em instantes.";
    throw new Error(detalhe);
  }
}

/**
 * Envia uma foto de comprovante/carteirinha para extração de dados via OCR.
 * @param {string} imageUri - URI local do arquivo capturado ou selecionado.
 * @param {string} [fileName="comprovante.jpg"] - Nome do arquivo.
 * @param {string} [mimeType="image/jpeg"] - Tipo MIME da imagem.
 * @returns {Promise<{dados: object, provedor: string, modelo: string}>}
 */
export async function enviarComprovanteOCR(
  imageUri,
  fileName = "comprovante.jpg",
  mimeType = "image/jpeg"
) {
  try {
    const formData = new FormData();
    formData.append("arquivo", {
      uri: imageUri,
      name: fileName,
      type: mimeType,
    });

    const response = await api.post("/ia/ocr/comprovante", formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });

    return response.data;
  } catch (error) {
    console.error("Erro ao enviar comprovante para OCR:", error);
    const detalhe =
      error.response?.data?.detail ||
      "Não foi possível processar a imagem do comprovante. Verifique a iluminação e tente novamente.";
    throw new Error(detalhe);
  }
}


/**
 * Envia um arquivo WAV para transcrição de áudio.
 * @param {string} audioUri - URI local do arquivo WAV.
 * @returns {Promise<{sucesso: boolean, transcricao: string}>}
 */
export async function transcreverAudio(audioUri) {
  try {
    const formData = new FormData();

    formData.append("audio", {
      uri: audioUri,
      name: "gravacao.wav",
      type: "audio/wav",
    });

    const response = await api.post("/ia/audio", formData, {
      timeout: 60000,
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });

    return response.data;
  } catch (error) {
    console.error("Erro ao transcrever áudio:", error);

    const detalhe =
      error.response?.data?.detail ||
      "Não foi possível transcrever o áudio. Tente novamente.";

    throw new Error(detalhe);
  }
}

