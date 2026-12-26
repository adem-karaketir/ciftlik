"""Kablo yolları resmi (0.18): gövde gizli, öteki parçalar yarı saydam, kablolar renkli. python renders/kablo_goruntu.py -> renders/png/22_kablo_yollari.png"""
import sys,pathlib
K=pathlib.Path(__file__).resolve().parent; sys.path.insert(0,str(K.parent/'cad')); sys.argv=['x','900','--lazer','--basit']
import vtk, agro_rover_l1 as A
R=vtk.vtkRenderer(); R.SetBackground(1,1,1); R.SetUseDepthPeeling(1); R.SetMaximumNumberOfPeels(12)
GIZLI=('12_','13_','15_','23_','16_','19_','20_')
for q in A.parca:
    kablo=q['ad'][:3]=='25_'
    if not kablo and (q['ad'].startswith(GIZLI) or q['s'].BoundingBox().zmax<560): continue
    V,T=q['s'].tessellate(.4,.3); P=vtk.vtkPoints(); [P.InsertNextPoint(v.toTuple()) for v in V]; C=vtk.vtkCellArray()
    for t in T:
        C.InsertNextCell(3); [C.InsertCellPoint(i) for i in t]
    D=vtk.vtkPolyData(); D.SetPoints(P); D.SetPolys(C); N=vtk.vtkPolyDataNormals(); N.SetInputData(D); N.SetFeatureAngle(40); m=vtk.vtkPolyDataMapper(); m.SetInputConnection(N.GetOutputPort()); m.ScalarVisibilityOff()
    a=vtk.vtkActor(); a.SetMapper(m); a.GetProperty().SetColor(*(q['renk'].toTuple()[:3] if kablo else (.62,.66,.70))); a.GetProperty().SetOpacity(1 if kablo else .16); R.AddActor(a)
c=R.GetActiveCamera(); c.SetViewUp(0,0,1); c.SetFocalPoint(0,20,690); c.SetPosition(-1500,-1500,1750); c.SetViewAngle(30); R.ResetCameraClippingRange(); c.Zoom(1.15)
w=vtk.vtkRenderWindow(); w.SetOffScreenRendering(1); w.SetAlphaBitPlanes(1); w.SetMultiSamples(0); w.SetSize(2000,1400); w.AddRenderer(R); w.Render()
f=vtk.vtkWindowToImageFilter(); f.SetInput(w); o=vtk.vtkPNGWriter(); o.SetFileName(str(K/'png'/'22_kablo_yollari.png')); o.SetInputConnection(f.GetOutputPort()); o.Write()
