// Between the studio's sound and the sound helper (tools/sound): blocks from the tap go straight out, words from the page too, answers come back.
let ws = null, port = null;
const say = m => postMessage(m);
onmessage = ({ data }) => {
  if (data.port) { port = data.port; port.onmessage = m => { if (ws?.readyState === 1 && ws.bufferedAmount < 65536) ws.send(m.data); }; return; }
  if (data.url) {
    ws = new WebSocket(data.url);
    ws.onopen = () => say({ open: true }); ws.onclose = () => say({ open: false }); ws.onmessage = m => say({ stats: JSON.parse(m.data) }); return;
  }
  if (ws?.readyState === 1) ws.send(data.say);
};
