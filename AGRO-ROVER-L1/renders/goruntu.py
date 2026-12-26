"""Hizli goruntu (Blender, ekransiz). blender -b -P renders/goruntu.py -- <stl_klasoru> <cikti.png> [azimut] [yukseklik]"""
import bpy,sys,math,pathlib,mathutils
a=sys.argv[sys.argv.index('--')+1:]; d,o=a[0],a[1]; az=float(a[2]) if len(a)>2 else -50; el=float(a[3]) if len(a)>3 else 20; gizle=a[4].split(',') if len(a)>4 else []
bpy.ops.wm.read_factory_settings(use_empty=True)
def mat(n,c,m=0,r=.55):
    k=bpy.data.materials.new(n); k.use_nodes=True; b=k.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(*c,1); b.inputs['Metallic'].default_value=m; b.inputs['Roughness'].default_value=r; return k
M=dict(ant=mat('ant',(.035,.04,.043)),yes=mat('yes',(.03,.27,.07),0,.4),gri=mat('gri',(.3,.32,.33),.7,.45),cel=mat('cel',(.6,.62,.64),1,.3),siy=mat('siy',(.012,.012,.012),0,.8),bey=mat('bey',(.75,.76,.74)),kir=mat('kir',(.65,.02,.02)),sar=mat('sar',(.85,.5,.02)),cam=mat('cam',(.7,.85,.9),0,.1),cam2=mat('cam2',(.02,.09,.4)),top=mat('top',(.2,.13,.08),0,1))
M['cam'].node_tree.nodes['Principled BSDF'].inputs['Alpha'].default_value=.18
def renk(n):
    for k,v in (('22_ic_kontak','siy'),('22_ic_guv','sar'),('22_ic_sig','sar'),('22_ic_klem','bey'),('22_ic_sifir','cam2'),('22_ic_akim','cam2'),('22_ic_ek','yes'),('22_ic_din','cel'),('22_lazer_kutusu_kapagi','yes'),('22_lazer_kutusu','bey'),('22_tasiyici_dik','cel'),('22_tasiyici','gri'),('22_kablo','siy'),('22_kutu_ay','siy'),('22_Q3','kir'),('22_S17','cel'),('22_S18','cam2'),('22_H3','kir'),('22_lamba','cel'),('22_F15','sar'),('22_X2','siy'),('22_ortak','yes'),('22_S8','sar'),('21_lazer_modulu','bey'),('21_lazer_modul_','cel'),('fisleri','siy'),('kaucuk','siy'),('firca_conta','siy'),('etek_citasi','yes'),('zemin_an','sar'),('ust_bacasi','ant'),('alt_muhafaza','ant'),('sogutucu_YER','bey'),('07_guvenlik','sar'),('07_fren_kon','siy'),('07_ana_kon','siy'),('07_sigorta','sar'),('07_sifir','cam2'),('07_akim','cam2'),('07_kontrol_k','yes'),('07_kaldirici_s','kir'),('07_on_dolum','sar'),('07_kutu_fani','siy'),('07_raspberry','yes'),('07_rakor','siy'),('07_klemens','bey'),('07_roleler','bey'),('07_kablo_kanal','bey'),('07_kart_levhasi','cel'),('07_levha','cel'),('07_din','cel'),('kaldirici_tasiyici','yes'),('kaldirici_alt','yes'),('pimleri','cel'),('kaldirici_mili','cel'),('isaret','sar'),('capa_bicak','sar'),('batarya_ust','yes'),('batarya_48','cel'),('capa_sap','cel'),('capa_kelepce','yes'),('capa_cati','kir'),('disli_1','sar'),('disli_3','sar'),('zincir_08B','siy'),('bacak_kapagi','yes'),('zincir_kutusu','gri'),('kama','kir'),('park_freni','kir'),('fren_flansi','ant'),('bijon','cel'),('sase','cel'),('sigma','cel'),('x_koprusu','yes'),('kafa_pl','yes'),('alet_yuv','yes'),('z_ekseni','ant'),('levha','cam'),('_ray','cel'),('araba','cel'),('kayis','siy'),('LED_ayd','bey'),('mantar','kir'),('durdurma_yuva','sar'),('ZARF','bey'),('anten_ana','bey'),('anten_yon','bey'),('jant','yes'),('motor_plakasi','yes'),('camurluk','yes'),('kapa','yes'),('kulak','yes'),('hizli','yes'),('salinim_yatagi','yes'),('zincir','ant'),('ana_sase','ant'),('kutusu','ant'),('govde','ant'),('kizak','cel'),('aks','cel'),('mil','cel'),('yatak','cel'),('pimi','cel'),('lastik','siy'),('motor','siy'),('tekerlek_tamponu','sar'),('emniyetli_tampon','siy'),('tampon','ant'),('salter','kir'),('sigorta','sar'),('firca','siy'),('kilidi_pimi','kir'),('lidar','siy'),('kamera','siy'),('kaldirici','siy'),('batarya','siy')):
        if k in n and not (n=='09_lidar_ayagi'): return M[v]
    return M['gri']
for f in sorted(pathlib.Path(d).glob('*.stl')):
    if any(g in f.stem for g in gizle): continue
    bpy.ops.import_mesh.stl(filepath=str(f),global_scale=.001); ob=bpy.context.object; ob.data.materials.append(renk(f.stem))
    ob.data.use_auto_smooth=True; ob.data.auto_smooth_angle=.6
    for q in ob.data.polygons: q.use_smooth=True
bpy.ops.mesh.primitive_plane_add(size=40); bpy.context.object.data.materials.append(M['top'])
c=mathutils.Vector((float(a[7]) if len(a)>7 else 0,float(a[8]) if len(a)>8 else 0,float(a[6]) if len(a)>6 else .47)); A,E=math.radians(az),math.radians(el); R=float(a[5]) if len(a)>5 else 4.4
pos=c+R*mathutils.Vector((math.cos(E)*math.cos(A),math.cos(E)*math.sin(A),math.sin(E)))
cam=bpy.data.objects.new('k',bpy.data.cameras.new('k')); bpy.context.collection.objects.link(cam); cam.location=pos; cam.data.lens=72; cam.rotation_euler=(c-pos).to_track_quat('-Z','Y').to_euler(); S=bpy.context.scene; S.camera=cam
for loc,e,s in (((3,-4,5),420,3),((-4,-2,3),160,4),((0,5,4),220,3)):
    l=bpy.data.lights.new('l','AREA'); l.energy=e; l.size=s; q=bpy.data.objects.new('l',l); bpy.context.collection.objects.link(q); q.location=loc; q.rotation_euler=(c-(mathutils.Vector(loc))).to_track_quat('-Z','Y').to_euler()
w=bpy.data.worlds.new('w'); S.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.75,.82,.9,1); w.node_tree.nodes['Background'].inputs[1].default_value=.7
S.render.engine='CYCLES'; S.cycles.samples=48; S.cycles.use_denoising=False; S.view_settings.view_transform='Filmic'
S.render.resolution_x,S.render.resolution_y=1200,900; S.render.filepath=o; bpy.ops.render.render(write_still=True)
