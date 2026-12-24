"""Se ejecuta dentro de Blender: aligera las piezas de la cocina de Noa (TMP/blender/cocina.*, de volcado.py) para la maqueta de papel.
No cambia su forma: une vértices, quita aristas que no se ven y reduce las piezas curvas. Escribe TMP/blender/papel.json: triángulos y aristas vivas por pieza, en metros.
Con NOA_FINO=1 no reduce nada y escribe papel_fino.json, para las imágenes fijas (dibujos.py cocina)."""
import bpy, bmesh, json, math, os, tempfile
import numpy as np
D = os.path.join(os.environ.get("NOA_TMP") or os.path.join(tempfile.gettempdir(), "noa"), "blender"); J = json.load(open(os.path.join(D, "cocina.json"), encoding="utf8")); B = np.memmap(os.path.join(D, "cocina.bin"), dtype=np.uint8, mode="r")
META = {"silla": 2400, "aparato3": 1800, "aparato4": 1800, "aparato5": 900, "aparato6": 3200, "lampara": 1500, "mecanismo": 700, "ventana": 700, "puerta": 420, "foco": 120}; SAL = {}; FINO = bool(os.environ.get("NOA_FINO"))
for m in J["meshes"]:
    if m["mat"] == "linea": continue
    o, n = m["p"]; p = np.frombuffer(B[o:o + n * 4].tobytes(), np.float32).reshape(-1, 3); bm = bmesh.new(); vs = [bm.verts.new(q) for q in p.tolist()]
    for i in range(0, len(vs) - 2, 3): bm.faces.new(vs[i:i + 3])
    bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=0.0006); bmesh.ops.dissolve_degenerate(bm, edges=bm.edges[:], dist=0.0004)
    bmesh.ops.dissolve_limit(bm, angle_limit=math.radians(1.5), verts=bm.verts[:], edges=bm.edges[:]); bmesh.ops.triangulate(bm, faces=bm.faces[:])
    me = bpy.data.meshes.new("x"); bm.to_mesh(me); ob = bpy.data.objects.new("x", me); bpy.context.scene.collection.objects.link(ob); t0 = len(me.polygons); meta = next((v for k, v in META.items() if m["tag"].startswith(k)), 0)
    if meta and t0 > meta and not FINO:
        d = ob.modifiers.new("d", "DECIMATE"); d.ratio = meta / t0; me = bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get())); 
    bm.free(); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.triangulate(bm, faces=bm.faces[:]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); bm.normal_update(); lim = math.radians(38 if meta else 25)
    E = [e for e in bm.edges if (len(e.link_faces) != 2 or e.link_faces[0].normal.angle(e.link_faces[1].normal, 0) > lim) and e.calc_length() > (0.004 if FINO else 0.022 if meta else 0.015)]
    r = SAL.setdefault(m["tag"], []); r.append({"mat": m["mat"], "t": [round(c, 4) for f in bm.faces for v in f.verts for c in v.co], "e": [round(c, 4) for e in E for v in e.verts for c in v.co]}); print("PAPEL", m["tag"], m["mat"], n // 9, "→", len(bm.faces), "aristas", len(E)); bm.free()
json.dump(SAL, open(os.path.join(D, "papel_fino.json" if FINO else "papel.json"), "w"))
