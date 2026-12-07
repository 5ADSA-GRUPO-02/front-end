import api from './api';
import AsyncStorage from '@react-native-async-storage/async-storage';

const USER_ID_KEY = '@hemoconnect:userId';
const TOKEN_KEY = '@hemoconnect:token';

export async function salvarToken(token) {
  try {
    await AsyncStorage.setItem(TOKEN_KEY, String(token));
  } catch (error) {
    console.error('Erro ao salvar token no AsyncStorage:', error);
  }
}

export async function obterToken() {
  try {
    return await AsyncStorage.getItem(TOKEN_KEY);
  } catch (error) {
    console.error('Erro ao obter token do AsyncStorage:', error);
    return null;
  }
}

export async function removerSessao() {
  try {
    await AsyncStorage.multiRemove([TOKEN_KEY, USER_ID_KEY]);
  } catch (error) {
    console.error('Erro ao limpar sessão:', error);
  }
}

export async function salvarUsuarioId(id) {
  try {
    await AsyncStorage.setItem(USER_ID_KEY, String(id));
  } catch (error) {
    console.error('Erro ao salvar userId no AsyncStorage:', error);
  }
}

export async function obterUsuarioId() {
  try {
    return await AsyncStorage.getItem(USER_ID_KEY);
  } catch (error) {
    console.error('Erro ao obter userId do AsyncStorage:', error);
    return null;
  }
}

export async function obterDoadorAtual() {
  try {
    // 1. Tenta buscar pela rota autenticada com token JWT
    const token = await obterToken();
    if (token) {
      try {
        const respMe = await api.get('/doador/me');
        if (respMe.data) {
          if (respMe.data.id) await salvarUsuarioId(respMe.data.id);
          return respMe.data;
        }
      } catch {
        // Se o token expirou ou falhou, continua com fallback por ID
      }
    }

    // 2. Fallback buscando por ID
    const id = await obterUsuarioId();
    if (id) {
      const resp = await api.get(`/doador/perfil/${id}`);
      return resp.data;
    }

    // 3. Fallback buscando o mais recente cadastrado
    const respUltimo = await api.get('/doador/ultimo');
    if (respUltimo.data?.id) {
      await salvarUsuarioId(respUltimo.data.id);
    }
    return respUltimo.data;
  } catch (error) {
    console.error('Erro ao buscar dados do doador:', error);
    // Tenta fallback para o último doador
    try {
      const resp = await api.get('/doador/ultimo');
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
  } catch (error) {
    console.error('Erro ao buscar aptidão do doador:', error);
    return null;
  }
}

export async function obterHistoricoDoacoes(doadorId) {
  try {
    const resp = await api.get(`/doador/historico-doacoes/${doadorId}`);
    return resp.data || [];
  } catch (error) {
    console.error('Erro ao buscar histórico de doações:', error);
    return [];
  }
}

export async function obterAlertasRadar(latitude = null, longitude = null) {
  try {
    const params = {};

    // Envia as coordenadas somente quando ambas forem válidas.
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
  } catch (error) {
    console.error(
      "Erro ao buscar alertas do radar:",
      error.response?.data || error.message
    );

    return [];
  }
}

export async function obterCampanhasAtivas() {
  const normalizarCampanhas = (data) => {
    if (Array.isArray(data)) return data;
    if (Array.isArray(data?.campanhas)) return data.campanhas;
    if (Array.isArray(data?.items)) return data.items;
    if (Array.isArray(data?.data)) return data.data;
    if (data && typeof data === "object" && data.id) return [data];
    return [];
  };

  try {
    const resp = await api.get('/doador/campanhas-ativas');
    return normalizarCampanhas(resp.data);
  } catch (error) {
    console.error('Erro ao buscar campanhas ativas:', error);
    return [];
  }
}
export async function confirmarParticipacaoCampanha(campanhaId) {
  try {
    const resp = await api.post(
      `/doador/campanhas/${campanhaId}/participar`
    );

    return resp.data;
  } catch (error) {
    console.error(
      'Erro ao confirmar participação:',
      error.response?.data || error.message
    );

    throw error;
  }
}

export async function cancelarParticipacaoCampanha(campanhaId) {
  try {
    const resp = await api.delete(
      `/doador/campanhas/${campanhaId}/participar`
    );

    return resp.data;
  } catch (error) {
    console.error(
      'Erro ao cancelar participação:',
      error.response?.data || error.message
    );

    throw error;
  }
}

export async function obterHemocentros() {
  try {
    const resp = await api.get('/doador/hemocentros');
    return resp.data || [];
  } catch (error) {
    console.error('Erro ao buscar hemocentros:', error);
    return [];
  }
}

export async function criarAgendamento(payload) {
  try {
    const resp = await api.post('/doador/agendamentos', payload);
    return resp.data;
  } catch (error) {
    console.error('Erro ao criar agendamento:', error);
    throw error;
  }
}

export async function registrarDoacao(payload) {
  try {
    const resp = await api.post(
      '/doador/doacoes/registrar',
      payload
    );

    return resp.data;

  } catch (error) {
    console.error(
      'Erro ao registrar doação:',
      error.response?.data || error.message
    );

    const mensagem =
      error.response?.data?.detail ||
      'Não foi possível registrar sua doação.';

    throw new Error(mensagem);
  }
}
