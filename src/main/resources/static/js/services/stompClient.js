let socket = null;
let cerradoManual = false;
let temasActuales = [];
let funcionActual = null;

function enviarFrame(comando, cabeceras) {
  let frame = comando + '\n';
  for (const clave in cabeceras) {
    frame += clave + ':' + cabeceras[clave] + '\n';
  }
  frame += '\n\0';
  socket.send(frame);
}

function procesarFrame(frame) {
  const fin = frame.indexOf('\n\n');
  if (fin === -1) return;
  const lineas = frame.substring(0, fin).split('\n');
  const comando = lineas[0];
  if (comando === 'CONNECTED') {
    for (let i = 0; i < temasActuales.length; i++) {
      enviarFrame('SUBSCRIBE', { id: 'sub-' + i, destination: temasActuales[i] });
    }
    return;
  }
  if (comando !== 'MESSAGE') return;
  let destino = '';
  for (let i = 1; i < lineas.length; i++) {
    if (lineas[i].startsWith('destination:')) destino = lineas[i].substring(12);
  }
  const cuerpo = frame.substring(fin + 2).trim();
  if (!cuerpo) return;
  try {
    funcionActual(destino, JSON.parse(cuerpo));
  } catch (e) {
    console.error('[WS] Mensaje no válido', e);
  }
}

export function conectarTiempoReal(temas, alRecibir) {
  desconectarTiempoReal();
  temasActuales = temas;
  funcionActual = alRecibir;
  cerradoManual = false;
  const protocolo = location.protocol === 'https:' ? 'wss://' : 'ws://';
  socket = new WebSocket(protocolo + location.host + '/ws');
  socket.onopen = () => {
    enviarFrame('CONNECT', { 'accept-version': '1.2', host: location.host, 'heart-beat': '0,0' });
  };
  socket.onmessage = (evento) => {
    const partes = String(evento.data).split('\0');
    for (const parte of partes) {
      const frame = parte.replace(/^\n+/, '');
      if (frame) procesarFrame(frame);
    }
  };
  socket.onclose = () => {
    if (!cerradoManual) {
      setTimeout(() => {
        if (!cerradoManual) conectarTiempoReal(temasActuales, funcionActual);
      }, 5000);
    }
  };
}

export function desconectarTiempoReal() {
  cerradoManual = true;
  if (socket) {
    try { socket.close(); } catch (e) {}
    socket = null;
  }
}
