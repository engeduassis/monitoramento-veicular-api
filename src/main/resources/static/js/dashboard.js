const API_URL = "/api/veiculos/bateria";

const TEMPERATURA_SOLICITAR =
    "/api/veiculos/temperatura/solicitar";

const TEMPERATURA_RESULTADO =
    "/api/veiculos/temperatura";

let ultimaLeitura = null;
let consultaTemperaturaAtiva = false;


// ======================================
// LEITURA DA BATERIA
// ======================================

async function atualizarDashboard() {

    try {

        const resposta = await fetch(API_URL);

        if (!resposta.ok) {
            throw new Error("Erro HTTP " + resposta.status);
        }

        const dados = await resposta.json();

        if (!dados) {
            atualizarOffline();
            return;
        }

        ultimaLeitura = dados;

        atualizarOnline(dados);

    } catch (erro) {

        console.error("Erro ao consultar API:", erro);

        atualizarOffline();

    }

}


function atualizarOnline(dados) {

    const tensao =
        dados.tensao ??
        dados.voltagem ??
        dados.voltage;

    if (tensao !== undefined) {

        document.getElementById("tensao").textContent =
            Number(tensao).toFixed(2);

    }

    document.getElementById("dispositivo").textContent =
        dados.dispositivo || "OBDII";

    document.getElementById("status-comunicacao").textContent =
        "● Online";

    document.getElementById("status-comunicacao").className =
        "status online";

    document.getElementById("status-veiculo").className =
        "indicador online";

    document.getElementById("texto-veiculo").textContent =
        "Online";

    document.getElementById("status-bateria").textContent =
        "Dados recebidos";

    let data = null;

    if (dados.dataHora) {

        data = new Date(dados.dataHora);

    } else if (dados.timestamp) {

        data = new Date(dados.timestamp);

    }

    if (data && !isNaN(data)) {

        document.getElementById("ultima-atualizacao").textContent =
            data.toLocaleTimeString("pt-BR");

    } else {

        document.getElementById("ultima-atualizacao").textContent =
            "Agora";

    }

}


function atualizarOffline() {

    document.getElementById("status-comunicacao").textContent =
        "● Offline";

    document.getElementById("status-comunicacao").className =
        "status offline";

    document.getElementById("status-veiculo").className =
        "indicador offline";

    document.getElementById("texto-veiculo").textContent =
        "Offline";

}


// ======================================
// SOLICITAÇÃO DE TEMPERATURA
// ======================================

async function solicitarTemperatura() {

    if (consultaTemperaturaAtiva) {
        return;
    }

    const botao =
        document.getElementById("btn-temperatura");

    const status =
        document.getElementById("status-temperatura");

    consultaTemperaturaAtiva = true;

    botao.disabled = true;

    status.textContent = "Enviando solicitação...";

    try {

        const resposta = await fetch(
            TEMPERATURA_SOLICITAR,
            {
                method: "POST"
            }
        );

        if (!resposta.ok) {
            throw new Error("Erro HTTP " + resposta.status);
        }

        const dados = await resposta.json();

        if (!dados.idSolicitacao) {
            throw new Error("Solicitação não confirmada pelo servidor.");
        }

        status.textContent =
            "Solicitação enviada. Aguardando resposta do veículo...";

        await atualizarTemperatura();

    } catch (erro) {

        console.error("Erro ao solicitar temperatura:", erro);

        status.textContent =
            "Não foi possível solicitar a temperatura.";

        consultaTemperaturaAtiva = false;

        botao.disabled = false;

    }

}


// ======================================
// CONSULTA DO RESULTADO
// ======================================

async function atualizarTemperatura() {

    const status =
        document.getElementById("status-temperatura");

    const temperatura =
        document.getElementById("temperatura-motor");

    try {

        const resposta = await fetch(TEMPERATURA_RESULTADO);

        if (!resposta.ok) {
            throw new Error("Erro HTTP " + resposta.status);
        }

        const dados = await resposta.json();

        switch (dados.status) {

            case "AGUARDANDO":

                status.textContent = "Aguardando consulta...";

                break;

            case "PENDENTE":

                status.textContent =
                    "Solicitação pendente. Aguardando aplicativo Android...";

                break;

            case "EM_EXECUCAO":

                status.textContent =
                    "Consultando temperatura do motor...";

                break;

            case "CONCLUIDO":

                if (typeof dados.temperaturaCelsius === "number") {

                    temperatura.textContent =
                        dados.temperaturaCelsius.toFixed(1);

                    status.textContent =
                        "Temperatura atualizada com sucesso.";

                    consultaTemperaturaAtiva = false;

                    document.getElementById(
                        "btn-temperatura"
                    ).disabled = false;

                }

                break;

            case "ERRO":

                status.textContent =
                    dados.mensagem ||
                    "Não foi possível consultar a temperatura.";

                consultaTemperaturaAtiva = false;

                document.getElementById(
                    "btn-temperatura"
                ).disabled = false;

                break;

        }

    } catch (erro) {

        console.error("Erro ao consultar temperatura:", erro);

    }

}


// ======================================
// INICIALIZAÇÃO
// ======================================

document.getElementById("btn-temperatura")
    .addEventListener("click", solicitarTemperatura);


// Primeira consulta da bateria
atualizarDashboard();


// Atualização da bateria a cada 2 segundos
setInterval(atualizarDashboard, 2000);


// Consulta do resultado da temperatura a cada 2 segundos
setInterval(() => {

    if (consultaTemperaturaAtiva) {
        atualizarTemperatura();
    }

}, 2000);