
import axios from "axios";
import AsyncStorage from "@react-native-async-storage/async-storage";

const MEU_IP_LOCAL =
  process.env.EXPO_PUBLIC_API_URL || "192.168.15.9";

const TOKEN_KEY = "@hemoconnect:token";

const api = axios.create({
  baseURL: `http://${MEU_IP_LOCAL}:8000/api/v1`,
  timeout: 10000,
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use(
  async (config) => {
    try {
      const token = await AsyncStorage.getItem(TOKEN_KEY);

      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    } catch {
      // Falha ao obter o token: a requisição segue sem autenticação.
    }

    return config;
  },
  (error) => Promise.reject(error)
);

export default api;
