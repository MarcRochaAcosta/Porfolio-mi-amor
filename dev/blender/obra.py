"""La cocina original de Noa en obra, con la cámara quieta (como los reels de chriscameron.mov y ramanstudio_ca).
   Antes: python dev/tools/volcado.py cocina      Lo lanza: python dev/tools/obra.py
   blender -b -P dev/blender/obra.py -- TAREAS.json
   TAREAS = [{"out", "w", "h", "n": muestras, "fase": 1-7, "cam": {p, t, f}, "datos": "pos|nor|id" (opcional)}]
   Fases: 1 obra en bruto · 2 paredes, techo y ventana · 3 suelo, puerta y mecanismos · 4 muebles · 5 piezas · 6 tarde con luz · 7 noche
   Sistema: three.js (x, y arriba, z) -> Blender (x, -z, y). Los materiales los ponemos nosotros: el modelo no trae ninguno."""
import bpy, sys, json, os, math, time, tempfile
import numpy as np
from mathutils import Vector
D = os.path.join(os.environ.get("NOA_TMP") or os.path.join(tempfile.gettempdir(), "noa"), "blender")
J = json.load(open(os.path.join(D, "cocina.json"), encoding="utf8")); BIN = np.memmap(os.path.join(D, "cocina.bin"), dtype=np.uint8, mode="r")
jobs = json.load(open(sys.argv[sys.argv.index("--") + 1], encoding="utf8"))
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
arr = lambda r, t: np.frombuffer(BIN[r[0]:r[0] + r[1] * 4].tobytes(), dtype=t)
V = lambda p: Vector((p[0], -p[2], p[1]))
def lin(h): h = h.lstrip("#"); return tuple(((int(h[i:i + 2], 16) / 255 + 0.055) / 1.055) ** 2.4 for i in (0, 2, 4)) + (1,)

# ---------- materiales ----------
def nuevo(name, color="#ffffff", rough=0.5, metal=0.0, **kw):
    M = bpy.data.materials.new(name); M.use_nodes = True; b = M.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = lin(color); b.inputs["Roughness"].default_value = rough; b.inputs["Metallic"].default_value = metal
    for k, v in kw.items(): b.inputs[k].default_value = v
    return M
def nodos(M): return M.node_tree.nodes, M.node_tree.links, M.node_tree.nodes["Principled BSDF"]
def coord(N, L, esc=(1, 1, 1), rot=(0, 0, 0)):               # coordenadas del objeto en metros (las mallas están en su sitio, sin transformar)
    tc, mp = N.new("ShaderNodeTexCoord"), N.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = esc; mp.inputs["Rotation"].default_value = rot; L.new(tc.outputs["Object"], mp.inputs[0]); return mp.outputs[0]
def ruido(N, L, v, s, det=6, rug=0.55):
    n = N.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = s; n.inputs["Detail"].default_value = det; n.inputs["Roughness"].default_value = rug; L.new(v, n.inputs[0]); return n
def rampa(N, L, x, a, b, pa=0.0, pb=1.0):
    r = N.new("ShaderNodeValToRGB"); e = r.color_ramp.elements; e[0].position, e[0].color, e[1].position, e[1].color = pa, lin(a), pb, lin(b); L.new(x, r.inputs[0]); return r.outputs[0]
def relieve(N, L, b, h, d=0.002, inv=False):
    bp = N.new("ShaderNodeBump"); bp.invert = inv; bp.inputs["Distance"].default_value = d; L.new(h, bp.inputs["Height"]); L.new(bp.outputs[0], b.inputs["Normal"])

def parquet():                                               # "Suelo con parquet", del propio modelo: lamas de roble de 1,4 × 0,18 m a junta perdida
    M = nuevo("parquet", rough=0.42); N, L, b = nodos(M); v = coord(N, L)
    br = N.new("ShaderNodeTexBrick"); br.offset = 0.37; br.inputs["Scale"].default_value = 1; br.inputs["Brick Width"].default_value = 1.4; br.inputs["Row Height"].default_value = 0.18; br.inputs["Mortar Size"].default_value = 0.0012; br.inputs["Mortar Smooth"].default_value = 0.3; br.inputs["Bias"].default_value = 0
    br.inputs["Color1"].default_value = lin("#b99b79"); br.inputs["Color2"].default_value = lin("#a58868"); br.inputs["Mortar"].default_value = lin("#5a3f2a"); L.new(v, br.inputs[0])
    veta = N.new("ShaderNodeTexWave"); veta.wave_type = "BANDS"; veta.bands_direction = "Y"; veta.inputs["Scale"].default_value = 3.2; veta.inputs["Distortion"].default_value = 7; veta.inputs["Detail"].default_value = 3; veta.inputs["Detail Scale"].default_value = 1.6
    mp = N.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = (0.35, 7, 1); L.new(v, mp.inputs[0]); L.new(mp.outputs[0], veta.inputs[0])
    mz = N.new("ShaderNodeMix"); mz.data_type = "RGBA"; mz.blend_type = "MULTIPLY"; mz.inputs[0].default_value = 0.22; L.new(br.outputs["Color"], mz.inputs[6]); L.new(rampa(N, L, veta.outputs["Fac"], "#9c8268", "#fff8ef", 0.2, 0.8), mz.inputs[7])
    L.new(mz.outputs[2], b.inputs["Base Color"]); rg = rampa(N, L, ruido(N, L, mp.outputs[0], 30).outputs[0], "#5e5e5e", "#8a8a8a"); L.new(rg, b.inputs["Roughness"]); relieve(N, L, b, br.outputs["Fac"], 0.0015, True); return M
def yeso(color="#ede7dd", name="yeso"):                      # pintura plástica mate sobre yeso
    M = nuevo(name, color, 0.88); N, L, b = nodos(M); n = ruido(N, L, coord(N, L), 60, 4); relieve(N, L, b, n.outputs[0], 0.0006)
    c = rampa(N, L, ruido(N, L, coord(N, L), 2.2, 3).outputs[0], color, "#e6dfd3", 0.3, 0.8); L.new(c, b.inputs["Base Color"]); return M
def ladrillo():                                              # tabique de ladrillo hueco doble, 24 × 11,5 cm
    M = nuevo("ladrillo", rough=0.92); N, L, b = nodos(M); v = coord(N, L)
    sep = N.new("ShaderNodeSeparateXYZ"); L.new(v, sep.inputs[0]); cmb = N.new("ShaderNodeCombineXYZ"); ad = N.new("ShaderNodeMath"); ad.operation = "ADD"; L.new(sep.outputs[0], ad.inputs[0]); L.new(sep.outputs[1], ad.inputs[1]); L.new(ad.outputs[0], cmb.inputs[0]); L.new(sep.outputs[2], cmb.inputs[1])
    br = N.new("ShaderNodeTexBrick"); br.offset = 0.5; br.inputs["Scale"].default_value = 1; br.inputs["Brick Width"].default_value = 0.25; br.inputs["Row Height"].default_value = 0.125; br.inputs["Mortar Size"].default_value = 0.009; br.inputs["Mortar Smooth"].default_value = 0.2; br.inputs["Bias"].default_value = 0
    br.inputs["Color1"].default_value = lin("#ab6a4a"); br.inputs["Color2"].default_value = lin("#95583b"); br.inputs["Mortar"].default_value = lin("#a59a8a"); L.new(cmb.outputs[0], br.inputs[0])
    n = ruido(N, L, v, 18, 8, 0.7); mz = N.new("ShaderNodeMix"); mz.data_type = "RGBA"; mz.blend_type = "MULTIPLY"; mz.inputs[0].default_value = 0.35; L.new(br.outputs["Color"], mz.inputs[6]); L.new(rampa(N, L, n.outputs[0], "#9a9a9a", "#ffffff", 0.3, 0.75), mz.inputs[7]); L.new(mz.outputs[2], b.inputs["Base Color"])
    mx = N.new("ShaderNodeMath"); mx.operation = "MULTIPLY"; L.new(br.outputs["Fac"], mx.inputs[0]); mx.inputs[1].default_value = -1; a2 = N.new("ShaderNodeMath"); a2.operation = "ADD"; L.new(mx.outputs[0], a2.inputs[0]); L.new(n.outputs[0], a2.inputs[1]); relieve(N, L, b, a2.outputs[0], 0.006); return M
def hormigon(name="hormigon", a="#8e877d", c="#b3aca1"):     # solera y forjado
    M = nuevo(name, rough=0.8); N, L, b = nodos(M); v = coord(N, L); n = ruido(N, L, v, 1.4, 9, 0.62); L.new(rampa(N, L, n.outputs[0], a, c, 0.3, 0.75), b.inputs["Base Color"])
    f = ruido(N, L, v, 90, 3); relieve(N, L, b, f.outputs[0], 0.0008); return M
def laca(name, color, rough=0.42):                           # frentes lacados mate: color plano con un velo de brillo
    M = nuevo(name, color, rough, **{"Coat Weight": 0.08, "Coat Roughness": 0.25}); N, L, b = nodos(M); relieve(N, L, b, ruido(N, L, coord(N, L), 140, 2).outputs[0], 0.00015); return M
def piedra(name="piedra"):                                   # cuarcita clara con vetas suaves (encimera y frente)
    M = nuevo(name, rough=0.18, **{"Coat Weight": 0.25, "Coat Roughness": 0.08}); N, L, b = nodos(M); v = coord(N, L, (1, 1, 1))
    w = N.new("ShaderNodeTexWave"); w.wave_type = "BANDS"; w.bands_direction = "DIAGONAL"; w.inputs["Scale"].default_value = 0.9; w.inputs["Distortion"].default_value = 14; w.inputs["Detail"].default_value = 6; w.inputs["Detail Scale"].default_value = 1.2; L.new(v, w.inputs[0])
    vr = N.new("ShaderNodeValToRGB"); e = vr.color_ramp.elements; e[0].position, e[0].color = 0.0, lin("#c9c1b5"); e[1].position, e[1].color = 0.05, lin("#efe9e0"); L.new(w.outputs["Fac"], vr.inputs[0])
    n = ruido(N, L, v, 3, 5); mz = N.new("ShaderNodeMix"); mz.data_type = "RGBA"; mz.blend_type = "MULTIPLY"; mz.inputs[0].default_value = 0.12; L.new(vr.outputs[0], mz.inputs[6]); L.new(rampa(N, L, n.outputs[0], "#d8d2c8", "#ffffff"), mz.inputs[7]); L.new(mz.outputs[2], b.inputs["Base Color"]); return M
def roble(name="roble", a="#b48f66", c="#c3a079", esc=(0.6, 9, 1), eje="Y"):   # madera maciza de la mesa y la puerta
    M = nuevo(name, rough=0.45); N, L, b = nodos(M); v = coord(N, L, esc)
    w = N.new("ShaderNodeTexWave"); w.wave_type = "BANDS"; w.bands_direction = eje; w.inputs["Scale"].default_value = 4; w.inputs["Distortion"].default_value = 9; w.inputs["Detail"].default_value = 4; w.inputs["Detail Scale"].default_value = 2; L.new(v, w.inputs[0])
    n = ruido(N, L, v, 2.5, 4); mz = N.new("ShaderNodeMix"); mz.data_type = "FLOAT"; mz.inputs[0].default_value = 0.45; L.new(w.outputs["Fac"], mz.inputs[2]); L.new(n.outputs[0], mz.inputs[3])   # veta suave, sin rayas de cebra
    L.new(rampa(N, L, mz.outputs[0], a, c, 0.25, 0.75), b.inputs["Base Color"]); return M
def vidrio():
    M = nuevo("vidrio"); N, L = M.node_tree.nodes, M.node_tree.links; out = N["Material Output"]; tp, gl, fr, mx = N.new("ShaderNodeBsdfTransparent"), N.new("ShaderNodeBsdfGlossy"), N.new("ShaderNodeFresnel"), N.new("ShaderNodeMixShader")
    gl.inputs["Roughness"].default_value = 0.02; fr.inputs[0].default_value = 1.5; tp.inputs[0].default_value = (0.96, 0.98, 0.97, 1); L.new(fr.outputs[0], mx.inputs[0]); L.new(tp.outputs[0], mx.inputs[1]); L.new(gl.outputs[0], mx.inputs[2]); L.new(mx.outputs[0], out.inputs[0]); return M
def emisor(name, color, fuerza):
    M = nuevo(name, color, 0.4); b = M.node_tree.nodes["Principled BSDF"]; b.inputs["Emission Color"].default_value = lin(color); b.inputs["Emission Strength"].default_value = fuerza; return M

MAT = dict(parquet=parquet(), yeso=yeso(), techo=yeso("#f1ede6", "techo"), ladrillo=ladrillo(), solera=hormigon(), forjado=hormigon("forjado", "#7f796f", "#a39c91"),
           verde=laca("verde", "#6f7a62"), crema=laca("crema", "#e8e0d2", 0.5), piedra=piedra(), roble=roble(), puerta=roble("puerta", "#a37b55", "#b28a63", (6, 1, 0.25), "X"), roble_claro=roble("roble_claro", "#c7a27a", "#d3b38d", (0.5, 0.5, 6), "Z"), terra=nuevo("terra", "#a9583c", 0.5, **{"Sheen Weight": 0.15}),
           negro=nuevo("negro", "#1b1b1c", 0.42, 0.55), negro_mate=nuevo("negro_mate", "#151515", 0.62, 0.2), carpinteria=nuevo("carpinteria", "#2d2c2a", 0.45, 0.4), cristal_placa=nuevo("placa", "#050506", 0.05, 0.0, **{"Coat Weight": 1, "Coat Roughness": 0.02}),
           grafito=nuevo("grafito", "#2a2928", 0.55), acero=nuevo("acero", "#c8c9c8", 0.28, 1.0), cromo=nuevo("cromo", "#eeeeee", 0.08, 1.0), blanco=nuevo("blanco", "#f2efe9", 0.4), vidrio=vidrio(),
           pantalla=nuevo("pantalla", "#e9e1d4", 0.55), latón=nuevo("laton", "#b8925a", 0.3, 1.0), led=emisor("led", "#ffd9a8", 0), bombilla=emisor("bombilla", "#ffcf96", 0))

# ---------- mallas, partidas en piezas sueltas cuando una malla mezcla materiales ----------
def partes(p, ix):                                           # componentes conexos de triángulos que comparten vértice
    k = np.round(p * 2000).astype(np.int64); _, inv = np.unique(k, axis=0, return_inverse=True); inv = inv.ravel(); par = np.arange(inv.max() + 1)
    def find(a):
        while par[a] != a: par[a] = par[par[a]]; a = par[a]
        return a
    t = inv[ix].reshape(-1, 3)
    for a, b, c in t: ra, rb, rc = find(a), find(b), find(c); par[rb] = ra; par[rc] = ra
    raiz = np.array([find(x) for x in t[:, 0]]); return raiz
OBJ = []
def objeto(nombre, tag, p, n, ix, mat):
    u, ix = np.unique(ix, return_inverse=True); ix = ix.astype("i4").ravel(); p, n = p[u], n[u]; nf = len(ix) // 3; me = bpy.data.meshes.new(nombre); me.vertices.add(len(p)); me.vertices.foreach_set("co", p.ravel()); me.loops.add(len(ix)); me.loops.foreach_set("vertex_index", ix); me.polygons.add(nf); me.polygons.foreach_set("loop_start", np.arange(0, nf * 3, 3, dtype="i4"))
    me.update(calc_edges=True); me.polygons.foreach_set("use_smooth", np.ones(nf, bool)); me.normals_split_custom_set_from_vertices(n); me.materials.append(MAT[mat]); o = bpy.data.objects.new(nombre, me); sc.collection.objects.link(o); OBJ.append(dict(o=o, tag=tag, mat=mat)); o.pass_index = len(OBJ); return o
def elige(tag, mat, caja, vol, i):                           # material de cada pieza suelta (caja: tamaño x, y, z en metros)
    if tag == "suelo": return "parquet"
    if tag.startswith("muro"): return "yeso"
    if tag in ("mueble10", "mueble5"): return "roble"                                   # mesa apoyada en la isla y su pie
    if tag in ("mueble2", "mueble3"): return "piedra"                                   # frente entre encimera y muebles altos
    if tag.startswith("mueble"): return "piedra" if mat == "encimera" else ("crema" if tag in ("mueble1", "mueble6", "mueble7", "mueble8") else "verde")
    if tag == "aparato6": return "cromo"                                                 # cafetera de palanca
    if tag.startswith("silla"): d = sorted(caja); return "terra" if d[0] < 0.05 and d[1] > 0.35 else "roble_claro"   # Penne: asiento de plástico y estructura de madera
    if tag == "lampara": return "pantalla" if i == 0 else "negro_mate"
    if tag == "foco": return "led"
    if tag == "puerta": return "puerta" if max(caja) > 0.5 else "acero"
    if tag == "ventana": d = sorted(caja); return "vidrio" if d[1] > 0.3 and (d[0] < 0.012 or (vol <= 12 and d[0] < 0.05)) else "carpinteria"   # vol: triángulos
    if tag == "mecanismo": return "blanco"
    return {"placa": "cristal_placa", "campana": "negro", "fregadero": "grafito", "cromo": "cromo"}.get(mat, "acero")
for m in J["meshes"]:
    if m["tag"] == "plano": continue
    p, n, ix = arr(m["p"], "f4").reshape(-1, 3), arr(m["n"], "f4").reshape(-1, 3), arr(m["i"], "u4").astype("i4"); p = np.stack([p[:, 0], -p[:, 2], p[:, 1]], 1); n = np.stack([n[:, 0], -n[:, 2], n[:, 1]], 1)
    if m["tag"] in ("silla0", "silla1", "silla2", "silla3", "lampara", "puerta", "ventana"):
        r = partes(p, ix); grupos = []
        for g in np.unique(r):
            tri = np.where(r == g)[0]; q = p[ix.reshape(-1, 3)[tri].ravel()]; c = q.max(0) - q.min(0); grupos.append((float(np.prod(c + 0.01)), tri, c.tolist()))
        grupos.sort(key=lambda x: -x[0])
        for i, (vol, tri, c) in enumerate(grupos):
            k = ix.reshape(-1, 3)[tri].ravel(); mat = elige(m["tag"], m["mat"], c, len(tri), i if m["tag"] != "lampara" else (0 if max(c) > 0.12 and min(c) > 0.04 else 1)); objeto(f"{m['tag']}.{i}", m["tag"], p, n, k, mat)
            if os.environ.get("PARTES"): print("PARTE", m["tag"], i, len(tri), [round(x, 3) for x in c], mat, flush=True)
    else:
        q = p; c = (q.max(0) - q.min(0)).tolist(); objeto(m["tag"] + "|" + m["mat"], m["tag"], p, n, ix, elige(m["tag"], m["mat"], c, 0, 0))

# ---------- lo que el modelo no tiene: techo, las dos paredes que faltan (solo para la luz) y el exterior ----------
S = J["piezas"]["suelo"]; X0, X1, Z0, Z1, Y0, YT = S[0], 1.85, -2.19, S[5], S[4], 2.6
def caja(nombre, a, b, mat, camara=True):                    # a, b: esquinas en ejes de three.js
    (x0, y0, z0), (x1, y1, z1) = a, b; vs = [V([x, y, z]) for x in (x0, x1) for y in (y0, y1) for z in (z0, z1)]
    me = bpy.data.meshes.new(nombre); me.from_pydata(vs, [], [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]); me.update(); me.materials.append(MAT[mat])
    o = bpy.data.objects.new(nombre, me); sc.collection.objects.link(o); o.visible_camera = camara; OBJ.append(dict(o=o, tag=nombre, mat=mat)); o.pass_index = len(OBJ); return o
caja("techo", (X0 - 4, YT, Z0 - 0.2), (2.25, YT + 0.25, Z1 + 4), "techo")                 # el techo sigue por encima de la cámara
# la cocina es parte de una sala más grande que también rodea la cámara: paredes del fondo y de la fachada que siguen, y dos cierres que solo ven la luz
caja("cierre_izq", (X0 - 4.25, Y0, Z0 - 0.2), (X0 - 4, YT, Z1 + 4.2), "yeso", False); caja("cierre_frente", (X0 - 4.2, Y0, Z1 + 4), (2.25, YT, Z1 + 4.25), "yeso", False)
caja("muro_mas", (X0 - 4, Y0, Z0 - 0.17), (X0 + 0.001, YT, Z0), "yeso"); caja("muro_mas_der", (1.85, Y0, Z1 - 0.001), (2.21, YT, Z1 + 4), "yeso")
caja("suelo_mas", (X0 - 4, Y0 - 0.2, Z0), (X0 + 0.001, Y0 - 0.001, Z1 + 4), "parquet"); caja("suelo_mas2", (X0, Y0 - 0.2, Z1 - 0.001), (1.86, Y0 - 0.001, Z1 + 4), "parquet")
PU = J["piezas"]["puerta"]                                     # pasillo detrás de la puerta: sin él se vería el exterior
caja("pasillo_suelo", (PU[0] - 0.6, Y0 - 0.2, Z0 - 2.6), (PU[3] + 0.6, Y0 - 0.001, Z0 - 0.17), "parquet"); caja("pasillo_fondo", (PU[0] - 0.6, Y0, Z0 - 2.85), (PU[3] + 0.6, YT, Z0 - 2.6), "yeso")
caja("pasillo_izq", (PU[0] - 0.85, Y0, Z0 - 2.6), (PU[0] - 0.6, YT, Z0 - 0.17), "yeso"); caja("pasillo_der", (PU[3] + 0.6, Y0, Z0 - 2.6), (PU[3] + 0.85, YT, Z0 - 0.17), "yeso"); caja("pasillo_techo", (PU[0] - 0.85, YT, Z0 - 2.85), (PU[3] + 0.85, YT + 0.2, Z0 - 0.17), "techo")
fuera = caja("fuera", (2.4, -0.4, -30), (40, -0.3, 30), "solera")    # el suelo de fuera, que se ve por la ventana
MAT_FUERA = nuevo("jardin", "#4f5a38", 0.9); fuera.data.materials[0] = MAT_FUERA
def follaje():                                               # lo que se ve por la ventana: jardín desenfocado, como en una foto de interiores
    M = nuevo("follaje"); N, L = M.node_tree.nodes, M.node_tree.links; v = coord(N, L); em = N.new("ShaderNodeEmission"); FOL.append(em)
    a = N.new("ShaderNodeTexVoronoi"); a.feature = "SMOOTH_F1"; a.inputs["Scale"].default_value = 1.1; a.inputs["Smoothness"].default_value = 1; L.new(v, a.inputs[0]); verde = rampa(N, L, a.outputs["Distance"], "#a9b77f", "#4f6b41", 0.05, 0.75)
    s = N.new("ShaderNodeSeparateXYZ"); L.new(v, s.inputs[0]); n = ruido(N, L, v, 0.5, 3); ad = N.new("ShaderNodeMath"); ad.operation = "MULTIPLY_ADD"; ad.inputs[1].default_value = 2.4; L.new(n.outputs[0], ad.inputs[0]); L.new(s.outputs[2], ad.inputs[2])
    c = N.new("ShaderNodeMapRange"); c.inputs[1].default_value = 3.6; c.inputs[2].default_value = 4.6; L.new(ad.outputs[0], c.inputs[0]); mz = N.new("ShaderNodeMix"); mz.data_type = "RGBA"; L.new(c.outputs[0], mz.inputs[0]); L.new(verde, mz.inputs[6]); mz.inputs[7].default_value = lin("#dfe9ee"); ti = N.new("ShaderNodeMix"); ti.data_type = "RGBA"; ti.blend_type = "MULTIPLY"; ti.inputs[0].default_value = 1; L.new(mz.outputs[2], ti.inputs[6]); FOL.append(ti); L.new(ti.outputs[2], em.inputs[0]); L.new(em.outputs[0], N["Material Output"].inputs[0]); return M
FOL = []; MAT["follaje"] = follaje(); telon = caja("telon", (13, -3, -26), (13.1, 14, 14), "follaje"); telon.visible_diffuse = telon.visible_glossy = telon.visible_shadow = False
for x in OBJ: x["base"] = x["o"].data.materials[0]

# ---------- luz: cielo, sol por la ventana, lámparas y tiras led ----------
W = bpy.data.worlds.new("cielo"); sc.world = W; W.use_nodes = True; bg = W.node_tree.nodes["Background"]; sky = W.node_tree.nodes.new("ShaderNodeTexSky"); sky.sky_type = "NISHITA"; W.node_tree.links.new(sky.outputs[0], bg.inputs[0]); sky.sun_disc = False; sky.air_density = 1.0; sky.dust_density = 1.4
SOL = bpy.data.objects.new("sol", bpy.data.lights.new("sol", "SUN")); sc.collection.objects.link(SOL); SOL.data.angle = math.radians(1.2)
VENT = J["piezas"]["ventana"]
def area(nombre, pos, mira, tam, color, camara=False):
    d = bpy.data.lights.new(nombre, "AREA"); d.shape = "RECTANGLE"; d.size, d.size_y = tam; d.color = color; o = bpy.data.objects.new(nombre, d); o.location = V(pos); o.rotation_euler = (V(mira) - V(pos)).to_track_quat("-Z", "Y").to_euler(); sc.collection.objects.link(o); o.visible_camera = o.visible_glossy = camara; return o
HUECO = area("hueco", [2.35, (VENT[1] + VENT[4]) / 2, (VENT[2] + VENT[5]) / 2], [0, (VENT[1] + VENT[4]) / 2, (VENT[2] + VENT[5]) / 2], (VENT[5] - VENT[2], VENT[4] - VENT[1]), (1, 0.96, 0.9))
RELLENO = area("relleno", [-3.6, 1.35, 4.4], [0.6, 1.75, -1.0], (3.0, 1.8), (1, 0.98, 0.96))   # luz de relleno detrás de la cámara, como un fotógrafo de interiores
LAMPS = []
for l in J["lights"]:
    d = bpy.data.lights.new("colgante", "POINT"); d.color = (1, 0.76, 0.5); d.shadow_soft_size = 0.05; o = bpy.data.objects.new("colgante", d); o.location = V([l["x"], l["y"] - 0.06, l["z"]]); sc.collection.objects.link(o); LAMPS.append(o)
F = J["piezas"]["foco"]; TIRA = area("tira", [(F[0] + F[3]) / 2 - 0.12, F[1] - 0.02, (F[2] + F[5]) / 2], [(F[0] + F[3]) / 2 - 0.12, 0, (F[2] + F[5]) / 2], (0.12, F[5] - F[2]), (1, 0.8, 0.56))
LUZ = {"dia": dict(sol=(0.8, 0.46, -0.38), fuerza=5.2, color=(1, 0.94, 0.86), cielo=0.35, hueco=16, relleno=120, lamp=0, fuera=1.5),          # sol de mañana: entra por la ventana y cruza el suelo hacia la cámara
       "tarde": dict(sol=(0.95, 0.24, -0.2), fuerza=6.5, color=(1, 0.55, 0.28), cielo=0.07, hueco=1.6, relleno=9, lamp=0.85, fuera=0.9),     # sol bajo y naranja, la sala ya en penumbra
       "noche": dict(sol=(0.5, 0.6, 0.6), fuerza=0.0, color=(0.6, 0.7, 1), cielo=0.006, hueco=0.08, relleno=0.12, lamp=1.35, fuera=0.012)}
def luz(k):
    L_ = LUZ[k]; v = V(L_["sol"]).normalized(); SOL.rotation_euler = v.to_track_quat("Z", "Y").to_euler(); SOL.data.energy = L_["fuerza"]; SOL.data.color = L_["color"]; SOL.hide_render = L_["fuerza"] <= 0
    sky.sun_elevation = math.asin(v.z) if k != "noche" else math.radians(-4); sky.sun_rotation = math.atan2(v.x, v.y); bg.inputs[1].default_value = L_["cielo"]
    HUECO.data.energy = L_["hueco"] * 2; HUECO.data.color = (0.97, 0.98, 1) if k == "dia" else (1, 0.7, 0.48) if k == "tarde" else (0.55, 0.65, 1); RELLENO.data.energy = L_["relleno"]; RELLENO.data.color = (1, 0.985, 0.965) if k == "dia" else (1, 0.86, 0.72)
    FOL[0].inputs[1].default_value = L_["fuera"]; FOL[1].inputs[7].default_value = (1, 1, 1, 1) if k == "dia" else (1, 0.5, 0.24, 1) if k == "tarde" else (0.5, 0.65, 1, 1)
    for o in LAMPS: o.data.energy = 30 * L_["lamp"]; o.hide_render = L_["lamp"] <= 0
    TIRA.data.energy = 26 * L_["lamp"]; TIRA.hide_render = L_["lamp"] <= 0
    MAT["led"].node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value = 18 * L_["lamp"]; MAT["bombilla"].node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value = 10 * L_["lamp"]
    pb = MAT["pantalla"].node_tree.nodes["Principled BSDF"]; pb.inputs["Emission Color"].default_value = (1, 0.78, 0.52, 1); pb.inputs["Emission Strength"].default_value = 1.2 * L_["lamp"]

# ---------- fases: qué se ve y con qué material ----------
MUEBLE = lambda t: t.startswith("mueble") and t not in ("mueble10", "mueble5")
def fase(k, pone=()):                                        # pone: piezas de la fase siguiente que ya están en su sitio (cada una llega sola)
    for x in OBJ:
        o, t = x["o"], x["tag"]; M = x["base"]; oculto = False
        if (t.startswith(("muro", "cierre", "pasillo_")) and "suelo" not in t and "techo" not in t) and k <= 1: M = MAT["ladrillo"]
        if t in ("techo", "pasillo_techo") and k <= 1: M = MAT["forjado"]
        if t.startswith(("suelo", "pasillo_suelo")) and k <= 2: M = MAT["solera"]
        if t == "ventana" and k <= 1: oculto = True
        if t in ("puerta", "mecanismo") and k <= 2: oculto = True
        if MUEBLE(t) and k <= 3: oculto = True
        if (t.startswith(("aparato", "silla")) or t in ("mueble10", "mueble5", "lampara", "foco")) and k <= 4: oculto = True
        if t in pone: oculto = False
        o.hide_render = oculto
        if o.data.materials[0] != M: o.data.materials[0] = M
    luz("dia" if k <= 5 else "tarde" if k == 6 else "noche")

# ---------- render ----------
cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam")); sc.collection.objects.link(cam); sc.camera = cam; cam.data.sensor_fit = "VERTICAL"; cam.data.clip_start = 0.05; cam.data.clip_end = 300
r = sc.render; r.engine = "CYCLES"; c = sc.cycles; r.use_persistent_data = True
prefs = bpy.context.preferences.addons["cycles"].preferences; dev = os.environ.get("DEV", "CUDA")
if dev != "CPU":
    prefs.compute_device_type = dev; prefs.get_devices()
    for x in prefs.devices: x.use = x.type == dev
    c.device = "GPU"
c.use_adaptive_sampling = True; c.adaptive_threshold = 0.025; c.max_bounces = 8; c.diffuse_bounces = 5; c.glossy_bounces = 4; c.transparent_max_bounces = 8; c.transmission_bounces = 4; c.caustics_reflective = c.caustics_refractive = False; c.sample_clamp_indirect = 6
DATOS = {}
def datos(k):                                                # material que pinta el dato en vez de la luz: posición, normal o pieza
    if k in DATOS: return DATOS[k]
    M = bpy.data.materials.new("datos_" + k); M.use_nodes = True; N, L = M.node_tree.nodes, M.node_tree.links; N.remove(N["Principled BSDF"]); em = N.new("ShaderNodeEmission"); L.new(em.outputs[0], N["Material Output"].inputs[0])
    g = N.new("ShaderNodeNewGeometry")
    if k == "pos":                                           # posición en ejes de three.js, +8 para que sea positiva
        s = N.new("ShaderNodeSeparateXYZ"); L.new(g.outputs["Position"], s.inputs[0]); cb = N.new("ShaderNodeCombineXYZ"); ng = N.new("ShaderNodeMath"); ng.operation = "MULTIPLY"; ng.inputs[1].default_value = -1; L.new(s.outputs[1], ng.inputs[0])
        for i, src in enumerate((s.outputs[0], s.outputs[2], ng.outputs[0])):
            a = N.new("ShaderNodeMath"); a.operation = "ADD"; a.inputs[1].default_value = 8; L.new(src, a.inputs[0]); L.new(a.outputs[0], cb.inputs[i])
        L.new(cb.outputs[0], em.inputs[0])
    elif k == "nor":
        vm = N.new("ShaderNodeVectorMath"); vm.operation = "MULTIPLY_ADD"; vm.inputs[1].default_value = (0.5, 0.5, 0.5); vm.inputs[2].default_value = (0.5, 0.5, 0.5); L.new(g.outputs["Normal"], vm.inputs[0]); L.new(vm.outputs[0], em.inputs[0])
    else:
        oi = N.new("ShaderNodeObjectInfo"); dv = N.new("ShaderNodeMath"); dv.operation = "DIVIDE"; dv.inputs[1].default_value = 1000; L.new(oi.outputs["Object Index"], dv.inputs[0]); cb = N.new("ShaderNodeCombineXYZ"); L.new(dv.outputs[0], cb.inputs[0]); L.new(cb.outputs[0], em.inputs[0])
    DATOS[k] = M; return M
if os.environ.get("MUNDO"): exec(compile(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "mundo.py"), encoding="utf8").read(), "mundo.py", "exec"))   # los modelos para recorrerlos en 3D
EV = float(os.environ.get("EV", "0"))
for n, j in enumerate(jobs):
    if os.path.exists(j["out"]) and not j.get("repite"): print("LISTO", n + 1, len(jobs), "ya estaba", flush=True); continue
    t0 = time.time(); fase(j["fase"], j.get("pone", ())); P = j["cam"]; cam.data.angle = math.radians(P["f"]); p, t = V(P["p"]), V(P["t"]); cam.location = p; cam.rotation_euler = (t - p).to_track_quat("-Z", "Y").to_euler(); cam.data.shift_x, cam.data.shift_y = P.get("shift", (0, 0))
    r.resolution_x, r.resolution_y, r.resolution_percentage = j["w"], j["h"], 100; r.filepath = j["out"]
    if j.get("datos"):
        bpy.context.view_layer.material_override = datos(j["datos"]); c.samples = 1; c.use_denoising = False; c.use_adaptive_sampling = False; c.filter_width = 0.01; c.max_bounces = 0
        sc.view_settings.view_transform = "Standard"; sc.view_settings.look = "None"; sc.view_settings.exposure = 0; r.image_settings.file_format = "OPEN_EXR"; r.image_settings.color_depth = "32"; r.image_settings.exr_codec = "ZIP"; r.dither_intensity = 0
        for x in OBJ:
            if not x["o"].visible_camera: x["o"].hide_render = True
        bg.inputs[1].default_value = 0                         # el cielo vale 0: pieza 0, sin posición
        json.dump({x["o"].pass_index: x["tag"] for x in OBJ}, open(os.path.join(D, "obra_ids.json"), "w"))
    else:
        bpy.context.view_layer.material_override = None; c.samples = j["n"]; c.use_denoising = True; c.denoiser = "OPENIMAGEDENOISE"; c.denoising_input_passes = "RGB_ALBEDO_NORMAL"; c.use_adaptive_sampling = True; c.filter_width = 1.5; c.max_bounces = 8
        sc.view_settings.view_transform = "AgX"; sc.view_settings.look = j.get("look", "AgX - Medium High Contrast"); sc.view_settings.exposure = j.get("ev", 0) + EV; r.image_settings.file_format = "PNG"; r.image_settings.color_depth = "16"; r.dither_intensity = 1
    c.seed = 11; bpy.ops.render.render(write_still=True); print("LISTO", n + 1, len(jobs), os.path.basename(j["out"]), round(time.time() - t0, 1), flush=True)
