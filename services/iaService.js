
import api from "./api";


/**
 * Extrai uma mensagem amigável do erro retornado pela API.
 */
function obterMensagemErro(error, mensagemPadrao) {
  const detail = error.response?.data?.detail;

  if (typeof detail === "string") {
    return detail;
  }

  if (Array.isArray(detail)) {
    return detail
      .map((item) => item.msg || "Erro de validação.")
      .join("\n");
  }

  if (typeof detail === "object" && detail !== null) {
    return detail.mensagem || detail.message || mensagemPadrao;
  }

  if (!error.response) {
    return "Não foi possível conectar ao servidor. Verifique sua internet.";
  }

  if (error.response.status >= 500) {
    return "O servidor apresentou um problema. Tente novamente mais tarde.";
  }

  return mensagemPadrao;
}

/**
 * Envia mensagem para o chatbot HemoIA.
 * @param {string} mensagem - Texto digitado pelo usuário.
 * @param {Array<{role: string, content: string}>} [historico=[]]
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
    const detalhe = obterMensagemErro(
      error,
      "Desculpe, estou enfrentando instabilidades temporárias no servidor. Tente novamente em instantes."
    );

    throw new Error(detalhe);
  }
}

/**
 * Envia uma foto de comprovante/carteirinha para extração de dados via OCR.
 * @param {string} imageUri - URI local do arquivo.
 * @param {string} [fileName="comprovante.jpg"]
 * @param {string} [mimeType="image/jpeg"]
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

    const response = await api.post(
      "/ia/ocr/comprovante",
      formData,
      {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      }
    );

    return response.data;

  } catch (error) {
    const detalhe = obterMensagemErro(
      error,
      "Não foi possível processar a imagem do comprovante. Verifique a iluminação e tente novamente."
    );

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
    const detalhe = obterMensagemErro(
      error,
      "Não foi possível transcrever o áudio. Tente novamente."
    );

    throw new Error(detalhe);
  }
}