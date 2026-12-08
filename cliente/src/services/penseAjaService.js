import { api, commonApi } from "./httpClient"

export const registerPenseAja = async (penseAjaData, matricula, emit, userData, showExplosion) => {
  const dassOffice = localStorage.getItem("unidadeDass");
  if (!dassOffice) {
    emit("notify", {
      type: "warning",
      title: "Aviso!",
      message: "Unidade do colaborador não encontrada.",
      time: 3000
    });
    return;
  }

  if (
    !penseAjaData?.projectName ||
    !penseAjaData?.projectDate ||
    !penseAjaData?.situationBefore ||
    !penseAjaData?.situationNow ||
    !penseAjaData?.setor ||
    !penseAjaData?.factory
  ) {
    emit("notify", {
      type: "warning",
      title: "Aviso!",
      message: "Preencha todos os campos necessários (incluindo setor e fábrica).",
      time: 3500
    });
    return;
  }

  if (!userData) {
    emit("notify", {
      type: "warning",
      title: "Aviso!",
      message: "Dados do usuário não encontrados.",
      time: 3500
    });
    return;
  }

  try {
    let turno;
    switch (userData.setor.slice(-1)) {
      case "A":
        turno = "A";
        break;
      case "B":
        turno = "B";
        break;
      case "C":
        turno = "C";
      default:
        turno = "N";
        break;
    }

    await commonApi.post(`/pense-aja/${dassOffice}`, {
      registration: matricula,
      userName: userData.nome,
      turno: turno,
      setor: userData.setor,
      gerente: userData.gerente,
      nome: penseAjaData.projectName,
      createDate: penseAjaData.projectDate,
      situationBefore: penseAjaData.situationBefore,
      situationNow: penseAjaData.situationNow,
      perdas: penseAjaData.perdas || [],
      ganhos: penseAjaData.ganhos?.values || [],
      ganhoDetalhes: penseAjaData.ganhos?.justificativa || "",
      areaMelhoria: penseAjaData.setor,
      factory: penseAjaData.factory,
    });

    emit("notify", {
      type: "success",
      title: "Sucesso!",
      message: "Pense e Aja cadastrado com sucesso!",
      time: 3000
    });

    // Anima a explosão de confetti
    showExplosion.value = true
    setTimeout(() => {
      window.location.reload();
      showExplosion.value = false
    }, 3000);
  } catch (error) {
    console.error("Erro ao cadastrar pense aja: ", error);

    emit("notify", {
      type: "error",
      title: "Erro!",
      message: error.response?.data?.message ||
        "Erro ao cadastrar Pense e Aja. Tente novamente mais tarde!",
      time: 3000
    });
  }

};

export const setPenseAjaStatus = (penseAja) => {
  let status = "NÃO AVALIADO"
  if (penseAja.status_gerente === "reprove" || penseAja.status_analista === "reprove") {
    status = "REPROVADO";
  } else if (penseAja.em_espera === "1") {
    status = "EM ESPERA";
  } else if (!penseAja.gerente_aprovador && !penseAja.analista_avaliador) {
    status = "SEM ANÁLISE";
  } else if (!penseAja.gerente_aprovador) {
    status = "VISTO PELA MELHORIA CONTINUA";
  } else if (!penseAja.analista_avaliador) {
    status = "VISTO PELO GERENTE";
  } else if (penseAja.gerente_aprovador && penseAja.analista_avaliador) {
    status = "AVALIADO";
  }

  return status;
}