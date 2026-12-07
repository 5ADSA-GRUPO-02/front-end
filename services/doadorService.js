
import api from "./api";
import AsyncStorage from "@react-native-async-storage/async-storage";

const USER_ID_KEY = "@hemoconnect:userId";
const TOKEN_KEY = "@hemoconnect:token";

// ========================================
// SESSÃO E ARMAZENAMENTO
// ========================================

export async function salvarToken(token) {
  try {
    await AsyncStorage.setItem(TOKEN_KEY, String(token));
  } catch {
    // Falha no armazenamento tratada sem exibir log.
  }
}

export async function obterToken() {
  try {
    return await AsyncStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export async function removerSessao() {
  try {
    await AsyncStorage.multiRemove([TOKEN_KEY, USER_ID_KEY]);
  } catch {
    // Falha no armazenamento tratada sem exibir log.
  }
}

export async function salvarUsuarioId(id) {
  try {
    await AsyncStorage.setItem(USER_ID_KEY, String(id));
  } catch {
    // Falha no armazenamento tratada sem exibir log.
  }
}

export async function obterUsuarioId() {
  try {
    return await AsyncStorage.getItem(USER_ID_KEY);
  } catch {
    return null;
  }
}

// ========================================
// DADOS DO DOADOR
// ========================================

export async function obterDoadorAtual() {
  try {
    // 1. Tenta buscar pela rota autenticada com token JWT
    const token = await obterToken();

    if (token) {
      try {
        const respMe = await api.get("/doador/me");

        if (respMe.data) {
          if (respMe.data.id) {
            await salvarUsuarioId(respMe.data.id);
          }

          return respMe.data;
        }
      } catch {
        // Se o token falhar, continua com fallback por ID.
      }
    }

    // 2. Fallback buscando por ID
    const id = await obterUsuarioId();

    if (id) {
      const resp = await api.get(`/doador/perfil/${id}`);
      return resp.data;
    }

    // 3. Fallback buscando o mais recente cadastrado
    const respUltimo = await api.get("/doador/ultimo");

    if (respUltimo.data?.id) {
      await salvarUsuarioId(respUltimo.data.id);
    }

    return respUltimo.data;

  } catch {
    // Tenta fallback para o último doador
    try {
      const resp = await api.get("/doador/ultimo");
      return resp.data;
    } catch {
      return null;
    }
  }
}

export async function obterAptidaoDoador(doadorId) {
  try {
    const resp = await api.get(`/doador/aptidao/${doadorId}`);
    return resp.data;
  } catch {
    return null;
  }
}

export async function obterHistoricoDoacoes(doadorId) {
  try {
    const resp = await api.get(
      `/doador/historico-doacoes/${doadorId}`
    );

    return resp.data || [];
  } catch {
    return [];
  }
}

// ========================================
// RADAR INTELIGENTE
// ========================================

export async function obterAlertasRadar(
  latitude = null,
  longitude = null
) {
  try {
    const params = {};

    if (
      typeof latitude === "number" &&
      typeof longitude === "number" &&
      Number.isFinite(latitude) &&
      Number.isFinite(longitude)
    ) {
      params.latitude = latitude;
      params.longitude = longitude;
    }

    const resp = await api.get("/doador/alertas-radar", {
      params,
    });

    return Array.isArray(resp.data) ? resp.data : [];

  } catch {
    return [];
  }
}

// ========================================
// CAMPANHAS
// ========================================

export async function obterCampanhasAtivas() {
  const normalizarCampanhas = (data) => {
    if (Array.isArray(data)) return data;
    if (Array.isArray(data?.campanhas)) return data.campanhas;
    if (Array.isArray(data?.items)) return data.items;
    if (Array.isArray(data?.data)) return data.data;
    if (data && typeof data === "object" && data.id) {
      return [data];
    }

    return [];
  };

  try {
    const resp = await api.get("/doador/campanhas-ativas");
    return normalizarCampanhas(resp.data);
  } catch {
    return [];
  }
}

export async function confirmarParticipacaoCampanha(campanhaId) {
  const resp = await api.post(
    `/doador/campanhas/${campanhaId}/participar`
  );

  return resp.data;
}

export async function cancelarParticipacaoCampanha(campanhaId) {
  const resp = await api.delete(
    `/doador/campanhas/${campanhaId}/participar`
  );

  return resp.data;
}

// ========================================
// HEMOCENTROS
// ========================================

export async function obterHemocentros() {
  try {
    const resp = await api.get("/doador/hemocentros");
    return resp.data || [];
  } catch {
    return [];
  }
}

// ========================================
// AGENDAMENTOS
// ========================================

export async function criarAgendamento(payload) {
  const resp = await api.post(
    "/doador/agendamentos",
    payload
  );

  return resp.data;
}

// ========================================
// REGISTRO DE DOAÇÃO
// ========================================

export async function registrarDoacao(payload) {
  try {
    const resp = await api.post(
      "/doador/doacoes/registrar",
      payload
    );

    return resp.data;

  } catch (error) {
    const mensagem =
      error.response?.data?.detail ||
      "Não foi possível registrar sua doação.";

    throw new Error(mensagem);
  }
}

// ========================================
// INTELIGÊNCIA HEMOCONNECT
// ========================================

export async function obterInsightsRede() {
  const resp = await api.get("/doador/insights", {
    timeout: 45000,
  });

  return resp.data;
}
