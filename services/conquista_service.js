
import api from "./api";

export async function obterMinhasConquistas() {
  console.log("Consultando conquistas...");

  try {
    const response = await api.get("/conquistas/minhas");

    console.log("Status HTTP:", response.status);
    console.log("Dados recebidos:", response.data);

    return response.data;

  } catch (error) {
    console.log("Erro na consulta de conquistas:");

    if (error.response) {
      console.log("Status:", error.response.status);
      console.log("Resposta:", error.response.data);
    } else if (error.request) {
      console.log("A API não respondeu:", error.message);
    } else {
      console.log("Erro:", error.message);
    }

    throw error;
  }
}
