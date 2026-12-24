package br.com.eduardo.ifrj.monitoramento.veicular.controller;

import br.com.eduardo.ifrj.monitoramento.veicular.model.DadosVeiculo;
import br.com.eduardo.ifrj.monitoramento.veicular.model.TensaoBateria;

import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.Map;
import java.util.concurrent.atomic.AtomicLong;

@RestController
@RequestMapping("/api/veiculos")
public class VeiculoController {

    private TensaoBateria ultimaTensaoBateria;

    // Controle da consulta de temperatura
    private final AtomicLong contadorSolicitacoes = new AtomicLong(0);

    private volatile Long idSolicitacaoTemperatura;
    private volatile String statusTemperatura = "AGUARDANDO";
    private volatile Double ultimaTemperaturaCelsius;
    private volatile String mensagemTemperatura = "";

    @GetMapping("/teste")
    public String teste() {
        return "VeiculoController funcionando!";
    }

    @PostMapping("/dados")
    public String receberDados(@RequestBody DadosVeiculo dados) {
        System.out.println("RPM: " + dados.getRpm());
        System.out.println("Velocidade: " + dados.getVelocidade());
        System.out.println("Temperatura: " + dados.getTemperaturaMotor());

        return "Dados do veiculo recebidos com sucesso!";
    }

    @PostMapping("/bateria")
    public String receberTensaoBateria(@RequestBody TensaoBateria dados) {

        ultimaTensaoBateria = dados;

        System.out.println("===== DADOS DA BATERIA =====");
        System.out.println("Tensão: " + dados.getTensao() + " V");
        System.out.println("Valor: " + dados.getValor());
        System.out.println("Dispositivo: " + dados.getDispositivo());
        System.out.println("Data/Hora: " + dados.getDataHora());
        System.out.println("============================");

        return "Tensão da bateria recebida com sucesso!";
    }

    @GetMapping("/bateria")
    public TensaoBateria consultarTensaoBateria() {
        return ultimaTensaoBateria;
    }

    // Dashboard solicita a consulta da temperatura
    @PostMapping("/temperatura/solicitar")
    public synchronized Map<String, Object> solicitarTemperatura() {

        Map<String, Object> resposta = new HashMap<>();

        if ("PENDENTE".equals(statusTemperatura)
                || "EM_EXECUCAO".equals(statusTemperatura)) {

            resposta.put("idSolicitacao", idSolicitacaoTemperatura);
            resposta.put("status", statusTemperatura);
            return resposta;
        }

        idSolicitacaoTemperatura = contadorSolicitacoes.incrementAndGet();
        statusTemperatura = "PENDENTE";
        mensagemTemperatura = "";

        resposta.put("idSolicitacao", idSolicitacaoTemperatura);
        resposta.put("status", statusTemperatura);

        return resposta;
    }

    // Aplicativo Android consulta se existe um comando pendente
    @GetMapping("/comandos/temperatura/pendente")
    public synchronized Map<String, Object> consultarComandoTemperatura() {

        Map<String, Object> resposta = new HashMap<>();

        if ("PENDENTE".equals(statusTemperatura)) {

            statusTemperatura = "EM_EXECUCAO";

            resposta.put("idSolicitacao", idSolicitacaoTemperatura);
            resposta.put("comando", "221139");
        }

        return resposta;
    }

    // Aplicativo envia o resultado calculado em graus Celsius
    @PostMapping("/temperatura/resultado")
    public synchronized Map<String, Object> receberResultadoTemperatura(
            @RequestBody Map<String, Object> dados) {

        Map<String, Object> resposta = new HashMap<>();

        Number id = (Number) dados.get("idSolicitacao");

        if (id == null || idSolicitacaoTemperatura == null
                || id.longValue() != idSolicitacaoTemperatura.longValue()) {

            resposta.put("status", "ERRO");
            resposta.put("mensagem", "Solicitação inválida.");
            return resposta;
        }

        boolean sucesso = Boolean.TRUE.equals(dados.get("sucesso"));

        if (sucesso && dados.get("temperaturaCelsius") instanceof Number) {

            ultimaTemperaturaCelsius =
                    ((Number) dados.get("temperaturaCelsius")).doubleValue();

            statusTemperatura = "CONCLUIDO";
            mensagemTemperatura = "";

        } else {

            statusTemperatura = "ERRO";
            mensagemTemperatura = dados.get("mensagem") != null
                    ? dados.get("mensagem").toString()
                    : "Não foi possível consultar a temperatura.";
        }

        resposta.put("status", statusTemperatura);

        return resposta;
    }

    // Dashboard consulta o resultado da temperatura
    @GetMapping("/temperatura")
    public Map<String, Object> consultarTemperatura() {

        Map<String, Object> resposta = new HashMap<>();

        resposta.put("status", statusTemperatura);
        resposta.put("temperaturaCelsius", ultimaTemperaturaCelsius);
        resposta.put("mensagem", mensagemTemperatura);

        return resposta;
    }
}