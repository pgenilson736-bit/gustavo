
require("dotenv").config();

const express = require("express");
const crypto = require("crypto");

const app = express();

app.use(express.json({ limit: "10kb" }));

const PORT = process.env.PORT || 3000;
const API_KEY = process.env.ROBLOX_API_KEY;

const fila = [];
const resultados = [];

const acoesPermitidas = ["ban", "unban", "kick", "aviso"];
const LIMITE_FILA = 100;

function autenticar(req, res, next) {
    const chave = req.headers.authorization;

    if (!API_KEY || chave !== `Bearer ${API_KEY}`) {
        return res.status(401).json({
            erro: "Acesso não autorizado."
        });
    }

    next();
}

// Verificação pública
app.get("/health", (req, res) => {
    res.json({
        online: true,
        servidor: "ZONA DO GRAU"
    });
});

// Roblox consulta a fila
app.get("/roblox/next", autenticar, (req, res) => {
    const solicitacao = fila.shift() || null;

    res.json({ solicitacao });
});

// Roblox devolve o resultado
app.post("/roblox/result", autenticar, (req, res) => {
    const { id, sucesso, mensagem } = req.body;

    if (
        typeof id !== "string" ||
        typeof sucesso !== "boolean"
    ) {
        return res.status(400).json({
            erro: "Resultado inválido."
        });
    }

    resultados.push({
        id,
        sucesso,
        mensagem: String(mensagem || "").slice(0, 300),
        data: new Date().toISOString()
    });

    console.log(
        "[ZONA DO GRAU] Resultado recebido:",
        id,
        sucesso
    );

    res.json({ recebido: true });
});

// Discord envia solicitações
app.post("/discord/queue", autenticar, (req, res) => {
    const { acao, nick, motivo, mensagem } = req.body;

    if (!acoesPermitidas.includes(acao)) {
        return res.status(400).json({
            erro: "Ação inválida."
        });
    }

    if (
        acao !== "aviso" &&
        (typeof nick !== "string" || !nick.trim())
    ) {
        return res.status(400).json({
            erro: "Nick inválido."
        });
    }

    if (fila.length >= LIMITE_FILA) {
        return res.status(429).json({
            erro: "Fila cheia. Tente novamente."
        });
    }

    const solicitacao = {
        id: crypto.randomUUID(),
        acao,
        nick: String(nick || "").trim().slice(0, 50),
        motivo: String(motivo || "").slice(0, 300),
        mensagem: String(mensagem || "").slice(0, 500),
        criadaEm: new Date().toISOString()
    };

    fila.push(solicitacao);

    console.log(
        "[ZONA DO GRAU] Solicitação adicionada:",
        solicitacao.id,
        acao
    );

    res.json({
        recebida: true,
        id: solicitacao.id
    });
});

// Tratamento de erros
app.use((erro, req, res, next) => {
    console.error("[ZONA DO GRAU] Erro:", erro.message);

    res.status(400).json({
        erro: "Não foi possível processar a solicitação."
    });
});

// Inicia servidor e depois o bot
app.listen(PORT, "0.0.0.0", () => {
    console.log(
        `[ZONA DO GRAU] Servidor iniciado na porta ${PORT}`
    );

    console.log("[TESTE] Chamando index.js agora...");

    require("./index.js");
});
