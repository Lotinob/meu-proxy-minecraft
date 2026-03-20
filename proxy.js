const net = require("net");
const { WebSocketServer } = require("ws");

// Configurações do servidor Minecraft alvo
const MC_HOST = process.env.MC_HOST || "lotsssj.aternos.me";
const MC_PORT = parseInt(process.env.MC_PORT || "24362");

// Porta que o proxy WebSocket vai escutar
const WS_PORT = parseInt(process.env.PORT || "8080");

const wss = new WebSocketServer({ port: WS_PORT });

console.log(`[Proxy] Iniciando proxy WSS na porta ${WS_PORT}`);
console.log(`[Proxy] Redirecionando para ${MC_HOST}:${MC_PORT}`);

wss.on("connection", (ws, req) => {
  const clientIp = req.socket.remoteAddress;
  console.log(`[Proxy] Nova conexão WebSocket de ${clientIp}`);

  // Conecta ao servidor Minecraft via TCP
  const tcpSocket = net.createConnection({ host: MC_HOST, port: MC_PORT });

  tcpSocket.on("connect", () => {
    console.log(`[Proxy] Conectado ao servidor Minecraft ${MC_HOST}:${MC_PORT}`);
  });

  // Dados do Minecraft → WebSocket (navegador)
  tcpSocket.on("data", (data) => {
    if (ws.readyState === ws.OPEN) {
      ws.send(data);
    }
  });

  // Dados do WebSocket (navegador) → Minecraft
  ws.on("message", (data) => {
    if (tcpSocket.writable) {
      tcpSocket.write(data);
    }
  });

  // Fechamento do WebSocket → fecha TCP
  ws.on("close", () => {
    console.log(`[Proxy] WebSocket fechado por ${clientIp}`);
    tcpSocket.destroy();
  });

  // Erro no WebSocket
  ws.on("error", (err) => {
    console.error(`[Proxy] Erro no WebSocket: ${err.message}`);
    tcpSocket.destroy();
  });

  // Fechamento do TCP → fecha WebSocket
  tcpSocket.on("close", () => {
    console.log(`[Proxy] Conexão TCP com Minecraft encerrada`);
    if (ws.readyState === ws.OPEN) {
      ws.close();
    }
  });

  // Erro no TCP
  tcpSocket.on("error", (err) => {
    console.error(`[Proxy] Erro na conexão TCP com Minecraft: ${err.message}`);
    if (ws.readyState === ws.OPEN) {
      ws.close();
    }
  });
});

wss.on("error", (err) => {
  console.error(`[Proxy] Erro no servidor WebSocket: ${err.message}`);
});

console.log(`[Proxy] Pronto! Aguardando conexões na porta ${WS_PORT}...`);
