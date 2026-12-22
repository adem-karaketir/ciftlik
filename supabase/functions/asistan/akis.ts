/** Sunucudan gelen olay akışını (SSE) "data:" satırlarına ayırır; parça ortasında bölünen satır ve harfler birleştirilir */
export async function* olaylar(govde: ReadableStream<Uint8Array>): AsyncGenerator<string> {
  const o = govde.getReader(), c = new TextDecoder();
  let t = '';
  try {
    for (;;) {
      const { done, value } = await o.read();
      t += done ? c.decode() + '\n' : c.decode(value, { stream: true });
      let i: number;
      while ((i = t.indexOf('\n')) >= 0) { const s = t.slice(0, i).replace(/\r$/, ''); t = t.slice(i + 1); if (s.startsWith('data:')) yield s.slice(5).trim(); }
      if (done) return;
    }
  } finally { await o.cancel().catch(() => undefined); }
}
