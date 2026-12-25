# freecadcmd cad/fcstd_yap.py  -> cad/AGRO_ROVER_L1.FCStd (STEP'ten; parametrik gecmis CadQuery kodundadir)
import FreeCAD,Import,os
K=os.path.join(os.getcwd(),'cad'); d=FreeCAD.newDocument('AGRO_ROVER_L1')
Import.insert(os.path.join(K,'step','AGRO_ROVER_L1_iz900.step'),d.Name); d.recompute()
o=os.path.join(K,'AGRO_ROVER_L1.FCStd'); d.saveAs(o); FreeCAD.closeDocument(d.Name)
d=FreeCAD.openDocument(o); s=[x for x in d.Objects if hasattr(x,'Shape') and x.Shape.Solids and x.TypeId.startswith('Part::')]
print('ACILDI: nesne',len(d.Objects),'kati iceren',len(s),'gecersiz',sum(not x.Shape.isValid() for x in s))
