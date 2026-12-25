"""Bacak kapagi ve ic levhasinin kesim DXF'i. Calistir: python cad/dxf_bacak.py
Rulman yuvalari DXF'te kaba olcudedir; d47 H7 kaynaktan sonra islenir (bkz. teknik resim 102, 103)."""
import sys,pathlib; K=pathlib.Path(__file__).parent; sys.path.insert(0,str(K))
import cadquery as cq
from cadquery import exporters
def kes(ad,yuz,ic):
    """yuz: 'max' veya 'min' X yuzeyinden 'ic' mm iceride duzlem kesiti"""
    q=cq.importers.importStep(str(K/'step'/f'{ad}.step')); b=q.val().BoundingBox(); x=b.xmax-ic if yuz=='max' else b.xmin+ic
    dilim=q.intersect(cq.Workplane('YZ',origin=(x,0,0)).rect(4000,4000).extrude(.2)); f=[t for t in dilim.faces('<X').vals()]; f=max(f,key=lambda t:t.Area())
    exporters.exportDXF(cq.Workplane('YZ').add(f),str(K/'dxf'/f'{ad}_levha.dxf')); bb=f.BoundingBox(); print(ad,round(bb.ylen,1),'x',round(bb.zlen,1),'mm, delik',len(f.innerWires()))
kes('03_bacak_kapagi_sag_on','max',4); kes('03_bacak_zincir_kutusu_sag_on','min',float(sys.argv[1]) if len(sys.argv)>1 else 2.5)
