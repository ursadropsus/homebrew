// Reads the pictures of an MP4 or MOV (H.264) straight from the file, away from the page: exact, and as fast as
// the computer can decode. Anything it doesn't know ends in { error }, and clips.js plays the video through instead.
// In: { file, w, h, n, fps }. Out: { k, pic } on the way, then { data, have }.
const text = (d, p) => String.fromCharCode(d.getUint8(p), d.getUint8(p + 1), d.getUint8(p + 2), d.getUint8(p + 3));
// the boxes between two places: [{ type, at (its contents), end }]
function boxes(d, p, end) {
  const out = [];
  while (p + 8 <= end) {
    let size = d.getUint32(p), head = 8;
    if (size === 1) { size = Number(d.getBigUint64(p + 8)); head = 16; } else if (!size) size = end - p;
    if (size < head) break;
    out.push({ type: text(d, p + 4), at: p + head, end: Math.min(end, p + size) });
    p += size;
  }
  return out;
}
const inside = (d, box, ...path) => path.reduce((b, type) => b && boxes(d, b.at, b.end).find(x => x.type === type), box);

// every picture in the file, in decoding order: { at, size, time (s), key }
function pictures(d) {
  const moov = boxes(d, 0, d.byteLength).find(b => b.type === 'moov');
  const trak = moov && boxes(d, moov.at, moov.end).find(b => b.type === 'trak' && text(d, inside(d, b, 'mdia', 'hdlr').at + 8) === 'vide');
  if (!trak) throw new Error('no video track');
  const tkhd = inside(d, trak, 'tkhd'), turn = tkhd.at + (d.getUint8(tkhd.at) ? 52 : 40);
  if (d.getInt32(turn) !== 0x10000 || d.getInt32(turn + 4) !== 0) throw new Error('turned on its side');
  const mdhd = inside(d, trak, 'mdia', 'mdhd'), unit = d.getUint32(mdhd.at + (d.getUint8(mdhd.at) ? 20 : 12));
  const stbl = inside(d, trak, 'mdia', 'minf', 'stbl'), box = type => inside(d, stbl, type)?.at;
  const entry = boxes(d, box('stsd') + 8, inside(d, stbl, 'stsd').end)[0];
  const avcC = /^avc[13]$/.test(entry.type) && boxes(d, entry.at + 78, entry.end).find(b => b.type === 'avcC');
  if (!avcC) throw new Error('not H.264');
  // where the track really starts (encoders shift it), when that is all its edit list does
  let shift = 0;
  const elst = inside(d, trak, 'edts', 'elst');
  if (elst) {
    const v = d.getUint8(elst.at), rows = d.getUint32(elst.at + 4);
    if (rows !== 1) throw new Error('an edit list with more than one part');
    shift = v ? Number(d.getBigInt64(elst.at + 16)) : d.getInt32(elst.at + 12);
  }
  // tables: [how many, value] runs
  const runs = (p, read) => { const out = []; if (p != null) for (let i = 0, n = d.getUint32(p + 4); i < n; i++) { const k = d.getUint32(p + 8 + i * 8), v = read(p + 12 + i * 8); for (let j = 0; j < k; j++) out.push(v); } return out; };
  const lasts = runs(box('stts'), q => d.getUint32(q)), late = runs(box('ctts'), q => d.getInt32(q));
  const sz = box('stsz'), same = d.getUint32(sz + 4), count = d.getUint32(sz + 8);
  if (!count) throw new Error('its pictures are stored in fragments');
  const keys = box('stss'), key = keys && new Set(Array.from({ length: d.getUint32(keys + 4) }, (_, i) => d.getUint32(keys + 8 + i * 4) - 1));
  const co = box('stco'), big = box('co64'), chunks = d.getUint32((co ?? big) + 4), sc = box('stsc'), groups = d.getUint32(sc + 4);
  const out = [];
  for (let c = 0, g = 0, i = 0, t = 0; c < chunks && i < count; c++) {
    while (g + 1 < groups && d.getUint32(sc + 8 + (g + 1) * 12) <= c + 1) g++;
    let at = co != null ? d.getUint32(co + 8 + c * 4) : Number(d.getBigUint64(big + 8 + c * 8));
    for (let k = d.getUint32(sc + 12 + g * 12); k && i < count; k--, i++) {
      const size = same || d.getUint32(sz + 12 + i * 4);
      out.push({ at, size, time: (t + (late[i] ?? 0) - shift) / unit, key: !key || key.has(i) });
      at += size; t += lasts[i] ?? 0;
    }
  }
  const hex = p => d.getUint8(p).toString(16).padStart(2, '0');
  return { list: out, codec: `avc1.${hex(avcC.at + 1)}${hex(avcC.at + 2)}${hex(avcC.at + 3)}`, description: new Uint8Array(d.buffer, avcC.at, avcC.end - avcC.at) };
}

onmessage = async ({ data: { file, w, h, n, fps } }) => {
  try {
    const buf = await file.arrayBuffer(), { list, codec, description } = pictures(new DataView(buf));
    const size = w * h * 4, data = new Uint8ClampedArray(n * size), have = new Uint8Array(n), setup = { codec, description };
    if (!(await VideoDecoder.isConfigSupported(setup)).supported) throw new Error('this browser has no decoder for it');
    const cv = new OffscreenCanvas(w, h), cx = cv.getContext('2d'); cx.imageSmoothingQuality = 'high';
    let failed = null, got = 0;
    const dec = new VideoDecoder({
      output(f) {
        const i = Math.floor(f.timestamp / 1e6 * fps + 0.01);
        if (i >= 0 && i < n && !have[i]) {
          cx.drawImage(f, 0, 0, w, h);
          const pic = cx.getImageData(0, 0, w, h);
          data.set(pic.data, i * size); have[i] = 1;
          if (++got % 6 === 0) postMessage({ k: got / n, pic });
        }
        f.close();
      },
      error(e) { failed = e; },
    });
    dec.configure(setup);
    for (const s of list) {
      if (failed) break;
      if (s.key && s.time > n / fps) break;                  // past the part we keep
      if (dec.decodeQueueSize > 12) await new Promise(r => dec.addEventListener('dequeue', r, { once: true }));
      dec.decode(new EncodedVideoChunk({ type: s.key ? 'key' : 'delta', timestamp: Math.round(s.time * 1e6), data: new Uint8Array(buf, s.at, s.size) }));
    }
    if (!failed) await dec.flush();
    if (failed || !got) throw failed ?? new Error('no pictures came out');
    postMessage({ data, have }, [data.buffer]);
  } catch (err) { postMessage({ error: err.message }); }
};
