r"""Agrovia geliştirme prompt'unu (docs/prompt/Agrovia_Gelistirme_Promptu.docx) güncellemek için yardımcılar.

Kullanım (örnek):
    mkdir -p /tmp/p && cd /tmp/p && unzip -oq <depo>/docs/prompt/Agrovia_Gelistirme_Promptu.docx -d u
    python3 - <<'PY'
    exec(open('<depo>/scripts/prompt/prompt_yardimci.py',encoding='utf-8').read())
    yukle('u/word/document.xml')
    rtxt('Sürüm 3.8  •  3 Aralık 2026', 'Sürüm 3.9  •  <tarih>')
    before_heading('7. HAYVAN KAYITLARI', [UB('...'), B('...')])   # bölüm sonuna ekle
    kaydet()
    PY
    sed -i 's/Sürüm 3\.8/Sürüm 3.9/g' u/word/header1.xml
    (cd u && zip -XrDqy ../yeni.docx .) && cp yeni.docx <depo>/docs/prompt/Agrovia_Gelistirme_Promptu.docx
    pandoc <depo>/docs/prompt/Agrovia_Gelistirme_Promptu.docx -t gfm --wrap=none -o <depo>/docs/prompt/Agrovia_Gelistirme_Promptu.md

Biçimler: H1/H2 başlık, P paragraf, B madde, NN numaralı madde (blok başında sifirla()), BOX yeşil kutu,
UB "Sürüm X – uygulamada yapılan" kutusu, TBL(başlıklar, satırlar, sütun_genişlikleri_dxa). **kalın** desteklenir.
"""
import re
from xml.sax.saxutils import escape as E
F='<w:rFonts w:ascii="Arial" w:cs="Arial" w:eastAsia="Arial" w:hAnsi="Arial"/>'
def run(t,b=False,sz=None):
    return f'<w:r><w:rPr>{F}{"<w:b/><w:bCs/>" if b else ""}{f"<w:sz w:val=\"{sz}\"/><w:szCs w:val=\"{sz}\"/>" if sz else ""}</w:rPr><w:t xml:space="preserve">{E(t)}</w:t></w:r>'
def rich(t,sz=None):
    # **kalın** desteği
    out='';parts=re.split(r'\*\*(.+?)\*\*',t)
    for i,p in enumerate(parts):
        if p:out+=run(p,i%2==1,sz)
    return out
H1=lambda t:f'<w:p><w:pPr><w:pStyle w:val="Heading1"/></w:pPr>{run(t)}</w:p>'
H2=lambda t:f'<w:p><w:pPr><w:pStyle w:val="Heading2"/></w:pPr>{run(t)}</w:p>'
P=lambda t:f'<w:p><w:pPr><w:spacing w:after="120"/></w:pPr>{rich(t)}</w:p>'
B=lambda t:f'<w:p><w:pPr><w:pStyle w:val="ListParagraph"/><w:numPr><w:ilvl w:val="0"/><w:numId w:val="2"/></w:numPr><w:spacing w:after="60"/></w:pPr>{rich(t)}</w:p>'
N=lambda t:f'<w:p><w:pPr><w:pStyle w:val="ListParagraph"/><w:numPr><w:ilvl w:val="0"/><w:numId w:val="9"/></w:numPr><w:spacing w:after="60"/></w:pPr>{rich(t)}</w:p>'
BOX=lambda t:f'<w:p><w:pPr><w:pBdr><w:left w:val="single" w:color="2E6B3A" w:sz="18" w:space="8"/></w:pBdr><w:shd w:fill="E3EFE2" w:color="auto" w:val="clear"/><w:spacing w:after="160" w:before="120"/><w:ind w:left="120" w:right="120"/></w:pPr>{rich(t,21)}</w:p>'
BD='<w:tcBorders><w:top w:val="single" w:color="BFBFBF" w:sz="4"/><w:left w:val="single" w:color="BFBFBF" w:sz="4"/><w:bottom w:val="single" w:color="BFBFBF" w:sz="4"/><w:right w:val="single" w:color="BFBFBF" w:sz="4"/></w:tcBorders>'
MAR='<w:tcMar><w:top w:type="dxa" w:w="80"/><w:left w:type="dxa" w:w="120"/><w:bottom w:type="dxa" w:w="80"/><w:right w:type="dxa" w:w="120"/></w:tcMar>'
def TBL(head,rows,w):
    g=''.join(f'<w:gridCol w:w="{c}"/>' for c in w)
    def cell(t,wd,h):
        rp=f'{F}{"<w:b/><w:bCs/><w:color w:val=\"FFFFFF\"/>" if h else ""}<w:sz w:val="20"/><w:szCs w:val="20"/>'
        return f'<w:tc><w:tcPr><w:tcW w:type="dxa" w:w="{wd}"/>{BD}{"<w:shd w:fill=\"2E6B3A\" w:color=\"auto\" w:val=\"clear\"/>" if h else ""}{MAR}</w:tcPr><w:p><w:r><w:rPr>{rp}</w:rPr><w:t xml:space="preserve">{E(t)}</w:t></w:r></w:p></w:tc>'
    hr='<w:tr><w:trPr><w:tblHeader/></w:trPr>'+''.join(cell(t,w[i],1) for i,t in enumerate(head))+'</w:tr>'
    br=''.join('<w:tr>'+''.join(cell(t,w[i],0) for i,t in enumerate(r))+'</w:tr>' for r in rows)
    return f'<w:tbl><w:tblPr><w:tblW w:type="dxa" w:w="{sum(w)}"/><w:tblBorders><w:top w:val="single" w:color="auto" w:sz="4"/><w:left w:val="single" w:color="auto" w:sz="4"/><w:bottom w:val="single" w:color="auto" w:sz="4"/><w:right w:val="single" w:color="auto" w:sz="4"/><w:insideH w:val="single" w:color="auto" w:sz="4"/><w:insideV w:val="single" w:color="auto" w:sz="4"/></w:tblBorders></w:tblPr><w:tblGrid>{g}</w:tblGrid>{hr}{br}</w:tbl><w:p><w:pPr><w:spacing w:after="120"/></w:pPr></w:p>'
def rp(old,new):
    global x
    assert x.count(old)==1,(x.count(old),old[:80]);x=x.replace(old,new)


f=None;x=''
SURUM='3.8'
def yukle(yol):
    global f,x;f=yol;x=open(f,encoding='utf-8').read()
def kaydet():
    open(f,'w',encoding='utf-8').write(x)
def para(t,start=0):
    k=E(t);i=x.index(k,start);p=max(x.rfind('<w:p>',0,i),x.rfind('<w:p ',0,i));j=x.index('</w:p>',i)+6;return p,j
def rtxt(a,b):
    global x;a=E(a);b=E(b);assert x.count(a)>=1,('yok',a[:70]);x=x.replace(a,b)
def after_par(t,new):
    global x;p,j=para(t);x=x[:j]+new+x[j:]
def before_heading(h,parts):
    """h başlığının paragrafından hemen önce (önceki bölümün sonuna) ekle"""
    global x;k='>'+E(h);assert x.count(k)==1,(x.count(k),h);i=x.index(k);p=max(x.rfind('<w:p>',0,i),x.rfind('<w:p ',0,i));x=x[:p]+''.join(parts)+x[p:]
_c=[0]
def sifirla(): _c[0]=0
def NN(t):
    _c[0]+=1;return B(f'**{_c[0]}.** '+t)
UB=lambda t:BOX(f"**Sürüm {SURUM} – uygulamada yapılan (canlı sitede çalışıyor):** "+t)
