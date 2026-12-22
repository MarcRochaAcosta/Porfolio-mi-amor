"""Render de la Casa Ejemplo con Blender (Cycles).  Antes: python dev/tools/volcado.py
   blender -b -P dev/blender/noa.py -- TAREAS.json
TAREAS = [{"out": ruta.png, "w":, "h":, "n": muestras, "pose": {p,t,f}, "modo": "recorrido|maqueta|obra|cocina|estancia", ...}]
Sistema: three.js (x, y arriba, z) -> Blender (x, -z, y)."""
import bpy, sys, json, os, math, base64, time, tempfile
import numpy as np
from mathutils import Matrix, Vector
D = os.path.join(os.environ.get("NOA_TMP") or os.path.join(tempfile.gettempdir(), "noa"), "blender")
ESC = os.environ.get("ESCENA", "casa")                     # casa (Casa Ejemplo) o cocina (modelo de Noa)
J = json.load(open(os.path.join(D, f"{ESC}.json"), encoding="utf8")); BIN = np.memmap(os.path.join(D, f"{ESC}.bin"), dtype=np.uint8, mode="r")
jobs = json.load(open(sys.argv[sys.argv.index("--") + 1], encoding="utf8"))
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
arr = lambda r, t: np.frombuffer(BIN[r[0]:r[0] + r[1] * 4].tobytes(), dtype=t)
V = lambda p: Vector((p[0], -p[2], p[1]))

# ---------- materiales ----------
def image(name, data, color):
    f = os.path.join(D, f"{name}.png" if ESC == "casa" else f"{ESC}_{name}.png"); open(f, "wb").write(base64.b64decode(data.split(",")[1])); im = bpy.data.images.load(f); im.colorspace_settings.name = "sRGB" if color else "Non-Color"; return im
def material(n, m, name=None):
    M = bpy.data.materials.new(name or n); M.use_nodes = True; N, L = M.node_tree.nodes, M.node_tree.links; b = N["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*m["color"], 1); b.inputs["Roughness"].default_value = m["rough"]; b.inputs["Metallic"].default_value = m["metal"]
    def tex(data, rep, tag, color):
        t = N.new("ShaderNodeTexImage"); t.image = image(f"{n}_{tag}", data, color); mp = N.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = (*rep, 1); uv = N.new("ShaderNodeUVMap"); L.new(uv.outputs[0], mp.inputs[0]); L.new(mp.outputs[0], t.inputs[0]); return t
    if m.get("map"):
        t = tex(m["map"], m["rep"], "c", True); mix = N.new("ShaderNodeMix"); mix.data_type = "RGBA"; mix.blend_type = "MULTIPLY"; mix.inputs[0].default_value = 1; L.new(t.outputs[0], mix.inputs[6]); mix.inputs[7].default_value = (*m["color"], 1); 
        if n in ("oak", "front", "floor", "deck", "encimera", "puerta"): hs = N.new("ShaderNodeHueSaturation"); hs.inputs["Saturation"].default_value = 0.72; hs.inputs["Value"].default_value = 1.18; L.new(mix.outputs[2], hs.inputs["Color"]); L.new(hs.outputs[0], b.inputs["Base Color"])
        else: L.new(mix.outputs[2], b.inputs["Base Color"])
    if m.get("normal"):
        t = tex(m["normal"], m["nrep"], "n", False); nm = N.new("ShaderNodeNormalMap"); nm.inputs["Strength"].default_value = min(1, m["ns"]); L.new(t.outputs[0], nm.inputs["Color"]); L.new(nm.outputs[0], b.inputs["Normal"])
    def inst():                                              # color propio de cada hoja
        a = N.new("ShaderNodeVertexColor"); a.layer_name = "c"; return a.outputs[0]
    if m.get("inst"): L.new(inst(), b.inputs["Base Color"])
    if n == "hoja" or n.startswith("plant"):                 # la luz atraviesa las hojas
        tr = N.new("ShaderNodeBsdfTranslucent"); ad = N.new("ShaderNodeMixShader"); ad.inputs[0].default_value = 0.35; out = N["Material Output"]
        if m.get("inst"): L.new(inst(), tr.inputs[0])
        else: tr.inputs[0].default_value = (*[min(1, c * 1.6) for c in m["color"]], 1)
        L.new(b.outputs[0], ad.inputs[1]); L.new(tr.outputs[0], ad.inputs[2]); L.new(ad.outputs[0], out.inputs[0])
    if n == "sheer":
        tr, tp, a1, a2 = N.new("ShaderNodeBsdfTranslucent"), N.new("ShaderNodeBsdfTransparent"), N.new("ShaderNodeMixShader"), N.new("ShaderNodeMixShader"); a1.inputs[0].default_value = 0.6; a2.inputs[0].default_value = 0.3; tr.inputs[0].default_value = (0.95, 0.92, 0.86, 1)
        L.new(b.outputs[0], a1.inputs[1]); L.new(tr.outputs[0], a1.inputs[2]); L.new(a1.outputs[0], a2.inputs[1]); L.new(tp.outputs[0], a2.inputs[2]); L.new(a2.outputs[0], N["Material Output"].inputs[0])
    if n == "glass":                                         # vidrio plano: deja pasar la luz sin ruido
        tp, gl, fr, mx = N.new("ShaderNodeBsdfTransparent"), N.new("ShaderNodeBsdfGlossy"), N.new("ShaderNodeFresnel"), N.new("ShaderNodeMixShader"); gl.inputs["Roughness"].default_value = 0.02; fr.inputs[0].default_value = 1.35; tp.inputs[0].default_value = (0.97, 0.985, 0.98, 1)
        lp, sb = N.new('ShaderNodeLightPath'), N.new('ShaderNodeMath'); sb.operation = 'SUBTRACT'; sb.use_clamp = True; L.new(fr.outputs[0], sb.inputs[0]); L.new(lp.outputs['Is Shadow Ray'], sb.inputs[1]); ge, s2 = N.new('ShaderNodeNewGeometry'), N.new('ShaderNodeMath'); s2.operation = 'SUBTRACT'; s2.use_clamp = True; L.new(sb.outputs[0], s2.inputs[0]); L.new(ge.outputs['Backfacing'], s2.inputs[1]); L.new(s2.outputs[0], mx.inputs[0]); L.new(tp.outputs[0], mx.inputs[1]); L.new(gl.outputs[0], mx.inputs[2]); L.new(mx.outputs[0], N["Material Output"].inputs[0])
    if n == "mirror": b.inputs["Roughness"].default_value = 0.03; b.inputs["Metallic"].default_value = 1; b.inputs["Base Color"].default_value = (0.9, 0.9, 0.88, 1)
    if n in ("boucle", "seat", "linen", "terra", "teal", "rug"): b.inputs["Sheen Weight"].default_value = 0.25; b.inputs["Sheen Roughness"].default_value = 0.5
    return M
inst = {m["mat"] for m in J["meshes"] if m["c"]}
MAT = {n: material(n, {**m, "inst": n in inst}) for n, m in J["mats"].items()}
glow = MAT["glow"].node_tree.nodes["Principled BSDF"]; glow.inputs["Emission Color"].default_value = (1, 0.72, 0.42, 1)
PEND = MAT["pend"].node_tree.nodes["Principled BSDF"] if "pend" in MAT else None   # pantalla de la lámpara de la cocina: se enciende con el resto
if PEND: PEND.inputs["Emission Color"].default_value = (1, 0.74, 0.46, 1)
FUNDE = {}                                                   # línea del plano: se desvanece según se levanta la obra
if "linea" in MAT:
    N, L = MAT["linea"].node_tree.nodes, MAT["linea"].node_tree.links; tp, em, mx = N.new("ShaderNodeBsdfTransparent"), N.new("ShaderNodeEmission"), N.new("ShaderNodeMixShader"); em.inputs[0].default_value = (0.012, 0.11, 0.17, 1)
    L.new(tp.outputs[0], mx.inputs[1]); L.new(em.outputs[0], mx.inputs[2]); L.new(mx.outputs[0], N["Material Output"].inputs[0]); FUNDE["linea"] = mx.inputs[0]
def flat(name, f, rough=0.95):                               # materiales de obra: ladrillo y hormigón procedurales
    M = bpy.data.materials.new(name); M.use_nodes = True; N, L = M.node_tree.nodes, M.node_tree.links; f(N, L, N["Principled BSDF"]); N["Principled BSDF"].inputs["Roughness"].default_value = rough; return M
def brick(N, L, b):
    uv, t = N.new("ShaderNodeUVMap"), N.new("ShaderNodeTexBrick"); t.inputs["Scale"].default_value = 1; t.inputs["Brick Width"].default_value = 0.18; t.inputs["Row Height"].default_value = 0.075; t.inputs["Mortar Size"].default_value = 0.007
    t.inputs["Color1"].default_value = (0.5, 0.2, 0.11, 1); t.inputs["Color2"].default_value = (0.38, 0.14, 0.08, 1); t.inputs["Mortar"].default_value = (0.46, 0.41, 0.35, 1); L.new(uv.outputs[0], t.inputs[0]); L.new(t.outputs[0], b.inputs["Base Color"]); bp = N.new("ShaderNodeBump"); bp.invert = True; bp.inputs["Distance"].default_value = 0.01; L.new(t.outputs[1], bp.inputs["Height"]); L.new(bp.outputs[0], b.inputs["Normal"])
def concrete(N, L, b):
    tc, a, r = N.new("ShaderNodeTexCoord"), N.new("ShaderNodeTexNoise"), N.new("ShaderNodeValToRGB"); a.inputs["Scale"].default_value = 1.6; a.inputs["Detail"].default_value = 9; a.inputs["Roughness"].default_value = 0.62; r.color_ramp.elements[0].position = 0.3; r.color_ramp.elements[0].color = (0.25, 0.235, 0.215, 1); r.color_ramp.elements[1].position = 0.75; r.color_ramp.elements[1].color = (0.46, 0.44, 0.41, 1)
    L.new(tc.outputs["Object"], a.inputs[0]); L.new(a.outputs[0], r.inputs[0]); L.new(r.outputs[0], b.inputs["Base Color"])
BRICK, CONC = flat("ladrillo", brick), flat("hormigon", concrete, 0.85)

# ---------- mallas ----------
OBJ = []
for m in J["meshes"]:
    p, n, uv, ix = arr(m["p"], "f4").reshape(-1, 3), arr(m["n"], "f4").reshape(-1, 3), arr(m["uv"], "f4"), arr(m["i"], "u4").astype("i4"); p = np.stack([p[:, 0], -p[:, 2], p[:, 1]], 1); n = np.stack([n[:, 0], -n[:, 2], n[:, 1]], 1); nf = len(ix) // 3
    me = bpy.data.meshes.new(m["tag"] + "|" + m["mat"]); me.vertices.add(len(p)); me.vertices.foreach_set("co", p.ravel()); me.loops.add(len(ix)); me.loops.foreach_set("vertex_index", ix); me.polygons.add(nf); me.polygons.foreach_set("loop_start", np.arange(0, nf * 3, 3, dtype="i4"))
    me.uv_layers.new(name="UVMap").data.foreach_set("uv", uv.reshape(-1, 2)[ix].ravel())
    if m["c"]: c = arr(m["c"], "f4").reshape(-1, 3); me.color_attributes.new("c", "FLOAT_COLOR", "POINT").data.foreach_set("color", np.hstack([c, np.ones((len(c), 1), "f4")]).ravel())
    me.update(calc_edges=True); me.polygons.foreach_set("use_smooth", np.ones(nf, bool)); me.normals_split_custom_set_from_vertices(n); me.materials.append(MAT[m["mat"]]); o = bpy.data.objects.new(me.name, me); sc.collection.objects.link(o); OBJ.append((o, m["tag"], m["mat"])); o.visible_shadow = m["mat"] != "linea"

# ---------- luz: cielo físico + lámparas ----------
W = bpy.data.worlds.new("cielo"); sc.world = W; W.use_nodes = True; bg = W.node_tree.nodes["Background"]; sky = W.node_tree.nodes.new("ShaderNodeTexSky"); sky.sky_type = "NISHITA"; W.node_tree.links.new(sky.outputs[0], bg.inputs[0]); sky.sun_disc = False; sky.air_density = 1.0; sky.dust_density = 1.6
LAMP = []
for l in J["lights"]:
    d = bpy.data.lights.new("lampara", "POINT"); d.color = (1, 0.74, 0.46); d.shadow_soft_size = 0.06; o = bpy.data.objects.new("lampara", d); o.location = V([l["x"], l["y"] - 0.1, l["z"]]); sc.collection.objects.link(o); LAMP.append((o, l))
SOL = bpy.data.objects.new("sol", bpy.data.lights.new("sol", "SUN")); sc.collection.objects.link(SOL); SOL.data.angle = math.radians(1.4)
# dirección del sol (ejes de three.js), fuerza, color · fuerza del cielo
LUZ = {"day": ((-0.62, 0.42, 0.66), 5.5, (1, 0.83, 0.62), 0.30), "set": ((-0.78, 0.22, 0.57), 3.4, (1, 0.6, 0.32), 0.22), "night": ((0.4, 0.7, -0.5), 0.035, (0.55, 0.68, 1), 0.012)}
if ESC == "cocina": LUZ.update(day=((-0.80, 0.66, 0.34), 5.2, (1, 0.87, 0.70), 0.22), set=((-0.86, 0.27, 0.42), 3.2, (1, 0.6, 0.34), 0.15), night=((-0.5, 0.7, 0.5), 0.05, (0.62, 0.72, 1), 0.02))
def sol(luz, hacia=None, t=0):                               # hacia/t: paso continuo de una hora a otra
    d, i, c, cielo = LUZ[luz]
    if hacia: a, b = LUZ[luz], LUZ[hacia]; m = lambda x, y: x + (y - x) * t; g = lambda x, y: x * (y / x) ** t; d, i, c, cielo = [m(x, y) for x, y in zip(a[0], b[0])], g(a[1], b[1]), [m(x, y) for x, y in zip(a[2], b[2])], g(a[3], b[3])
    v = V(d).normalized(); SOL.rotation_euler = v.to_track_quat("Z", "Y").to_euler(); SOL.data.energy = i; SOL.data.color = c; sky.sun_elevation = math.asin(v.z) if luz != "night" else math.radians(20); sky.sun_rotation = math.atan2(v.x, v.y); bg.inputs[1].default_value = cielo

# refuerzo de luz de cielo en cada hueco (como los paneles de un fotógrafo de interiores); no se ven en cámara
HUECO = []; HX, HZ = (0.6, 10.8), (0.6, 9.0)
for w in J["windows"] + ([] if ESC != "casa" else [{"lv": "g", "ax": "z", "line": 10.8, "mid": 7.0, "len": 2.0, "door": 1}, {"lv": "u", "ax": "z", "line": 10.8, "mid": 7.0, "len": 2.0, "door": 1}]):
    a, b = HX if w["ax"] == "z" else HZ; s = 1 if abs(w["line"] - a) < 0.01 else -1 if abs(w["line"] - b) < 0.01 else 0
    if not s: continue
    h = 2.0 if w.get("door") else 1.15; y = (2.8 if w["lv"] == "u" else 0) + (1.02 if w.get("door") else 1.5); d = bpy.data.lights.new("hueco", "AREA"); d.shape = "RECTANGLE"; d.size = w["len"] * 0.95; d.size_y = h; o = bpy.data.objects.new("hueco", d)
    q = [w["line"] + s * 0.1, y, w["mid"]] if w["ax"] == "z" else [w["mid"], y, w["line"] + s * 0.1]; n = V([s, -0.15, 0] if w["ax"] == "z" else [0, -0.15, s]); o.location = V(q); o.rotation_euler = (-n).to_track_quat("Z", "Y").to_euler(); o.visible_camera = o.visible_glossy = False; sc.collection.objects.link(o); HUECO.append((o, w["len"] * h, w["lv"]))

# fondo de estudio para la cocina: suelo y pared del mismo color, que solo ve la cámara
FONDO = None
if ESC != "casa":
    n = W.node_tree; em, lp, mx = n.nodes.new("ShaderNodeBackground"), n.nodes.new("ShaderNodeLightPath"), n.nodes.new("ShaderNodeMixShader"); n.links.new(lp.outputs["Is Camera Ray"], mx.inputs[0]); n.links.new(bg.outputs[0], mx.inputs[1]); n.links.new(em.outputs[0], mx.inputs[2]); n.links.new(mx.outputs[0], n.nodes["World Output"].inputs[0]); FONDO = em
    me = bpy.data.meshes.new("mesa"); me.from_pydata([(-60, -60, 0), (60, -60, 0), (60, 60, 0), (-60, 60, 0)], [], [(0, 1, 2, 3)]); o = bpy.data.objects.new("mesa", me); o.location.z = -0.004; sc.collection.objects.link(o); o.is_shadow_catcher = False
    M = bpy.data.materials.new("mesa"); M.use_nodes = True; N, L = M.node_tree.nodes, M.node_tree.links; N["Principled BSDF"].inputs["Base Color"].default_value = (0.74, 0.66, 0.54, 1); N["Principled BSDF"].inputs["Roughness"].default_value = 1; N["Principled BSDF"].inputs["Specular IOR Level"].default_value = 0
    g, v, rp, bk, mk = N.new("ShaderNodeNewGeometry"), N.new("ShaderNodeVectorMath"), N.new("ShaderNodeMapRange"), N.new("ShaderNodeEmission"), N.new("ShaderNodeMixShader"); v.operation = "LENGTH"; L.new(g.outputs["Position"], v.inputs[0]); L.new(v.outputs["Value"], rp.inputs[0]); rp.inputs[1].default_value = 4.5; rp.inputs[2].default_value = 15; rp.interpolation_type = "SMOOTHSTEP"
    L.new(rp.outputs[0], mk.inputs[0]); L.new(N["Principled BSDF"].outputs[0], mk.inputs[1]); L.new(bk.outputs[0], mk.inputs[2]); L.new(mk.outputs[0], N["Material Output"].inputs[0]); me.materials.append(M); HORIZ = bk
CAJA = J.get("piezas", {}); FIJO = Matrix.Identity(4)
cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam")); sc.collection.objects.link(cam); sc.camera = cam; cam.data.sensor_fit = "VERTICAL"; cam.data.clip_start = 0.05; cam.data.clip_end = 500
r = sc.render; r.engine = "CYCLES"; c = sc.cycles; r.use_persistent_data = True; r.image_settings.file_format = "PNG"
prefs = bpy.context.preferences.addons["cycles"].preferences; dev = os.environ.get("DEV", "CUDA")
if dev != "CPU":
    prefs.compute_device_type = dev; prefs.get_devices()
    for x in prefs.devices: x.use = x.type == dev or (os.environ.get("HIBRIDO") == "1" and x.type == "CPU")
    c.device = "GPU"; print("GPU", [(x.name, x.use) for x in prefs.devices], flush=True)
c.use_denoising = True; c.denoiser = "OPENIMAGEDENOISE"; c.denoising_input_passes = "RGB_ALBEDO_NORMAL"; c.denoising_prefilter = "FAST"; c.use_adaptive_sampling = True; c.adaptive_threshold = 0.03; c.max_bounces = 7; c.diffuse_bounces = 4; c.glossy_bounces = 3; c.transparent_max_bounces = 12; c.transmission_bounces = 4; c.caustics_reflective = c.caustics_refractive = False; c.sample_clamp_indirect = 4; c.blur_glossy = 1; c.use_light_tree = True
sc.view_settings.view_transform = "AgX"; sc.view_settings.look = "AgX - Medium High Contrast"
SOFT = {"boucle", "linen", "terra", "teal", "seat", "sheer", "rug", "plant", "plant2", "pot", "ceram", "clay", "white"}
# luz de techo de una estancia suelta: de noche en todas; de día solo en las que no tienen ventana
TECHO = bpy.data.objects.new("techo", bpy.data.lights.new("techo", "AREA")); sc.collection.objects.link(TECHO); TECHO.data.size = 0.9; TECHO.data.color = (1, 0.8, 0.58); TECHO.visible_camera = TECHO.visible_glossy = False
def rama(j):
    modo = j.get("modo", "recorrido"); lv = j.get("lv", "g"); fase = j.get("fase", 9)
    for o, tag, mat in OBJ:
        hide, M, z = False, MAT[mat], 0.0; s = tag.split(".")
        if modo == "recorrido" and j.get("e", 0) > 0:
            if tag == "roof": z = j["e"] * 9; hide = j["e"] > 0.98
            if tag in ("u.ceil", "u.viga"): hide = j["e"] >= 0.3
        if modo == "montaje":                                # película: cada etiqueta con su sitio (x, y, z) y su escala, que nace del pie de la pieza
            e = j["piezas"].get(tag, j["piezas"].get(s[0], [0, 0, 0, 1, 1])) if not (j.get("tapas") and tag in j["tapas"]) else j["tapas"][tag]; x, y, zz, k, kz = e; hide = k <= 0 or kz <= 0; b = CAJA.get(tag, [0] * 6); cx, cy, cz = (b[0] + b[3]) / 2, -(b[2] + b[5]) / 2, b[1]
            o.matrix_world = Matrix.Translation((x + cx, -zz + cy, y + cz)) @ Matrix.Diagonal((max(k, 1e-3), max(k, 1e-3), max(kz, 1e-3), 1)) @ Matrix.Translation((-cx, -cy, -cz))
        if modo == "maqueta": hide = tag == "roof" or (lv == "g" and s[0] == "u") or tag in (lv + ".ceil", lv + ".viga")
        if modo == "obra" and s[0] == "g":
            furn = s[1] == "furn"; soft = mat in SOFT or mat.startswith(("book", "art"))
            if fase <= 1: hide |= s[1] == "viga" or mat in ("frame", "glass"); M = BRICK if mat in ("wall", "outer") and s[1] == "shell" else CONC if mat == "ceil" or s[1] == "stairs" else M
            if fase <= 2 and mat in ("floor", "tile"): M = CONC
            if (fase <= 3 and furn) or (fase == 4 and furn and soft) or (fase <= 4 and mat == "sheer") or mat in ("plant", "plant2", "pot"): hide = True   # la planta queda pegada a la cámara
        if modo == "cocina" and mat in j["mat"]: M = ALT[(j["acabado"], mat)]
        hide = bool(hide)
        if o.hide_render != hide: o.hide_render = bool(hide)
        if o.material_slots[0].material != M: o.material_slots[0].material = M
        if modo != "montaje" and o.location.z != z: o.location.z = z
ALT = {}
for j in jobs:
    for mat, v in (j.get("mat") or {}).items():
        k = (j["acabado"], mat)
        if k in ALT: continue
        q = dict(J["mats"][mat]); h = v["c"]; q["color"] = [((x / 255 + 0.055) / 1.055) ** 2.4 if x > 10 else x / 3294.6 for x in (h >> 16, h >> 8 & 255, h & 255)]; q["rough"] = v.get("r", q["rough"])
        if v.get("liso"): q["map"] = q["normal"] = None
        ALT[k] = material(mat, q, f"{mat}-{j['acabado']}")
def exposicion(j):                                           # como el fotómetro de una cámara: pasada pequeña y media logarítmica
    f = os.path.join(D, "medir.exr"); r.resolution_x, r.resolution_y = (160, 90) if j["w"] > j["h"] else (90, 160); c.samples = 24; c.use_denoising = False; r.image_settings.file_format = "OPEN_EXR"; r.filepath = f; bpy.ops.render.render(write_still=True)
    im = bpy.data.images.load(f); px = np.empty(len(im.pixels), "f4"); im.pixels.foreach_get(px); bpy.data.images.remove(im); px = px.reshape(-1, 4); lu = px[:, 0] * 0.2126 + px[:, 1] * 0.7152 + px[:, 2] * 0.0722; r.image_settings.file_format = "PNG"; c.use_denoising = True
    return math.log2(j.get("key", 0.17) / math.exp(float(np.mean(np.log(lu + 1e-4)))))
if os.environ.get("PROF"):                                   # PROF=carpeta: distancia de cada punto de la imagen (para el mapa de movimiento exacto); atraviesa cristales y visillos
    dg = bpy.context.evaluated_depsgraph_get(); PASA = {o.name for o, tag, mat in OBJ if mat in ("glass", "sheer")}; t0 = time.time()
    for n, j in enumerate(jobs):
        P = j["pose"]; p, t = V(P["p"]), V(P["t"]); R = (t - p).to_track_quat("-Z", "Y").to_matrix(); w, h = j["w"], j["h"]; th = math.tan(math.radians(P["f"]) / 2); Z = np.full((h, w), 400.0, "f4")
        for y in range(h):
            for x in range(w):
                d = (R @ Vector(((2 * (x + 0.5) / w - 1) * th * w / h, (1 - 2 * (y + 0.5) / h) * th, -1))).normalized(); a = p
                for _ in range(12):
                    ok, q, _n, _i, ob, _m = sc.ray_cast(dg, a, d)
                    if not ok: break
                    if ob.name not in PASA: Z[y, x] = (q - p).length; break
                    a = q + d * 0.004
        np.save(os.path.join(os.environ["PROF"], j["out"]), Z); print("LISTO", n + 1, len(jobs), round(time.time() - t0, 1), flush=True)
    sys.exit(0)
if os.environ.get("VISTO"):                                  # VISTO="x,z,radio,alto;…": dice qué imágenes ven ese rincón (para repetir solo esas si cambia un mueble)
    from bpy_extras.object_utils import world_to_camera_view as wcv
    dg = bpy.context.evaluated_depsgraph_get(); PASA = {o.name for o, tag, mat in OBJ if mat in ("glass", "sheer") or tag == "roof" or tag in ("u.ceil", "u.viga")}; Q = []
    for z0 in os.environ["VISTO"].split(";"):
        x, z, R, H = map(float, z0.split(",")); Q += [V([x + math.cos(a) * R * q, H * h, z + math.sin(a) * R * q]) for a in [i * math.pi / 4 for i in range(8)] for q in (0.5, 1) for h in (0.1, 0.4, 0.7, 1)]
    for j in jobs:
        P = j["pose"]; cam.data.angle = math.radians(P["f"]); p, t = V(P["p"]), V(P["t"]); cam.location = p; cam.rotation_euler = (t - p).to_track_quat("-Z", "Y").to_euler(); r.resolution_x, r.resolution_y = j["w"], j["h"]; bpy.context.view_layer.update(); n = 0
        for q in Q:
            s = wcv(sc, cam, q)
            if not (0 <= s.x <= 1 and 0 <= s.y <= 1 and s.z > 0): continue
            a = p.copy(); d = (q - p).normalized(); libre = True
            for _ in range(30):
                ok, h, _n, _i, ob, _m = sc.ray_cast(dg, a, d, distance=max(0.0, (q - a).length - 0.02))
                if not ok: break
                if ob.name not in PASA: libre = False; break
                a = h + d * 0.004
            n += libre
        if n: print("VE", j["out"], n, flush=True)
    sys.exit(0)
if os.environ.get("LEVANTA"): f = os.path.join(os.path.dirname(os.path.abspath(__file__)), "levanta.py"); exec(compile(open(f, encoding="utf8").read(), f, "exec"))   # la casa en obra, con la cámara quieta
medidas = {}
for k, j in enumerate(jobs):
    if j.get("seguir") and os.path.exists(j["out"]): continue
    t0 = time.time(); rama(j); P = j["pose"]; cam.data.angle = math.radians(P["f"]); p, t = V(P["p"]), V(P["t"]); cam.location = p; cam.rotation_euler = (t - p).to_track_quat("-Z", "Y").to_euler(); cam.data.shift_x, cam.data.shift_y = j.get("corre", (0, 0))
    sol(j.get("luz", "day"), j.get("hacia"), j.get("t", 0)); on = j.get("lamp", 0); glow.inputs["Emission Strength"].default_value = 14 * on + 0.4
    if PEND: PEND.inputs["Emission Strength"].default_value = 1.6 * on
    for k2, e in FUNDE.items(): e.default_value = j.get("linea", 0)
    if FONDO:
        col = (*[a + (b - a) * j.get("noche", 0) for a, b in zip((0.86, 0.76, 0.62), (0.021, 0.016, 0.0125))], 1); fz = 2 ** -j.get("ev", 0)
        for e in (FONDO, HORIZ): e.inputs[0].default_value = col; e.inputs[1].default_value = fz * j.get("fondo", 1)
    for o, l in LAMP: o.data.energy = {"pend": 34, "floor": 28}.get(l["kind"], 22) * on; o.hide_render = on == 0 or (j.get("modo") == "maqueta" and l["lv"] != j["lv"])
    for o, A, lv in HUECO: k2, col = {"day": (9, (1, 0.95, 0.87)), "set": (2.2, (1, 0.72, 0.5)), "night": (0.02, (0.6, 0.7, 1))}[j.get("luz", "day")]; o.data.energy = A * k2; o.data.color = col; o.data.energy *= j.get("hueco", 1); o.hide_render = j.get("modo") == "maqueta" or j.get("hueco", 1) <= 0
    t = j.get("techo"); TECHO.hide_render = not t; cam.data.clip_start = j.get("cerca", 0.05)
    if t: TECHO.location = V(t[:3]); TECHO.data.energy = t[3]
    c.seed = 7; r.resolution_percentage = 100; ev = j["ev"] if "ev" in j else exposicion(j); medidas[j["out"]] = ev
    if j.get("medir"): continue
    if j.get("pano"):                                        # 360°: misma posición y rumbo que la cámara normal, con el horizonte recto
        q = V([P["t"][0], P["p"][1], P["t"][2]]); cam.rotation_euler = (q - p).to_track_quat("-Z", "Y").to_euler(); cam.data.type = "PANO"
        (cam.data if hasattr(cam.data, "panorama_type") else cam.data.cycles).panorama_type = "EQUIRECTANGULAR"
    r.resolution_x, r.resolution_y = j["w"], j["h"]; c.samples = j["n"]; sc.view_settings.exposure = ev; r.filepath = j["out"]; bpy.ops.render.render(write_still=True); cam.data.type = "PERSP"; print("LISTO", k + 1, len(jobs), os.path.basename(j["out"]), f"ev {ev:.2f}", round(time.time() - t0, 1), flush=True)
json.dump(medidas, open(os.path.join(D, "medidas.json"), "w"))
