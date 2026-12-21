import { afterEach, describe, expect, it, vi } from 'vitest';
import { androidUygulamada, dosyaIndir } from './dosyaIndir';

// Testler Node'da çalışır: window ve FileReader sahte olarak kurulur
class SahteOkuyucu {
  result: string | null = null; error = null; onload?: () => void; onerror?: () => void;
  readAsDataURL(b: Blob) { void b.arrayBuffer().then((a) => { this.result = 'data:x;base64,' + Buffer.from(a).toString('base64'); this.onload?.(); }); }
}
afterEach(() => { vi.unstubAllGlobals(); });

describe('dosya indirme (Sürüm 4.65)', () => {
  it('tarayıcıda blob bağlantısıyla indirir', () => {
    const a = { click: vi.fn(), remove: vi.fn(), href: '', download: '' };
    vi.stubGlobal('window', {});
    vi.stubGlobal('document', { createElement: () => a, body: { appendChild: vi.fn() } });
    vi.stubGlobal('URL', { createObjectURL: () => 'blob:x', revokeObjectURL: vi.fn() });
    expect(androidUygulamada()).toBe(false);
    dosyaIndir('a.csv', new Blob(['x']));
    expect(a.click).toHaveBeenCalledOnce();
    expect(a.download).toBe('a.csv');
  });
  it('Android uygulamasında dosya yerel köprüye base64 olarak verilir', async () => {
    const kaydet = vi.fn<(ad: string, mime: string, b64: string) => string>(() => '');
    vi.stubGlobal('window', { AgroviaYerel: { dosyaKaydet: kaydet } });
    vi.stubGlobal('FileReader', SahteOkuyucu);
    expect(androidUygulamada()).toBe(true);
    dosyaIndir('rapor.xlsx', new Blob(['merhaba'], { type: 'application/x-test' }));
    await vi.waitFor(() => expect(kaydet).toHaveBeenCalled());
    expect(kaydet).toHaveBeenCalledWith('rapor.xlsx', 'application/x-test', Buffer.from('merhaba').toString('base64'));
  });
});
