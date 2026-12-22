"""Los dos modelos, listos para recorrerlos en primera persona (mundo.js).  Lo lanza dev/tools/mundo.py; lo ejecutan obra.py (cocina) o noa.py + levanta.py (casa) con MUNDO=cocina|casa
   1. Reúne la geometría y la parte en piezas sueltas; a cada pieza le pone cuándo llega a la obra y cómo (tabla «piezas»).
   2. Añade coordenadas en metros para las texturas y un segundo juego para la luz.
   3. Calcula con Cycles la luz del cielo, el rebote del sol y las lámparas sobre todo lo que no se mueve (el sol directo y sus sombras los pone la web en vivo).
   Sale TMP/mundo/<cuál>/: geo.npz (geometría), piezas.json y luz_<atlas>_<juego>.npy
   Tiempo de obra: el mismo que en la web, en fases (0 dibujo, 1, 2 …). Tipos: 0 está · 1 llega volando · 2 ladrillo a ladrillo · 3 sube desde el pie · 4 lama a lama · 5 puerta que gira"""
HOUSE_ROOMS = json.loads(os.environ.get("HOUSE_ROOMS", "[]")); QUE = os.environ["MUNDO"]; DM = os.path.join(os.path.dirname(D), "mundo", QUE); os.makedirs(DM, exist_ok=True); AZ = np.random.default_rng(7)
SIN_LUZ = {"glass", "vidrio", "sheer", "linea", "glow", "led", "bombilla"}                 # no guardan luz: se ven a través, o la dan
HOJAS = {"plant", "plant2"}                                                              # hojas sueltas: una muestra de luz por hoja
VETA = {"oak", "front", "roble", "roble_claro", "puerta", "tabla", "x2"}                 # la textura sigue el largo de la pieza

# ---------- qué entra ----------
if QUE == "cocina":
    fase(5); FUERA_ = {"cierre_izq", "cierre_frente", "muro_mas", "muro_mas_der", "suelo_mas", "suelo_mas2", "pasillo_suelo", "pasillo_fondo", "pasillo_izq", "pasillo_der", "pasillo_techo", "techo", "telon", "fuera"}
    for x in OBJ:
        if x["tag"] in FUERA_: x["o"].hide_render = True; x["fuera"] = True
    # el modelo son dos muros, el suelo y la cocina. Para poder estar dentro: cubierta, dos lados de vidrio justo en el borde del suelo y una tarima alrededor
    XI, ZF, XD, ZA, YS, YC = X0, Z1, 2.21, -2.36, Y0, 2.6; ALA = .9
    caja("cubierta", (XI - ALA, YC, ZA - .35), (XD + .35, YC + .22, ZF + ALA), "techo")
    pf = []                                                                               # perfiles de la carpintería: montantes, arriba y abajo
    def perfil(a, b): caja("marco", a, b, "carpinteria")
    PASO = (XI + .12, XI + 1.22)                                                           # el paso al jardín
    for x in (XI, PASO[1], (PASO[1] + 1.85) / 2, 1.85 - .05): perfil((x, YS, ZF - .06), (x + .05, YC, ZF))
    perfil((XI, YC - .07, ZF - .06), (1.85, YC, ZF)); perfil((PASO[1], YS, ZF - .06), (1.85, YS + .05, ZF))
    for z in (-2.19, -.65, .89, ZF - .05): perfil((XI, YS, z), (XI + .06, YC, z + .05))
    perfil((XI, YC - .07, -2.19), (XI + .06, YC, ZF)); perfil((XI, YS, -2.19), (XI + .06, YS + .05, ZF))
    for a, b in ((PASO[1] + .05, (PASO[1] + 1.85) / 2), ((PASO[1] + 1.85) / 2 + .05, 1.8)): caja("cristal", (a, YS + .05, ZF - .035), (b, YC - .07, ZF - .025), "vidrio")
    for a, b in ((-2.14, -.65), (-.6, .89), (.94, ZF - .05)): caja("cristal", (XI + .025, YS + .05, a), (XI + .035, YC - .07, b), "vidrio")
    caja("tarima", (XI - 2.6, YS - .1, ZF), (2.21, YS - .025, ZF + 2.8), "roble_claro"); caja("tarima", (XI - 2.6, YS - .1, -2.36), (XI, YS - .025, ZF), "roble_claro"); caja("tarima", (-2.0, YS - .1, ZA - 1.3), (-.1, YS - .025, ZA), "roble_claro")
    caja("zocalo", (XI - 2.5, -.3, ZA - 1.2), (2.1, YS - .1, ZF + 2.7), "solera"); caja("peldano", (XI - 3.0, -.2, 0.2), (XI - 2.6, .1, 1.9), "piedra")
    ITEMS = [(x["o"], x["tag"], next((k for k, m in MAT.items() if m == x["base"]), x["mat"]) if "base" in x else x["mat"]) for x in OBJ if not x.get("fuera")]
    for x in OBJ: x.setdefault("base", x["o"].data.materials[0])
    LAMPARAS = [[*l] for l in [(o.location.x, o.location.z, -o.location.y) for o in LAMPS]]
else:
    rama(dict(estado="7")); NO = {"arbol", "terreno", "cesped", "colinas", "grava"}
    ITEMS = [(o, t, m) for o, t, m in OBJ if t not in NO and not t.startswith("seto") and m != "hoja"]
    LAMPARAS = [[l["x"], l["y"] - .1, l["z"], l["lv"], l["room"], l["kind"]] for l in J["lights"]]
    for o, t, m in OBJ: o.hide_render = not (t in ACABADA | {"camino", "grava", "terreno"})   # para la luz: la casa acabada, sin árboles

# ---------- geometría: triángulos sueltos en ejes de three.js, en metros ----------
dg = bpy.context.evaluated_depsgraph_get(); G = []
def une(p, t):                                               # componentes conexas de una malla de triángulos (vértices soldados a 0,5 mm)
    k = np.round(p * 2000).astype(np.int64); _, inv = np.unique(k, axis=0, return_inverse=True); inv = inv.ravel(); f = inv[t]; lab = np.arange(inv.max() + 1)
    while True:
        m = lab[f].min(1); n = lab.copy(); np.minimum.at(n, f.ravel(), np.repeat(m, 3)); n = n[n]
        if (n == lab).all(): break
        lab = n
    return lab[f[:, 0]], inv
for o, tag, mat in ITEMS:
    e = o.evaluated_get(dg); me = e.to_mesh(); me.calc_loop_triangles(); nt = len(me.loop_triangles)
    if not nt: continue
    vi, li = np.empty(nt * 3, "i4"), np.empty(nt * 3, "i4"); me.loop_triangles.foreach_get("vertices", vi); me.loop_triangles.foreach_get("loops", li); co = np.empty(len(me.vertices) * 3, "f4"); me.vertices.foreach_get("co", co); co = co.reshape(-1, 3); W_ = np.array(e.matrix_world); co = co @ W_[:3, :3].T + W_[:3, 3]
    cn = np.empty(len(me.corner_normals) * 3, "f4"); me.corner_normals.foreach_get("vector", cn); cn = cn.reshape(-1, 3)[li] @ np.linalg.inv(W_[:3, :3]); cn /= np.linalg.norm(cn, axis=1, keepdims=True) + 1e-9
    t = vi.reshape(-1, 3); P = co[t]; ar = np.linalg.norm(np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]), axis=1) / 2; ok = ar > 1e-9; lab, inv = une(co, t[ok]); G.append(dict(tag=tag, mat=mat, P=P[ok], N=cn.reshape(-1, 3, 3)[ok], comp=lab, ar=ar[ok], sold=inv[t[ok]])); e.to_mesh_clear()
print("LISTO geometria", len(G), sum(len(g["P"]) for g in G), flush=True)

# ---------- cuándo llega cada pieza ----------
PIEZAS = []                                                  # [t0, dura, tipo, dx, dy, dz, t1, etiqueta, caja]
def pieza(t0, d, tipo=0, v=(0, 0, 0), t1=99, tag="", caja_=None): PIEZAS.append([round(float(t0), 4), round(float(d), 4), tipo, *[round(float(x), 3) for x in v], round(float(t1), 3), tag, [round(float(x), 3) for x in caja_]]); return len(PIEZAS) - 1
SAL = {"cocina": [2.21, 2.43], "casa": None}
G4_ = [("mueble7", "mueble1"), ("mueble9", "mueble4"), ("mueble3", "mueble2"), ("mueble6",), ("mueble8",), ("mueble0",)]; G5_ = [("aparato1", "aparato2"), ("aparato0",), ("aparato4", "aparato5", "aparato6"), ("aparato3",), ("silla1",), ("silla3",), ("mueble5", "mueble10"), ("silla0",), ("silla2",), ("lampara", "foco")]
def cuando(tag, mat, b):                                      # b = caja de la pieza en three.js [x0, y0, z0, x1, y1, z1]
    cx, cy, cz = (b[0] + b[3]) / 2, (b[1] + b[4]) / 2, (b[2] + b[5]) / 2; r = AZ.random()
    if QUE == "cocina":
        if tag in ("suelo", "zocalo"): return (.05, .2, 1, (0, -.5, 0)) if tag == "zocalo" else (.12, .15, 1, (0, -.4, 0))
        if tag.startswith("muro"): return .2, .62, 2, (0, 0, 0)
        if tag == "cubierta": return .8, .17, 1, (0, 7, 0)
        if tag == "ventana": return 1.72 + .06 * r, .16, 1, (1.6, 0, 0)
        if tag == "marco": return 1.45 + .03 * (cx + 2.3) + .02 * r, .14, 1, (0, 3, 0)
        if tag == "cristal": return 1.72 + .05 * r, .18, 1, (-1.5, .2, 0) if cz < 2.3 else (0, .2, 1.8)
        if tag in ("tarima", "peldano"): return 2.5 + .1 * r, .2, 4 if tag == "tarima" else 1, (0, 1, 0)
        if tag == "puerta": hoja = b[4] < 2.33 and max(b[3] - b[0], b[4] - b[1]) > 0 and b[0] > PU[0] + .03 and b[3] < PU[3] - .03; return 2.78, .14, 5 if hoja else 1, (0, 0, -1.6)
        if tag == "mecanismo": return 2.93, .05, 1, (0, 0, .3)
        for k, L_ in ((3, G4_), (4, G5_)):
            for i, g in enumerate(L_):
                if tag in g:
                    v = {"mueble6": (0, 1.2, 0), "mueble8": (0, 1.2, 0), "aparato3": (0, 1.4, 0), "lampara": (0, 1.2, 0), "foco": (0, 0, .2), "aparato1": (0, 0, 1.4), "aparato2": (0, 0, 1.4), "mueble2": (-.6, 0, 0), "mueble3": (0, 0, .6)}.get(tag, (0, 1.5, 0))
                    return k + i / len(L_) + .01, .8 / len(L_), 1, v
        return 5, .1, 0, (0, 0, 0)
    p, q = tag.split(".") if "." in tag else ("", tag); y = b[1] - (2.8 if p == "u" else 0)
    if q in ("replanteo", "estacas"): return .55 if q == "estacas" else .35, .3, 3 if q == "replanteo" else 1, (0, .8, 0), 2.1 if q == "replanteo" else 2.6
    if q == "losa": return 1.1, .35, 1, (0, -.45, 0)
    if q == "esperas": return 1.55 + .25 * r, .1, 3, (0, 0, 0), 2.45
    if q in ("pale", "tablones", "arena"): return 1.5 + .3 * r, .14, 1, (0, 4, 0), 7.02
    if q == "pilar": return (2.04 if p == "g" else 2.54) + .1 * r, .13, 3, (0, 0, 0), 5.1
    if q == "forjado": return (2.27, .22, 1, (0, 9, 0), 5.08) if p == "u" else (2.76, .22, 1, (0, 9, 0), 5.08)
    if q in ("puntal", "sopanda"): return (2.44 if p == "g" else 2.93) + .04 * r, .06, 1, (0, -.5, 0), 3.55 if p == "g" else 3.98
    if q in ("muro", "tabique"): return 3.03, .92, 2, (0, 0, 0)
    if q == "escalera": return 3.3 + .4 * min(1, b[1] / 2.8), .08, 1, (0, 1.6, 0)
    if q == "roof": return 4.05 + (.12 if b[1] > 5.7 else 0), .24, 1, (0, 9, 0)
    if q == "viga": return 4.4 + .02 * cx + (.06 if p == "u" else 0), .1, 1, (0, 1.2, 0)
    if q == "ventana": return 4.55 + .3 * r, .12, 1, ((-1.6, 0, 0) if cx < .8 else (1.6, 0, 0) if cx > 10.6 else (0, 0, -1.6) if cz < 4.8 else (0, 0, 1.6))
    if q == "cielo": return 5.05, .02, 0, (0, 0, 0)
    if q in ("solado", "tarima"): return (5.4 if q == "solado" else 5.6) + (.15 if p == "u" else 0), .25, 4, (0, 0, 0)
    if q == "piedra": return 5.7 + .1 * r, .1, 1, (-.8 if cx < 1 else .8 if cx > 10.5 else 0, 0, -.8 if cz < 1 else .8 if cz > 8.8 else 0)
    if q == "carpinteria": return (5.8 + .1 * r, .1, 1, (-1, 0, 0)) if not (cx > .66 and b[4] < 2.2) else (5.85, .1, 5, (-1, 0, 0))
    if q == "felpudo": return 5.95, .04, 1, (0, .5, 0)
    if q == "dentro": sala = (0 if p == "g" else .42) + .36 * np.clip(((cx - .6) / 14 * .6 + (cz - .6) / 8.4 * .4), 0, 1); return 6.03 + sala + .09 * np.clip(y / 2.4, 0, 1) + .012 * r, .07, 1, (0, 1.4 if y < 1.6 else .8, 0)
    if q == "camino": return 7.08 + .3 * np.clip(-cx / 9.5, 0, 1), .08, 1, (0, 1.2, 0)
    if q.startswith("maceta"): return 7.84, .1, 1, (0, 2.2, 0)
    if q == "buganvilla": return 7.35, .5, 3, (0, 0, 0)
    return 0, .1, 0, (0, 0, 0)
JUNTAS = {"suelo", "zocalo", "muro0", "muro1", "cubierta"} | {t for g in G4_ + G5_ for t in g}   # se mueven enteras, como una sola pieza
a3 = lambda v: np.stack([v[..., 0], v[..., 2], -v[..., 1]], -1)  # Blender → three.js
P3, N3, UV, PZ_, MT, SO = [], [], [], [], [], []; MATS = []
for g in G:
    P, N = a3(g["P"]), a3(g["N"]); tag, mat = g["tag"], g["mat"]; tq = tag.split(".")[-1]; ent = tag in JUNTAS or tq in ("muro", "tabique", "solado", "tarima", "cielo", "losa", "forjado", "replanteo", "sopanda", "pale", "tablones", "arena", "buganvilla") or tq.startswith("maceta"); comp = np.zeros(len(P), int) if ent else np.unique(g["comp"], return_inverse=True)[1]
    if mat not in MATS: MATS.append(mat)
    nor = np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]); eje = np.abs(nor).argmax(1); uv = np.empty((len(P), 3, 2), "f4"); vet = np.unique(g["comp"], return_inverse=True)[1] if mat in VETA else comp; pid = np.empty(len(P), int)
    orden = np.argsort(vet, kind="stable"); cor = np.flatnonzero(np.r_[True, np.diff(vet[orden]) > 0]); fin = np.r_[cor[1:], len(orden)]
    for a_, z_ in zip(cor, fin):
        ix = orden[a_:z_]; q = P[ix]; b0, b1 = q.reshape(-1, 3).min(0), q.reshape(-1, 3).max(0); ext = b1 - b0; des = AZ.random(2) * 3 if mat in VETA else np.zeros(2)
        for e_ in range(3):
            w = ix[eje[ix] == e_]
            if not len(w): continue
            if mat in VETA: o_ = sorted([k for k in range(3) if k != e_], key=lambda k: -ext[k]); ua, va = o_
            else: ua, va = ((2, 1), (0, 2), (0, 1))[e_]
            uv[w, :, 0] = P[w][:, :, ua] + des[0]; uv[w, :, 1] = P[w][:, :, va] + des[1]
    orden = np.argsort(comp, kind="stable"); cor = np.flatnonzero(np.r_[True, np.diff(comp[orden]) > 0]); fin = np.r_[cor[1:], len(orden)]
    for a_, z_ in zip(cor, fin):
        ix = orden[a_:z_]; q = P[ix].reshape(-1, 3); b = [*q.min(0), *q.max(0)]; c_ = cuando(tag, mat, b); pid[ix] = pieza(*c_[:4], t1=c_[4] if len(c_) > 4 else 99, tag=tag, caja_=b)
    P3.append(P); N3.append(N); UV.append(uv); PZ_.append(pid); MT.append(np.full(len(P), MATS.index(mat))); SO.append(g["sold"])
print("LISTO piezas", len(PIEZAS), MATS, flush=True)

# ---------- segundo juego de coordenadas: cada cara, un trozo propio del mapa de luz ----------
TAM = {"cocina": (1024, 1024), "casa": (2048, 1536)}[QUE]; FRANJA = 96                    # abajo, una franja con una muestra por hoja
MOB = lambda t: (t.split(".")[-1] in ("dentro", "escalera", "viga")) if QUE == "casa" else t.startswith(("silla", "aparato", "lampara", "foco", "mueble"))
OBRAS = {"replanteo", "estacas", "esperas", "pale", "tablones", "arena", "puntal", "sopanda", "pilar", "forjado", "losa", "zocalo"}
LM = [np.full((len(P), 3, 2), -1, "f4") for P in P3]; ATL = [np.zeros(len(P), int) for P in P3]; BO = []
if bpy.context.object: bpy.ops.object.mode_set(mode="OBJECT")
for at in (0, 1):
    vs, fs, ns, ms, de = [], [], [], [], []; base = 0; hojas = []
    for i, g in enumerate(G):
        tq = g["tag"].split(".")[-1]
        if g["mat"] in SIN_LUZ or tq in OBRAS or (g["mat"] not in HOJAS and int(MOB(g["tag"])) != at) or (g["mat"] in HOJAS and at != 1): continue
        if g["mat"] in HOJAS: hojas.append(i); continue
        s = g["sold"]; n = s.max() + 1; v = np.zeros((n, 3), "f4"); v[s.ravel()] = g["P"].reshape(-1, 3); vs.append(v); fs.append(s + base); ns.append(g["N"].reshape(-1, 3)); ms.append(np.full(len(s), MATS.index(g["mat"]))); de.append((i, len(s))); base += n
    F = np.concatenate(fs); me = bpy.data.meshes.new(f"atlas{at}"); V_ = np.concatenate(vs); mala = (F[:, 0] == F[:, 1]) | (F[:, 1] == F[:, 2]) | (F[:, 0] == F[:, 2])
    if mala.any():                                           # caras que se cierran al soldar: se les dan vértices propios para no perder el orden
        ex = np.concatenate([g["P"] for g in (G[i] for i, _ in de)])[mala].reshape(-1, 3); F = F.copy(); F[mala] = np.arange(len(ex)).reshape(-1, 3) + len(V_); V_ = np.concatenate([V_, ex])
    me.vertices.add(len(V_)); me.vertices.foreach_set("co", V_.ravel()); me.loops.add(F.size); me.loops.foreach_set("vertex_index", F.ravel().astype("i4")); me.polygons.add(len(F)); me.polygons.foreach_set("loop_start", np.arange(0, F.size, 3, dtype="i4")); me.update(calc_edges=True)
    me.polygons.foreach_set("material_index", np.concatenate(ms).astype("i4")); me.polygons.foreach_set("use_smooth", np.ones(len(F), bool)); me.normals_split_custom_set(np.concatenate(ns)); mt_de = {m: next(o.data.materials[0] if not o.material_slots else o.material_slots[0].material for o, t, mm in ITEMS if mm == m) for m in MATS}
    for m in MATS: me.materials.append(mt_de[m])
    o = bpy.data.objects.new(f"atlas{at}", me); sc.collection.objects.link(o); me.uv_layers.new(name="luz"); bpy.context.view_layer.objects.active = o; [q.select_set(False) for q in sc.objects]; o.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=2.5 / TAM[at], area_weight=0, correct_aspect=False, scale_to_bounds=False); bpy.ops.object.mode_set(mode="OBJECT")
    me = o.data; q = np.empty(len(me.loops) * 2, "f4"); me.uv_layers["luz"].data.foreach_get("uv", q); q = q.reshape(-1, 3, 2); q /= max(1, q.max()); fr = FRANJA / TAM[at] if at == 1 else 0; q[..., 1] = fr + q[..., 1] * (1 - fr); me.uv_layers["luz"].data.foreach_set("uv", q.ravel()); k = 0
    for i, n in de: LM[i][:] = q[k:k + n]; ATL[i][:] = at; k += n
    BO.append(o); o.hide_render = True
    if hojas:                                                # hojas: el triángulo mayor de cada una ocupa una casilla; las demás leen su centro
        c6 = 6 / TAM[at]; cols = TAM[at] // 6; vv, uu, mm = [], [], []; n = 0
        for i in hojas:
            g = G[i]; comp = np.unique(g["comp"], return_inverse=True)[1]
            for k in range(comp.max() + 1):
                ix = np.flatnonzero(comp == k); m_ = ix[g["ar"][ix].argmax()]; fila, col = divmod(n, cols); fila %= FRANJA // 6; x, y = col * c6, fila * c6; vv.append(g["P"][m_]); uu += [(x, y), (x + c6 * .95, y), (x, y + c6 * .95)]; mm.append(MATS.index(g["mat"])); LM[i][ix] = (x + c6 * .3, y + c6 * .3); ATL[i][ix] = at; n += 1
        me2 = bpy.data.meshes.new("hojas"); me2.from_pydata(np.concatenate(vv).tolist(), [], np.arange(n * 3).reshape(-1, 3).tolist()); me2.uv_layers.new(name="luz").data.foreach_set("uv", np.array(uu, "f4").ravel()); [me2.materials.append(mt_de[m]) for m in MATS]; me2.polygons.foreach_set("material_index", np.array(mm, "i4")); o2 = bpy.data.objects.new("hojas", me2); sc.collection.objects.link(o2); o2.hide_render = True; BO.append(o2); print("LISTO hojas", n, flush=True)
np.savez_compressed(os.path.join(DM, "geo.npz"), P=np.concatenate(P3).astype("f4"), N=np.concatenate(N3).astype("f4"), uv=np.concatenate(UV), lm=np.concatenate(LM), at=np.concatenate(ATL).astype("i1"), pieza=np.concatenate(PZ_).astype("i4"), mat=np.concatenate(MT).astype("i4"))
json.dump(dict(mats=MATS, piezas=PIEZAS, lamparas=LAMPARAS, atlas=TAM), open(os.path.join(DM, "piezas.json"), "w")); print("LISTO exportado", flush=True)
if os.environ.get("SOLO_GEO"): sys.exit(0)

# ---------- luz ----------
bpy.context.view_layer.material_override = None; c.use_denoising = False; c.samples = int(os.environ.get("N", "128")); c.use_adaptive_sampling = False; c.max_bounces = 7; c.diffuse_bounces = 6; c.sample_clamp_indirect = 5; r.bake.margin = 5; r.bake.margin_type = "EXTEND"
HECHAS = {id(o) for i, g in enumerate(G) for o, t, m in ITEMS if (t, m) == (g["tag"], g["mat"]) and LM[i][0, 0, 0] >= 0}   # estas ya están en las mallas de los atlas: si se vieran las dos, se taparían entre sí
def hornea(nombre, pases, cuales=(0, 1), con=None):          # con: qué mallas están en la escena (en la sala vacía, solo la arquitectura)
    for o, t, m in ITEMS:
        if id(o) in HECHAS: o.hide_render = True
    for k, o in enumerate(BO): o.hide_render = con is not None and k not in con
    for at in cuales:
        f = os.path.join(DM, f"luz_{at}_{nombre}.npy")
        if os.path.exists(f): continue
        t0 = time.time(); im = bpy.data.images.new("luz", TAM[at], TAM[at], float_buffer=True, alpha=True); im.generated_color = (0, 0, 0, 0)
        for M in {m for o in BO for m in o.data.materials if m}:
            nt = M.node_tree; n = nt.nodes.get("LUZ") or nt.nodes.new("ShaderNodeTexImage"); n.name = "LUZ"; n.image = im; nt.nodes.active = n; n.select = True
        ob = [BO[0]] if at == 0 else BO[1:]
        for k, o in enumerate(ob):
            [q.select_set(False) for q in sc.objects]; o.select_set(True); bpy.context.view_layer.objects.active = o; o.data.uv_layers.active = o.data.uv_layers["luz"]
            bpy.ops.object.bake(type="DIFFUSE", pass_filter=pases, use_clear=k == 0, margin=5, uv_layer="luz")
        px = np.empty(TAM[at] ** 2 * 4, "f4"); im.pixels.foreach_get(px); np.save(f, px.reshape(TAM[at], TAM[at], 4).astype("f2")); bpy.data.images.remove(im); print("LISTO luz", at, nombre, round(time.time() - t0), flush=True)
for M in {m for o in BO for m in o.data.materials if m}:     # un metal puro no guarda luz difusa: para calcularla, todo es mate
    b_ = M.node_tree.nodes.get("Principled BSDF")
    if b_ and b_.inputs["Metallic"].default_value > 0: b_.inputs["Metallic"].default_value = 0
TODO, REBOTE = {"DIRECT", "INDIRECT"}, {"INDIRECT"}
if QUE == "cocina":
    def pon(k, vacio=False):
        fase(3 if vacio else 5)
        for x in OBJ:
            if x.get("fuera"): x["o"].hide_render = True
            elif x["tag"] in ("cubierta", "marco", "cristal", "tarima", "zocalo", "peldano"): x["o"].hide_render = False
        luz(k); HUECO.hide_render = RELLENO.hide_render = True; bg.inputs[1].default_value = .3 if k == "dia" else .004
    prado_ = caja("prado", (-40, -.3, -40), (40, -.02, 40), "terra"); PR_ = nuevo("prado_luz", "#7f8a4e", 1); prado_.data.materials[0] = PR_; OBJ[-1]["base"] = PR_; OBJ[-1]["fuera"] = True
    solL = lambda: (setattr(SOL, "rotation_euler", V((-.62, .62, .48)).normalized().to_track_quat("Z", "Y").to_euler()), setattr(SOL.data, "energy", 5.0), setattr(SOL.data, "color", (1, .9, .76)))   # el sol del juego: entra por los dos lados de vidrio
    for nom, vac, cu in (("vacio", True, (0,)), ("dia", False, (0, 1))):
        pon("dia", vac); prado_.hide_render = False; SOL.hide_render = True; hornea(nom + "_cielo", TODO, cu, (0,) if vac else None)
        SOL.hide_render = False; solL(); bg.inputs[1].default_value = 0; hornea(nom + "_sol", REBOTE, cu, (0,) if vac else None)
    pon("noche"); prado_.hide_render = False; SOL.hide_render = True; bg.inputs[1].default_value = .0; hornea("noche", TODO)
else:
    for o, A, lv in HUECO: o.hide_render = True
    TECHO.hide_render = True
    for o, l in LAMP: o.hide_render = True
    glow.inputs["Emission Strength"].default_value = 0
    sol("day"); SOL.hide_render = True; hornea("dia_cielo", TODO); SOL.hide_render = False; bg.inputs[1].default_value = 0; hornea("dia_sol", REBOTE)
    SOL.hide_render = True
    for o, l in LAMP: o.hide_render = False; o.data.energy = {"pend": 34, "floor": 28}.get(l["kind"], 22)
    techos = []
    for lv in HOUSE_ROOMS:                                    # una luz de techo por estancia: sin ella, los pasillos y baños quedan a oscuras
        d = bpy.data.lights.new("techo", "AREA"); d.size = .8; d.color = (1, .8, .58); d.energy = lv[4] * 3.2; q = bpy.data.objects.new("techo", d); q.location = V([lv[0], lv[1], lv[2]]); sc.collection.objects.link(q); techos.append(q)
    hornea("noche", TODO)
print("LISTO todo", flush=True); sys.exit(0)
