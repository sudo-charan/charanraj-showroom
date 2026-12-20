"""Run with blender -b -P art/window.py from the repository root."""
import bpy, math,os
from math import sin,cos,pi
bpy.ops.wm.read_factory_settings(use_empty=True)
def material(name,tone,metal,rough,glow=0):
 m=bpy.data.materials.new(name)
 m.use_nodes=True
 b=m.node_tree.nodes.get('Principled BSDF')
 b.inputs['Base Color'].default_value=(*tone,1)
 b.inputs['Metallic'].default_value=metal
 b.inputs['Roughness'].default_value=rough
 b.inputs['Emission Color'].default_value=(*tone,1)
 b.inputs['Emission Strength'].default_value=glow
 return m
gold=material('Aged gilding',(.59,.32,.105),.77,.24)
blue=material('Cobalt',(.028,.11,.24),.14,.3,1.5)
amber=material('Honey',(.91,.39,.065),.2,.24,1.8)
ruby=material('Garnet',(.35,.016,.026),.2,.2,1.1)
def stroke(points,width):
 c=bpy.data.curves.new('Filigree','CURVE');c.dimensions='3D';c.bevel_depth=width;c.bevel_resolution=1
 p=c.splines.new('POLY');p.points.add(len(points)-1)
 for v,(x,z) in zip(p.points,points):v.co=(x,-.05,z,1)
 p.use_cyclic_u=True
 o=bpy.data.objects.new('Lead',c);bpy.context.collection.objects.link(o);c.materials.append(gold)
def pane(points,m):
 mesh=bpy.data.meshes.new('Pane');mesh.from_pydata([(x,0,z) for x,z in points],[],[list(range(len(points)))])
 o=bpy.data.objects.new('Glass',mesh);bpy.context.collection.objects.link(o);mesh.materials.append(m)
def ring(r):return [(r*cos(i*pi/32),r*sin(i*pi/32)) for i in range(64)]
for r in (1.96,1.83,1.49,.4,.31):stroke(ring(r),.04 if r>1.9 else .022)
pane(ring(.3),amber)
for i in range(16):
 a=i*pi/8
 petals=[(.95+.54*cos(t),.175*sin(t)) for t in [j*pi/9 for j in range(18)]]
 pts=[(x*cos(a)-z*sin(a),x*sin(a)+z*cos(a)) for x,z in petals]
 pane(pts,blue if i%2 else ruby);stroke(pts,.018)
 pts=[(r*cos(a+t),r*sin(a+t)) for r,t in [(1.5,0),(1.66,-.16),(1.82,0),(1.66,.16)]]
 pane(pts,amber if i%2 else blue);stroke(pts,.022)
bpy.ops.object.select_all(action='SELECT');bpy.context.view_layer.objects.active=list(bpy.context.scene.objects)[0]
bpy.ops.object.convert(target='MESH');bpy.ops.object.join()
bpy.ops.export_scene.gltf(filepath=os.path.abspath('public/assets/rose.glb'),export_format='GLB')
