"""Bake an articulated Song smithy and its interaction contract from one scene.
blender --background --python art/smithy/build_smithy.py
python art/smithy/pack_smithy.py
"""
from pathlib import Path
import math, json, sys, random
import bpy
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view

ROOT=Path(__file__).resolve().parents[2]
OUT=ROOT/'.devtools/smithy-renders';OUT.mkdir(parents=True,exist_ok=True)
# Reuse the game's actual articulated civilian geometry and clothing materials.
source=ROOT/'art/build_song_people.py'
scope={'__file__':str(source)}
exec(compile(source.read_text(encoding='utf-8').split('RIGS={role:person(role)')[0],str(source),'exec'),scope)
person,pose,pose_rod=scope['person'],scope['pose'],scope['pose_rod']
rigs={role:person(role) for role in ['man','woman','elder']}
for rig in rigs.values():
 for o in rig['parts']:o.hide_render=True

scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.samples=16;scene.cycles.use_denoising=True
scene.render.resolution_x=760;scene.render.resolution_y=680;scene.render.resolution_percentage=100
scene.render.film_transparent=True;scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGBA'
scene.view_settings.view_transform='Standard';scene.world.color=(.48,.45,.39)
bpy.ops.object.light_add(type='AREA',location=(-4,-6,10));bpy.context.object.data.energy=1050;bpy.context.object.data.size=5
bpy.ops.object.light_add(type='AREA',location=(4,3,6));bpy.context.object.data.energy=180;bpy.context.object.data.size=5
S=22;angle=math.radians(38);up=Vector((0,math.sin(angle),math.cos(angle)))
target=up*(-3.6*math.sin(angle)+85/S)
bpy.ops.object.camera_add(location=target+Vector((0,-math.cos(angle)*15,math.sin(angle)*15)))
cam=bpy.context.object;cam.rotation_euler=(target-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.type='ORTHO';cam.data.ortho_scale=190/S;scene.camera=cam

def mat(name,color,texture=0):
 m=bpy.data.materials.new(name);m.diffuse_color=(*color,1);m.use_nodes=True;p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*color,1);p.inputs['Roughness'].default_value=.93
 if texture:
  n=m.node_tree.nodes.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=texture;n.inputs['Detail'].default_value=3
  if name in ['wood','edge']:n.inputs['Scale'].default_value=1;mapp=m.node_tree.nodes.new('ShaderNodeVectorMath');mapp.operation='MULTIPLY';mapp.inputs[1].default_value=(7,7,65);coord=m.node_tree.nodes.new('ShaderNodeTexCoord');m.node_tree.links.new(coord.outputs['Generated'],mapp.inputs[0]);m.node_tree.links.new(mapp.outputs[0],n.inputs['Vector'])
  ramp=m.node_tree.nodes.new('ShaderNodeValToRGB');ramp.color_ramp.elements[0].color=(*(v*.72 for v in color),1);ramp.color_ramp.elements[1].color=(*(min(1,v*1.13) for v in color),1)
  m.node_tree.links.new(n.outputs['Fac'],ramp.inputs['Fac']);m.node_tree.links.new(ramp.outputs['Color'],p.inputs['Base Color'])
  bump=m.node_tree.nodes.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.28;bump.inputs['Distance'].default_value=.045;m.node_tree.links.new(n.outputs['Fac'],bump.inputs['Height']);m.node_tree.links.new(bump.outputs['Normal'],p.inputs['Normal'])
 return m
M={k:mat(k,c,t) for k,c,t in [('wood',(.24,.115,.045),9),('edge',(.39,.27,.15),14),('stone',(.37,.32,.25),18),('plaster',(.66,.55,.37),22),('tile',(.20,.25,.24),18),('iron',(.16,.18,.18),7),('leather',(.30,.20,.11),16),('clay',(.48,.28,.14),14)]}
M['brick']=mat('Kiln-fired forge brick',(.39,.20,.115),24)
M['soot']=mat('Soot and scale',(.075,.060,.045),28)
M['polished']=mat('Polished iron',(.30,.34,.34),22)
M['polished'].node_tree.nodes.get('Principled BSDF').inputs['Metallic'].default_value=.7
M['polished'].node_tree.nodes.get('Principled BSDF').inputs['Roughness'].default_value=.34
M['nail']=mat('Dark forged nails',(.095,.10,.095),0)
GROUPS={};active='floor'
def keep(o,material):
 o.data.materials.append(M[material]);GROUPS.setdefault(active,[]).append(o);return o
def box(name,at,size,material,bevel=.025):
 verts=[(at[0]+x*size[0]/2,at[1]+y*size[1]/2,at[2]+z*size[2]/2) for x,y,z in [(-1,-1,-1),(-1,-1,1),(-1,1,-1),(-1,1,1),(1,-1,-1),(1,-1,1),(1,1,-1),(1,1,1)]]
 o=mesh(name,verts,[(0,4,6,2),(1,3,7,5),(0,1,5,4),(2,6,7,3),(0,2,3,1),(4,5,7,6)],material)
 if bevel:mod=o.modifiers.new('Worn edges','BEVEL');mod.width=bevel;mod.segments=2;o.modifiers.new('Normals','WEIGHTED_NORMAL')
 return o
def rod(name,a,b,r,material):
 A,B=Vector(a),Vector(b);d=B-A;q=d.to_track_quat('Z','Y');verts=[]
 for origin in [A,B]:
  for i in range(12):verts.append(tuple(origin+q@Vector((r*math.cos(i*math.tau/12),r*math.sin(i*math.tau/12),0))))
 return mesh(name,verts,[tuple(reversed(range(12))),tuple(range(12,24))]+[(i,(i+1)%12,(i+1)%12+12,i+12) for i in range(12)],material)
def mesh(name,verts,faces,material):
 m=bpy.data.meshes.new(name);m.from_pydata(verts,[],faces);m.update();o=bpy.data.objects.new(name,m);bpy.context.collection.objects.link(o);return keep(o,material)
def point(v):
 p=world_to_camera_view(scene,cam,Vector(v));return {'x':round(p.x*190-95,3),'y':round((1-p.y)*170-170,3)}
def ground_box(x0,y0,x1,y1):
 pts=[point((x,y,0)) for x in [x0,x1] for y in [y0,y1]]
 return [min(p['x'] for p in pts),min(p['y'] for p in pts),max(p['x'] for p in pts),max(p['y'] for p in pts)]

# The floor, structure and furniture are independent baked pieces.
rng=random.Random(109)
box('Low stone foundation',(0,-.3,-.15),(7.3,6.3,.23),'stone')
for x in range(15):box('Dressed front foundation',(-3.4+x*.485,-3.42,-.09),(.46,.24,.24),'stone',.025)
box('Door threshold',(0,-3.48,-.04),(1.55,.35,.12),'edge')
for ix in range(12):
 for iy in range(10):
  box('Paving slab',( -3.55+(ix+.5)*7.1/12,-3.3+(iy+.5)*6.0/10,-.045),(7.1/12-.027,.568,.09),'stone',.025)
# Wear and iron scale sit on the existing floor, never in the walking route geometry.
for i in range(95):
 x=rng.uniform(-3.25,3.25);y=rng.uniform(-3.1,2.3)
 if abs(x-.3)<.65 and abs(y+.08)<.7 or x<-1.4 and y>.3:
  box('Forge scale',(x,y,.005),(rng.uniform(.025,.08),rng.uniform(.03,.09),.006),'soot',0)
active='structure'
box('Rear plaster wall',(0,2.65,.95),(7.3,.16,1.9),'plaster')
for x in [-3.5,0,3.5]:
 for y in [-2.6,2.6]:
  if x==0 and y<0:continue
  active=('frontpost'+str([-3.5,0,3.5].index(x))) if y<0 else 'structure'
  rod('Timber column',(x,y,.05),(x,y,2.75),.105,'wood');box('Stone post foot',(x,y,.11),(.30,.30,.22),'stone')
active='structure'
for y in [-2.6,2.6]:
 box('Cross beam',(0,y,2.65),(7.4,.22,.26),'wood')
 for x in [-3.5,0,3.5]:box('Simple bracket',(x,y,2.46),(.48,.32,.12),'edge')
for x in [-3.5,3.5]:box('Side beam',(x,0,2.6),(.20,5.5,.22),'wood')
# Low brick infill and timber joinery give the cutaway a substantial workshop silhouette.
for row in range(3):
 for i in range(15):box('Rear wall brick',(-3.35+i*.475,2.53,.10+row*.15),(.45,.13,.137),'brick',.012)
for x in [-3.5,0,3.5]:
 for side in [-1,1]:rod('Angled beam brace',(x+side*.64,2.58,2.61),(x,2.58,2.04),.058,'edge')
for x in [-3.5,3.5]:
 active='frontpost'+str([-3.5,0,3.5].index(x))
 for side in [-1,1]:rod('Front bracket arm',(x+side*.42,-2.6,2.65),(x,-2.6,2.25),.052,'edge')
 box('Iron column shoe',(x,-2.6,.28),(.235,.235,.08),'nail')
active='structure'
# Lattice window, actual bars rather than painted marks.
for x in [1.5,2.1]:
 box('Window recess',(x,2.54,1.25),(.55,.09,.7),'wood')
 for z in [.99,1.21,1.43]:box('Window lattice',(x,2.48,z),(.54,.04,.035),'edge')
 for dx in [-.17,0,.17]:box('Window bar',(x+dx,2.47,1.25),(.025,.04,.65),'edge')
active='roof'
# Low sweeping Song gable with individual grey clay tile ribs.
for side in [-1,1]:
 for row in range(10):
  u0=row/10;u1=(row+1)/10;y0=side*u0*3.05;y1=side*u1*3.05;z0=3.65-.86*u0+.16*u0*u0;z1=3.65-.86*u1+.16*u1*u1
  mesh('Grey tile roof',[(-4,y0,z0),(4,y0,z0),(4,y1,z1),(-4,y1,z1)],[(0,1,2,3)],'tile')
  for col in range(33):
   x=-4+col*.25;rod('Tile roll',(x,y0,z0+.025),(x,y1,z1+.025),.025,'tile')
rod('Plain ridge',(-4.1,0,3.69),(4.1,0,3.69),.09,'tile')

active='furnace'
box('Forge plinth',(-2.25,1.35,.25),(1.65,1.55,.5),'stone')
for row in range(7):
 for x in [-2.90,-1.60]:
  for column in range(4):box('Forge masonry',(x,.61+column*.36,.36+row*.20),(.32,.345,.188),'brick',.012)
 for col in range(4):box('Rear masonry',(-2.82+col*.38,1.95,.36+row*.20),(.365,.25,.188),'brick',.012)
box('Forge lintel',(-2.25,1.15,1.58),(1.55,1.55,.30),'stone')
box('Soot-black mouth',(-2.25,.72,.88),(.99,.07,.66),'iron');box('Hearth',(-2.25,.50,.55),(1.1,.5,.14),'iron')
for row in range(11):box('Chimney masonry',(-2.25,1.52,1.52+row*.20),(.60,.68,.187),'brick',.012)
# Blackened iron trim around the working mouth and a chimney cap.
for x in [-2.82,-1.68]:box('Forge mouth jamb',(x,.49,.88),(.10,.10,.74),'soot')
box('Forge mouth arch',(-2.25,.49,1.24),(1.23,.10,.12),'soot')
box('Chimney crown',(-2.25,1.52,3.65),(.78,.86,.14),'stone')
box('Soot below chimney',(-2.25,.79,1.44),(.89,.035,.13),'soot')
M['ember']=mat('Hot charcoal',(.42,.055,.008));shader=M['ember'].node_tree.nodes.get('Principled BSDF');shader.inputs['Emission Color'].default_value=(1,.16,.015,1);shader.inputs['Emission Strength'].default_value=2
active='embers'
for i in range(9):box('Glowing fuel',(-2.66+i%3*.28,.56+i//3*.10,.58),(.22,.20,.12),'ember',.045)
active='anvil'
rod('Anvil stump',(.3,-.08,0),(.3,-.08,.55),.28,'wood')
box('Anvil base',(.3,-.08,.57),(.55,.40,.10),'iron');box('Anvil waist',(.3,-.08,.69),(.26,.28,.20),'iron');box('Anvil face',(.3,-.08,.83),(.72,.38,.12),'polished')
mesh('Anvil horn',[(.66,-.24,.84),(.66,.08,.84),(1.0,-.08,.84),(.66,-.24,.76),(.66,.08,.76)],[(0,1,2),(0,2,3),(1,4,2),(3,2,4)],'iron')
for x in [.10,.50]:box('Stump iron band',(.3,-.08,.14 if x==.10 else .43),(.59,.58,.035),'nail')
active='input'
for x in [-3.0,-2.6,-2.2]:box('Input pallet runner',(x,-1.85,.10),(.11,1.0,.20),'wood')
for y in [-2.25,-2.02,-1.79,-1.56]:box('Input pallet slat',(-2.6,y,.22),(1.13,.16,.09),'edge')
active='output'
for x in [2.0,2.9]:
 for y in [-2.2,-1.5]:box('Weapon bench leg',(x,y,.35),(.09,.09,.70),'wood')
box('Output bench',(2.45,-1.85,.73),(1.16,.95,.14),'edge')
for x in [2.05,2.85]:rod('Weapon rack post',(x,-1.45,.4),(x,-1.45,1.15),.045,'wood')
rod('Weapon rack rail',(2.0,-1.45,.98),(2.9,-1.45,.98),.045,'wood')
active='tools'
for x in [2.25,3.0]:box('Tool rack leg',(x,1.8,.65),(.09,.12,1.3),'wood')
box('Tool rack rail',(2.62,1.8,1.2),(.95,.13,.12),'edge')
for x in [2.4,2.7,2.95]:rod('Tool peg',(x,1.73,1.15),(x,1.52,1.15),.022,'wood')
# Hanging tools are fixed tongs and punches; the borrowed hammer remains dynamic.
for i,x in enumerate([2.4,2.7,2.95]):
 rod('Hanging tool',(x,1.62,.58),(x,1.62,1.10),.022,'polished')
 if i==0:
  for dx in [-.045,.045]:rod('Tongs jaw',(x+dx,1.62,.56),(x,1.62,.80),.014,'iron')
 else:box('Punch head',(x,1.62,1.08),(.10,.08,.045),'iron')
active='seat'
box('Rest stool top',(1.9,.5,.46),(.55,.42,.09),'edge')
for x in [1.7,2.1]:
 for y in [.36,.64]:rod('Stool leg',(x,y,.03),(x,y,.45),.035,'wood')
active='sign'
box('Smithy name board',(1.0,2.48,1.95),(1.8,.10,.38),'wood')
for z in [1.79,2.11]:box('Sign border',(1.0,2.415,z),(1.74,.045,.035),'edge')

def bellows(frame):
 global active
 active='bellows'+str(frame);s=(1-math.cos(frame/6*math.tau))*.5
 box('Bellows foot',(-.75,.95,.21),(1.25,1.0,.18),'wood')
 for fold in range(4):
  z=.29+fold*(.09-s*.045)
  box('Bellows leather pleat',(-.75,.95,z),(1.10-(fold%2)*.10,.87-(fold%2)*.08,.065),'leather',.025)
 for x in [-1.26,-.24]:
  for y in [.55,1.35]:box('Bellows iron tack',(x,y,.65-s*.20),(.045,.045,.025),'nail')
 box('Moving bellows board',(-.75,.95,.65-s*.20),(1.25,1.0,.10),'edge')
 rod('Bellows nozzle',(-1.36,1.0,.43),(-1.7,1.0,.43),.075,'iron')
 rod('Bellows hand grip',(-.98,.37,.68-s*.20),(-.52,.37,.68-s*.20),.035,'wood')
for f in range(6):bellows(f)

# Aprons are part of the same articulated worker, with unchanged hands and feet.
for rig in rigs.values():
 active='apron'
 apron=mesh('Smith leather apron',[(-.18,-.177,1.22),(.18,-.177,1.22),(.21,-.194,.55),(-.21,-.194,.55)],[(0,1,2,3)],'leather')
 apron.hide_render=True;apron.parent=rig['root'];rig['parts'].append(apron);GROUPS['apron'].remove(apron)
 for x in [-.11,.11]:
  strap=rod('Apron shoulder strap',(x,-.16,1.38),(x,-.181,1.17),.014,'edge');strap.hide_render=True;strap.parent=rig['root'];rig['parts'].append(strap);GROUPS['apron'].remove(strap)
 del GROUPS['apron']
static=list(GROUPS)
for objects in GROUPS.values():
 for o in objects:o.hide_render=True
records=[]
selected=sys.argv[sys.argv.index('--pieces')+1:] if '--pieces' in sys.argv else []
def render(name,objects,depth,foot=None):
 if not selected or name in selected or foot and ('workers' in selected or 'workers:'+name.split('_')[0] in selected):
  scene.render.resolution_x=760;scene.render.resolution_y=680
  for o in objects:o.hide_render=False
  scene.render.use_border=bool(foot);scene.render.use_crop_to_border=False
  if foot:
   bpy.context.view_layer.update()
   projected=[world_to_camera_view(scene,cam,o.matrix_world@Vector(c)) for o in objects for c in o.bound_box]
   scene.render.border_min_x=max(0,min(v.x for v in projected)-.025);scene.render.border_max_x=min(1,max(v.x for v in projected)+.025)
   scene.render.border_min_y=max(0,min(v.y for v in projected)-.025);scene.render.border_max_y=min(1,max(v.y for v in projected)+.025)
  scene.render.filepath=str(OUT/(name+'.png'));bpy.ops.render.render(write_still=True)
  for o in objects:o.hide_render=True
 records.append({'name':name,'depth':depth,**({'foot':foot} if foot else {})})

bpy.context.view_layer.update()
depths={'floor':-90,'structure':-88,'roof':9,'furnace':point((-2.25,.5,0))['y'],'anvil':point((.3,-.30,0))['y'],'input':point((-2.6,-2.35,0))['y'],'output':point((2.45,-2.35,0))['y'],'tools':point((2.62,1.7,0))['y'],'seat':point((1.9,.28,0))['y'],'sign':point((1.0,2.48,0))['y']}
depths.update({name:point((x,-2.6,0))['y'] for name,x in [('frontpost0',-3.5),('frontpost2',3.5)]})
for name in static:render(name,GROUPS[name],depths.get(name,point((-.75,.35,0))['y']))

# Static layers are already recorded; free their meshes before baking the worker frames.
for objects in GROUPS.values():
 for o in objects:bpy.data.objects.remove(o,do_unlink=True)

# Work poses, tools and their grip points are baked in the same coordinate space.
active='held';hammer=rod('Held hammer',(0,0,-.5),(0,0,.5),.021,'wood');head=box('Held hammer head',(0,0,0),(.22,.13,.11),'iron');tongs=rod('Held tongs',(0,0,-.5),(0,0,.5),.022,'iron')
held=GROUPS['held']
for o in held:o.hide_render=True
stations={'forge':(.3,-.92,0),'bellows':(-.75,-.20,0),'heat':(-2.25,-.12,0)}
hands_meta={}
def local(rig,v):
 d=Vector(v)-rig['root'].location;return Vector((-d.x,-d.y,d.z))
for role,rig in rigs.items():
 for action,feet in stations.items():
  for frame in range(6):
   ph=frame/6*math.tau;s=(1-math.cos(ph))*.5;rig['root'].location=feet;rig['root'].rotation_euler.z=math.pi;pose(rig,0,'idle')
   if action=='forge':right=(.47,-.48,1.05+s*.62);left=(.06,-.42,1.00);tip=(.47,-.08,.91+s*.95)
   elif action=='bellows':right=(-.52,.37,.68-s*.20);left=(-.98,.37,.68-s*.20);tip=None
   else:right=(-2.04,.35,1.0+s*.06);left=(-2.45,.30,1.0);tip=(-2.25,.73,.82)
   for side,hand in [(1,left),(-1,right)]:
    h=local(rig,hand);shoulder=(side*.225,0,1.35);elbow=(side*.30,(h.y)*.5,1.11+s*.15)
    pose_rod(rig['limbs'][(side,'upper')],shoulder,elbow,.078);pose_rod(rig['limbs'][(side,'fore')],elbow,h,.058);rig['hands'][side].location=h
   tools=[]
   if action=='forge':
    pose_rod(hammer,right,tip,.021);head.location=tip;tools=[hammer,head];pose_rod(tongs,left,(.3,-.08,.9),.022);tools.append(tongs)
   elif action=='heat':pose_rod(tongs,right,tip,.022);tools=[tongs]
   name=role+'_'+action+str(frame);render(name,rig['parts']+tools,point(feet)['y'],point(feet));hands_meta[name]={'left':point(left),'right':point(right),'contact':point(tip) if tip else point(right)}

fixtures=[ground_box(-3.08,.5,-1.43,2.17),ground_box(-1.42,.4,-.1,1.52),ground_box(-.04,-.37,.98,.20),ground_box(-3.2,-2.35,-2,-1.35),ground_box(1.85,-2.35,3.07,-1.30),ground_box(2.12,1.58,3.14,2.05),ground_box(1.6,.28,2.2,.75)]
points={k:point(v) for k,v in {'door':(0,-3.55,0),'anvil':stations['forge'],'bellows':stations['bellows'],'furnace':stations['heat'],'tool':(2.62,1.25,0),'input':(-2.6,-2.78,0),'output':(2.45,-2.78,0),'seat':(1.9,-.08,0),'inputSurface':(-2.6,-1.85,.28),'outputSurface':(2.45,-1.85,.84),'anvilSurface':(.3,-.08,.92),'fire':(-2.25,.66,.86),'sign':(1.0,2.40,1.94)}.items()}
contract={'version':1,'canvas':[760,680],'box':[190,170],'pixelsPerUnit':4,'frames':6,'pieces':records,'points':points,'fixtures':fixtures,'floor':ground_box(-3.5,-3.3,3.5,2.5),'wall':ground_box(-3.7,2.5,3.7,2.85),'hands':hands_meta}
(OUT/'contract.json').write_text(json.dumps(contract,indent=2),encoding='utf-8')
print('SMITHY_BAKED',len(records),flush=True)
