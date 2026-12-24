import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { Acilir, Aciklama, kisaAdet, TumunuGoster } from './Kisalt';
import { BesinSatiri } from './RasyonOneriKutusu';
import type { RasyonBesin } from '../domain/besin';

describe('kısaltılmış sayfa parçaları (Sürüm 5.13)', () => {
  it('en fazla iki satır gizlenecekse liste hiç kısaltılmaz', () => {
    expect([0, 3, 5, 6, 40].map((n) => kisaAdet(n, 3))).toEqual([0, 3, 5, 3, 3]);
    expect(renderToStaticMarkup(<TumunuGoster toplam={5} ilk={3} acik={false} onChange={() => {}} />)).toBe('');
    expect(renderToStaticMarkup(<TumunuGoster toplam={6} ilk={3} acik={false} onChange={() => {}} />)).toContain('Tümünü göster (6)');
  });
  it('açıklama kapalı başlar; açılır bölümün içeriği kapalıyken çizilmez', () => {
    expect(renderToStaticMarkup(<Aciklama>yazı</Aciklama>)).not.toContain(' open');
    expect(renderToStaticMarkup(<Acilir baslik="Geçmiş">{() => 'içerik'}</Acilir>)).not.toContain('içerik');
    expect(renderToStaticMarkup(<Acilir baslik="Geçmiş" ilkAcik>{() => 'içerik'}</Acilir>)).toContain('içerik');
  });
  it('rasyonda kısa görünüm eksik besini gizlemez', () => {
    const b = (nel: string) => ({ kmKg: 10, durum: { km: 'uygun', nel, hp: 'uygun', ndf: 'uygun' } }) as unknown as RasyonBesin;
    expect(renderToStaticMarkup(<BesinSatiri yalnizUyari b={b('az')} />)).toContain('Enerji <b>az</b>');
    expect(renderToStaticMarkup(<BesinSatiri yalnizUyari b={b('uygun')} />)).toContain('yeterli');
  });
});
