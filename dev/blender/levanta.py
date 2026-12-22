"""La Casa Ejemplo en obra, con la cámara quieta: del solar al jardín.  Lo ejecuta noa.py (LEVANTA=1) con la casa ya cargada; lo lanza dev/tools/levanta.py
   TAREAS = [{"out", "w", "h", "n", "pose", "ev", "estado": nombre de E, "datos": "pos|nor|id" (opcional)}]
   El último estado es la casa acabada: el mismo encuadre y la misma luz que el fotograma 0 de la película (assets/cine/casa), para que una obra enlace con la otra.
   Aquí se añade lo que la casa no tiene: tierra, replanteo, losa, pilares, forjados, puntales y acopios. Medidas en metros, ejes de three.js."""
from mathutils import noise as mnoise

# ---------- lo que hay que separar: hojas y troncos del jardín, y las macetas ----------
def separa(tag, mat, regla):                                  # parte una malla por el sitio de cada cara: regla(x, y, z) -> nombre por vértice
    k = next(i for i, x in enumerate(OBJ) if x[1] == tag and x[2] == mat); o = OBJ[k][0]; me = o.data
    co = np.empty(len(me.vertices) * 3, "f4"); me.vertices.foreach_get("co", co); co = co.reshape(-1, 3); ix = np.empty(len(me.loops), "i4"); me.loops.foreach_get("vertex_index", ix); ix = ix.reshape(-1, 3); n = np.empty(len(me.vertices) * 3, "f4"); me.vertices.foreach_get("normal", n); n = n.reshape(-1, 3)
    uv = np.empty(len(me.loops) * 2, "f4"); me.uv_layers[0].data.foreach_get("uv", uv); uv = uv.reshape(-1, 3, 2); col = None
    if "c" in me.color_attributes: col = np.empty(len(me.vertices) * 4, "f4"); me.color_attributes["c"].data.foreach_get("color", col); col = col.reshape(-1, 4)
    q = co[ix].mean(1); de = regla(q[:, 0], q[:, 2], -q[:, 1]); OBJ.pop(k); m = me.materials[0]
    for nombre in np.unique(de):
        t = ix[de == nombre]; u, inv = np.unique(t, return_inverse=True); inv = inv.astype("i4").ravel(); nf = len(t); a = bpy.data.meshes.new(nombre + "|" + mat); a.vertices.add(len(u)); a.vertices.foreach_set("co", co[u].ravel()); a.loops.add(nf * 3); a.loops.foreach_set("vertex_index", inv); a.polygons.add(nf); a.polygons.foreach_set("loop_start", np.arange(0, nf * 3, 3, dtype="i4"))
        a.uv_layers.new(name="UVMap").data.foreach_set("uv", uv[de == nombre].ravel())
        if col is not None: a.color_attributes.new("c", "FLOAT_COLOR", "POINT").data.foreach_set("color", col[u].ravel())
        a.update(calc_edges=True); a.polygons.foreach_set("use_smooth", np.ones(nf, bool)); a.normals_split_custom_set_from_vertices(n[u]); a.materials.append(m); b = bpy.data.objects.new(a.name, a); sc.collection.objects.link(b); OBJ.append((b, str(nombre), mat))
    bpy.data.objects.remove(o)
SETOS = [(7.5, 12.6, 16, .7), (-2.2, 1.8, .7, 4.2), (-2.2, 10.4, .7, 4.2), (17.3, 6, .7, 12)]
def hojas(x, y, z):
    r = np.full(len(x), "arbol", dtype=object)
    for i, (cx, cz, w, d) in enumerate(SETOS): r[(np.abs(x - cx) < w / 2 + .12) & (np.abs(z - cz) < d / 2 + .12) & (y < 1.2)] = f"seto{i}"
    for i, cz in enumerate((4.9, 7.1)): r[(np.hypot(x + .05, z - cz) < .5) & (y > .5) & (y < 1.42) & (x < (.45 if i == 0 else .3))] = f"maceta{i}"
    r[(x > -.35) & (x < .62) & (z > 3.2) & (z < 8.5) & (r == "arbol") & (y < 4.4)] = "buganvilla"; return r.astype(str)
separa("jardin", "hoja", hojas)
separa("jardin", "x2", lambda x, y, z: np.where((x > .2) & (x < .6) & (z > 4) & (z < 8), "buganvilla", "arbol"))
separa("jardin", "x16", lambda x, y, z: np.where((np.abs(x + .05) < .4) & (np.abs(z - 4.9) < .4), "maceta0", np.where((np.abs(x + .05) < .4) & (np.abs(z - 7.1) < .4), "maceta1", np.select([(np.abs(x - cx) < w / 2 + .1) & (np.abs(z - cz) < d / 2 + .1) for cx, cz, w, d in SETOS], [f"seto{i}" for i in range(4)], "seto0"))))
RE = {"x1": "camino", "x10": "cesped", "x11": "grava", "x12": "piedra", "oak": "carpinteria", "x13": "carpinteria", "x14": "felpudo", "x15": "maceta0", "x17": "maceta1", "x0": "terreno"}
for i, (o, tag, mat) in enumerate(OBJ):
    if tag == "jardin": OBJ[i] = (o, RE.get(mat, "colinas"), mat)
    elif tag[:2] in ("g.", "u."):
        p, resto = tag.split(".")
        t = {"shell": {"outer": "muro", "wall": "tabique", "frame": "ventana", "glass": "ventana", "sheer": "dentro", "floor": "solado", "tile": "solado", "deck": "tarima"}.get(mat, "dentro"), "ceil": "cielo", "viga": "viga", "stairs": "escalera", "furn": "dentro"}[resto]
        if mat in ("frame", "glass") and resto == "shell":     # la barandilla de la terraza va aparte
            t = "ventana"
        OBJ[i] = (o, f"{p}.{t}", mat)

# ---------- materiales de obra ----------
def tierra(N, L, b):
    tc, a, f, r = N.new("ShaderNodeTexCoord"), N.new("ShaderNodeTexNoise"), N.new("ShaderNodeTexNoise"), N.new("ShaderNodeValToRGB"); a.inputs["Scale"].default_value = .55; a.inputs["Detail"].default_value = 10; a.inputs["Roughness"].default_value = .68; f.inputs["Scale"].default_value = 9; f.inputs["Detail"].default_value = 6
    e = r.color_ramp.elements; e[0].position, e[0].color = .3, (.20, .125, .07, 1); e[1].position, e[1].color = .74, (.47, .33, .205, 1); L.new(tc.outputs["Object"], a.inputs[0]); L.new(tc.outputs["Object"], f.inputs[0]); L.new(a.outputs[0], r.inputs[0])
    # la tierra removida es solo la parcela; más allá sigue el prado
    s, d, mr, mx = N.new("ShaderNodeVectorMath"), N.new("ShaderNodeVectorMath"), N.new("ShaderNodeMapRange"), N.new("ShaderNodeMix"); s.operation = "SUBTRACT"; s.inputs[1].default_value = (4.2, -6.2, 0); d.operation = "LENGTH"; L.new(tc.outputs["Object"], s.inputs[0]); L.new(s.outputs[0], d.inputs[0]); ad = N.new("ShaderNodeMath"); ad.operation = "MULTIPLY_ADD"; ad.inputs[1].default_value = 7; L.new(a.outputs[0], ad.inputs[0]); L.new(d.outputs["Value"], ad.inputs[2])
    mr.inputs[1].default_value = 20; mr.inputs[2].default_value = 25; L.new(ad.outputs[0], mr.inputs[0]); mx.data_type = "RGBA"; L.new(mr.outputs[0], mx.inputs[0]); L.new(r.outputs[0], mx.inputs[6]); mx.inputs[7].default_value = (.115, .15, .055, 1); L.new(mx.outputs[2], b.inputs["Base Color"])
    bp = N.new("ShaderNodeBump"); bp.inputs["Distance"].default_value = .05; bp.inputs["Strength"].default_value = .9; L.new(f.outputs[0], bp.inputs["Height"]); L.new(bp.outputs[0], b.inputs["Normal"])
def color(c, met=0):
    def f(N, L, b): b.inputs["Base Color"].default_value = (*c, 1); b.inputs["Metallic"].default_value = met
    return f
def ladrillos(N, L, b):                                      # ladrillo cerámico de 24 × 11,5 cm, con junta de mortero; coordenadas del propio muro
    tc, sp, ad, cb, t = N.new("ShaderNodeTexCoord"), N.new("ShaderNodeSeparateXYZ"), N.new("ShaderNodeMath"), N.new("ShaderNodeCombineXYZ"), N.new("ShaderNodeTexBrick"); L.new(tc.outputs["Object"], sp.inputs[0]); L.new(sp.outputs[0], ad.inputs[0]); L.new(sp.outputs[1], ad.inputs[1]); L.new(ad.outputs[0], cb.inputs[0]); L.new(sp.outputs[2], cb.inputs[1]); L.new(cb.outputs[0], t.inputs[0])
    t.inputs["Scale"].default_value = 1; t.inputs["Brick Width"].default_value = .25; t.inputs["Row Height"].default_value = .125; t.inputs["Mortar Size"].default_value = .008; t.inputs["Color1"].default_value = (.42, .165, .085, 1); t.inputs["Color2"].default_value = (.31, .115, .062, 1); t.inputs["Mortar"].default_value = (.42, .38, .32, 1)
    n, mx = N.new("ShaderNodeTexNoise"), N.new("ShaderNodeMix"); n.inputs["Scale"].default_value = 1.2; n.inputs["Detail"].default_value = 8; L.new(tc.outputs["Object"], n.inputs[0]); mx.data_type = "RGBA"; mx.blend_type = "MULTIPLY"; mx.inputs[0].default_value = .5; L.new(t.outputs[0], mx.inputs[6]); L.new(n.outputs[0], mx.inputs[7]); hs = N.new("ShaderNodeHueSaturation"); hs.inputs["Value"].default_value = 1.35; L.new(mx.outputs[2], hs.inputs["Color"]); L.new(hs.outputs[0], b.inputs["Base Color"])
    bp = N.new("ShaderNodeBump"); bp.invert = True; bp.inputs["Distance"].default_value = .012; L.new(t.outputs[1], bp.inputs["Height"]); L.new(bp.outputs[0], b.inputs["Normal"])
def luzlinea(N, L, b): b.inputs["Base Color"].default_value = (1, 1, 1, 1); b.inputs["Emission Color"].default_value = (.93, .97, 1, 1); b.inputs["Emission Strength"].default_value = 3.2
MO = dict(tierra=flat("tierra", tierra, 1), ladrillo=flat("ladrillos", ladrillos), hormigon=CONC, tabla=flat("tabla", color((.46, .30, .155)), .8), hierro=flat("hierro", color((.23, .085, .04), .3), .75), puntal=flat("puntal", color((.50, .075, .03), .2), .5), linea=flat("replanteo", luzlinea), arena=flat("arena", color((.56, .43, .27)), 1), plastico=flat("plastico", color((.80, .78, .74)), .35))

# ---------- piezas de obra ----------
def malla(tag, cajas, mat, giro=None):                       # cajas: [x0, y0, z0, x1, y1, z1]
    vs, fs = [], []
    for c in cajas:
        k = len(vs); vs += [(x, -z, y) for x in (c[0], c[3]) for y in (c[1], c[4]) for z in (c[2], c[5])]; fs += [tuple(k + i for i in f) for f in ((0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3))]
    me = bpy.data.meshes.new(tag); me.from_pydata(vs, [], fs); me.update(); me.materials.append(MO[mat]); o = bpy.data.objects.new(tag, me); sc.collection.objects.link(o); OBJ.append((o, tag, mat)); return o
def biselada(o, r=.012): m = o.modifiers.new("bisel", "BEVEL"); m.width = r; m.segments = 2; m.limit_method = "ANGLE"; return o
def barra(a, b, r=.018): return [min(a[i], b[i]) - r for i in range(3)] + [max(a[i], b[i]) + r for i in range(3)]
X0, X1, Z0, Z1, XT = .53, 10.87, .53, 9.07, 14.6
# replanteo: la casa dibujada con luz sobre el solar, como en el reel
R = []; ES = [(X0, Z0), (X1, Z0), (X1, Z1), (X0, Z1)]
for y in (0, 2.7, 5.5): R += [barra((*[ES[i][0]], y, ES[i][1]), (ES[(i + 1) % 4][0], y, ES[(i + 1) % 4][1])) for i in range(4)]
R += [barra((x, 0, z), (x, 5.5, z)) for x, z in ES]
for w in J["windows"]:                                       # huecos de la fachada
    ext = {"z": (X0, X1), "x": (Z0, Z1)}[w["ax"]]; ln = min(ext, key=lambda e: abs(e - w["line"]))
    if abs(ln - w["line"]) > .15: continue
    by = 2.8 if w["lv"] == "u" else 0; y0, y1 = (by, by + 2.1) if w.get("door") else (by + .9, by + 2.1); a, b = w["mid"] - w["len"] / 2, w["mid"] + w["len"] / 2; P3 = (lambda t, y: (ln, y, t)) if w["ax"] == "z" else (lambda t, y: (t, y, ln))
    R += [barra(P3(a, y0), P3(b, y0), .012), barra(P3(a, y1), P3(b, y1), .012), barra(P3(a, y0), P3(a, y1), .012), barra(P3(b, y0), P3(b, y1), .012)]
R += [barra((X0, 0, 5.4), (X0, 2.1, 5.4), .012), barra((X0, 0, 6.6), (X0, 2.1, 6.6), .012), barra((X0, 2.1, 5.4), (X0, 2.1, 6.6), .012)]
malla("replanteo", R, "linea").visible_shadow = False
EST = [(x, z) for x in (-.4, X1 + .9) for z in (-.4, 3, 6.2, Z1 + .9)] + [(3.5, Z1 + .9), (7.2, Z1 + .9)]
malla("estacas", [[x - .03, -.1, z - .03, x + .03, .55, z + .03] for x, z in EST], "tabla")
# cimentación, estructura y puntales
malla("losa", [[X0 - .12, -.3, Z0 - .12, X1 + .12, -.004, Z1 + .12], [X1, -.3, Z0, XT, -.03, Z1]], "hormigon")
PX, PZ = (.72, 4.0, 7.3, 10.68), (.72, 3.4, 6.95, 8.88); PIL = [(x, z) for x in PX for z in PZ]
malla("esperas", [[x + a - .008, -.02, z + b - .008, x + a + .008, .62, z + b + .008] for x, z in PIL for a in (-.1, .1) for b in (-.1, .1)], "hierro")
for lv, y0, y1 in (("g", 0, 2.6), ("u", 2.8, 5.4)): biselada(malla(f"{lv}.pilar", [[x - .15, y0, z - .15, x + .15, y1, z + .15] for x, z in PIL], "hormigon"))
biselada(malla("u.forjado", [[X0 + .01, 2.6, Z0 + .01, X1, 2.795, Z1 - .01], [X1, 2.6, 4.6, XT, 2.735, Z1 - .01]], "hormigon")); biselada(malla("c.forjado", [[X0 + .01, 5.4, Z0 + .01, X1 - .01, 5.59, Z1 - .01]], "hormigon"))
for lv, y0, y1 in (("g", 0, 2.6), ("u", 2.8, 5.4)):
    q = [(x, z) for x in (1.6, 2.7, 5.1, 6.2, 8.4, 9.6) for z in (1.5, 2.5, 4.4, 5.7, 7.9)]
    malla(f"{lv}.puntal", [[x - .028, y0, z - .028, x + .028, y1 - .06, z + .028] for x, z in q], "puntal"); malla(f"{lv}.sopanda", [[1.2, y1 - .07, z - .05, 10.2, y1, z + .05] for z in (1.5, 2.5, 4.4, 5.7, 7.9)], "tabla")
# acopios: palés de ladrillo, tablones y arena
def pale(x, z, n): return [[x + .02, .03 + k * .125, z + .02, x + .98, .15 + k * .125, z + 1.18] for k in range(n)]
malla("pale", pale(-3.1, 1.2, 7) + pale(-3.3, 2.75, 4), "ladrillo"); malla("pale", [[x + i * .4, -.07, z, x + .12 + i * .4, .03, z + 1.2] for x, z in ((-3.1, 1.2), (-3.3, 2.75)) for i in range(3)], "tabla")
malla("tablones", [[-2.6 + (k % 2) * .05, -.05 + k * .055, 8.2 + j * .21, .4 - (k % 3) * .07, -.005 + k * .055, 8.39 + j * .21] for k in range(6) for j in range(4)], "tabla")
def monton(tag, x, z, r, h, mat, n=56):
    vs, fs = [], []
    for i in range(n + 1):
        for j in range(n + 1):
            u, v = 2 * i / n - 1, 2 * j / n - 1; d = min(1, math.hypot(u, v)); vs.append((x + u * r, -(z + v * r), -.09 + h * (1 - d) ** .85 * (1 + .25 * mnoise.noise((u * 3, v * 3, 1))) + .03 * mnoise.noise((u * 14, v * 14, 4)) * (1 - d)))
    fs = [(i * (n + 1) + j, (i + 1) * (n + 1) + j, (i + 1) * (n + 1) + j + 1, i * (n + 1) + j + 1) for i in range(n) for j in range(n)]
    me = bpy.data.meshes.new(tag); me.from_pydata(vs, [], fs); me.update(); me.polygons.foreach_set("use_smooth", np.ones(len(fs), bool)); me.materials.append(MO[mat]); o = bpy.data.objects.new(tag, me); sc.collection.objects.link(o); OBJ.append((o, tag, mat))
monton("arena", -1.7, 10.7, 1.05, .62, "arena")

# ---------- estados: qué se ve en cada momento ----------
SIEMPRE = {"terreno", "arbol", "colinas"}; ACOPIO = {"pale", "tablones", "arena"}
ACABADA = {"g.muro", "g.tabique", "g.ventana", "g.dentro", "g.solado", "g.tarima", "g.cielo", "g.viga", "g.escalera", "u.muro", "u.tabique", "u.ventana", "u.dentro", "u.solado", "u.tarima", "u.cielo", "u.viga", "u.escalera", "roof", "piedra", "carpinteria", "felpudo"}
EST_ = {"1": {"replanteo", "estacas"}}
EST_["2"] = {"losa", "esperas", "estacas"} | ACOPIO
EST_["3a"] = {"losa", "g.pilar"} | ACOPIO; EST_["3b"] = EST_["3a"] | {"u.forjado", "g.puntal", "g.sopanda"}; EST_["3c"] = EST_["3b"] | {"u.pilar"}; EST_["3"] = EST_["3c"] | {"c.forjado", "u.puntal", "u.sopanda"}
EST_["4"] = {"losa", "g.pilar", "u.pilar", "u.forjado", "c.forjado", "g.muro", "u.muro", "g.tabique", "u.tabique", "g.escalera"} | ACOPIO
EST_["5a"] = EST_["4"] | {"roof"}; EST_["5"] = EST_["5a"] | {"g.ventana", "u.ventana"}
EST_["6a"] = ACABADA - {"carpinteria", "felpudo"} | ACOPIO; EST_["6"] = ACABADA | ACOPIO
EST_["7a"] = ACABADA | {"cesped", "camino", "grava"}; EST_["7b"] = EST_["7a"] | {"seto0", "seto1", "seto2", "seto3", "buganvilla"}; EST_["7"] = EST_["7b"] | {"maceta0", "maceta1"}
def rama(j):
    e = j["estado"]; ve = SIEMPRE | EST_[e]; k = int(e[0]); bruto = k <= 5; tierra_ = k <= 6
    for o, tag, mat in OBJ:
        M = MO.get(mat) or MAT[mat]; hide = tag not in ve
        if tag == "terreno" and tierra_: M = MO["tierra"]
        if bruto and tag.split(".")[-1] in ("muro", "tabique"): M = MO["ladrillo"]
        if bruto and tag == "g.escalera": hide = hide or mat != "oak"; M = CONC
        if e == "5a" and tag == "roof": M = MAT[mat]
        if o.hide_render != hide: o.hide_render = hide
        if o.material_slots[0].material != M: o.material_slots[0].material = M
        o.pass_index = IDS[tag]
IDS = {t: i + 1 for i, t in enumerate(sorted({x[1] for x in OBJ}))}; json.dump({v: k for k, v in IDS.items()}, open(os.path.join(D, "levanta_ids.json"), "w"))
DATOS = {}
def datos(k):                                                # material que pinta el dato: posición (+200), normal o pieza
    if k in DATOS: return DATOS[k]
    M = bpy.data.materials.new("datos_" + k); M.use_nodes = True; N, L = M.node_tree.nodes, M.node_tree.links; N.remove(N["Principled BSDF"]); em = N.new("ShaderNodeEmission"); L.new(em.outputs[0], N["Material Output"].inputs[0]); g = N.new("ShaderNodeNewGeometry"); vm = N.new("ShaderNodeVectorMath"); vm.operation = "MULTIPLY_ADD"
    if k == "pos": vm.inputs[1].default_value = (1, 1, 1); vm.inputs[2].default_value = (200, 200, 200); L.new(g.outputs["Position"], vm.inputs[0])
    elif k == "nor": vm.inputs[1].default_value = (.5, .5, .5); vm.inputs[2].default_value = (.5, .5, .5); L.new(g.outputs["Normal"], vm.inputs[0])
    else: oi, cb = N.new("ShaderNodeObjectInfo"), N.new("ShaderNodeCombineXYZ"); L.new(oi.outputs["Object Index"], cb.inputs[0]); L.new(cb.outputs[0], vm.inputs[0]); vm.inputs[1].default_value = (.001, .001, .001); vm.inputs[2].default_value = (0, 0, 0)
    L.new(vm.outputs[0], em.inputs[0]); DATOS[k] = M; return M
if os.environ.get("MUNDO"): exec(compile(open(os.path.join(os.path.dirname(f), "mundo.py"), encoding="utf8").read(), "mundo.py", "exec"))   # los modelos para recorrerlos en 3D
cielo0 = bg.inputs[1]
for k, j in enumerate(jobs):
    if os.path.exists(j["out"]) and not j.get("repite"): print("LISTO", k + 1, len(jobs), "ya estaba", flush=True); continue
    t0 = time.time(); rama(j); P = j["pose"]; cam.data.angle = math.radians(P["f"]); p, t = V(P["p"]), V(P["t"]); cam.location = p; cam.rotation_euler = (t - p).to_track_quat("-Z", "Y").to_euler(); cam.data.shift_x = cam.data.shift_y = 0; cam.data.clip_start = .05
    for o, tag, mat in OBJ: o.visible_camera = not j.get("solo") or tag in j["solo"]   # solo: la pieza sin nada delante, para que llegue entera
    sol("day"); glow.inputs["Emission Strength"].default_value = .4; TECHO.hide_render = True
    for o, l in LAMP: o.hide_render = True
    for o, A, lv in HUECO: o.data.energy = A * 9; o.data.color = (1, .95, .87); o.hide_render = int(j["estado"][0]) < 6
    r.resolution_percentage = 100; r.resolution_x, r.resolution_y = j["w"], j["h"]; r.filepath = j["out"]; c.seed = 7
    if j.get("datos"):
        bpy.context.view_layer.material_override = datos(j["datos"]); c.samples = 1; c.use_denoising = False; c.use_adaptive_sampling = False; c.filter_width = .01; c.max_bounces = 0; cielo0.default_value = 0
        sc.view_settings.view_transform = "Standard"; sc.view_settings.look = "None"; sc.view_settings.exposure = 0; r.image_settings.file_format = "OPEN_EXR"; r.image_settings.color_depth = "32"; r.image_settings.exr_codec = "ZIP"; r.dither_intensity = 0
    else:
        bpy.context.view_layer.material_override = None; c.samples = j["n"]; c.use_denoising = True; c.use_adaptive_sampling = True; c.filter_width = 1.5; c.max_bounces = 7
        sc.view_settings.view_transform = "AgX"; sc.view_settings.look = "AgX - Medium High Contrast"; sc.view_settings.exposure = j["ev"]; r.image_settings.file_format = "PNG"; r.image_settings.color_depth = "8"; r.dither_intensity = 1
    bpy.ops.render.render(write_still=True); print("LISTO", k + 1, len(jobs), os.path.basename(j["out"]), round(time.time() - t0, 1), flush=True)
sys.exit(0)
