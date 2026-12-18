# -*- coding: utf-8 -*-
# © 2026 Unis-Cité Val-d’Oise. Tous droits réservés. Reproduction ou réutilisation interdite sans autorisation écrite (voir LICENSE).
"""Génère les pages du site et les fichiers audio de la lecture à voix haute.

Utilisation :  pip install piper-tts   puis   python3 outils/build.py
La voix (fr_FR-siwis-medium.onnx et .onnx.json) va dans outils/voix/ (non versionnée),
ou dans le dossier indiqué par la variable PIPER_VOIX.
Seules les phrases nouvelles ou modifiées sont enregistrées ; les autres sont réutilisées."""
import json, os, re, sys, hashlib, wave, subprocess, tempfile
sys.path.insert(0, os.path.dirname(__file__))
from modules import *
import diaporamas as DIAPOS
STATS_URL = os.environ.get("STATS_URL_TEST", STATS_URL)
AGENDA_URL = os.environ.get("AGENDA_URL_TEST", AGENDA_URL)

R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VOIX = os.environ.get('PIPER_VOIX', os.path.join(R, 'outils', 'voix'))
AUD = os.path.join(R, 'audio')
os.makedirs(AUD, exist_ok=True)

# ---------- Clé de lecture (même règle que cle() dans app.js) ----------
RE_EMOJI = re.compile('[\U0001F000-\U0001FAFF←-⇿⌀-➿⬀-⯿️‍⃣]')
def cle(s): return re.sub(r'\s+', ' ', RE_EMOJI.sub('', s)).strip()

# ---------- Texte tel qu’il sera prononcé ----------
def prononcer(s):
    s = cle(s)
    s = s.replace('SIREN 398 191 569', 'numéro Siren : 398, 191, 569').replace(', CA 94107', ', Californie, 94107')
    s = s.replace('0 800 06 66 66', 'zéro huit cents, zéro six, soixante-six, soixante-six').replace('0 800 112 112', 'zéro huit cents, cent douze, cent douze')
    s = s.replace('«', '').replace('»', '').replace('…', '.').replace('’', "'")
    s = re.sub(r'(\d)[\s  ](\d{3})\b', r'\1\2', s)
    s = re.sub(r'(\d+),(\d\d) €', r'\1 euro \2', s)
    s = re.sub(r'\b(Question|Réponse|Situation|Étape) 1\b', r'\1 une', s)
    s = re.sub(r'(\d+) h/24', r'\1 heures sur 24', s)
    s = re.sub(r'\b1 h (\d\d)\b', r'une heure \1', s)
    s = re.sub(r'\b(\d) h (\d\d)\b', r'\1 heures \2', s)
    s = re.sub(r'(\d+) h\b', r'\1 heures', s)
    s = s.replace('©', '').replace('GitHub, Inc.,', 'GitHub,').replace('GitHub', 'Guite-Heub').replace(' Jr. ', ' Junior ')
    s = re.sub(r'\bL\.(\d+)-(\d+)', r'L \1 tiret \2', s)
    s = re.sub(r'\bCCAS\b', 'cé-cé-a-esse', s)
    s = s.replace('support.github.com', 'support point guite-heub point com')
    s = re.sub(r'\bdpo@', 'dé-pé-o arobase ', s)
    s = s.replace('€', 'euros').replace('17Cyber', 'dix-sept Cyber').replace('17cyber', 'dix-sept cyber').replace('Dr ', 'Docteur ')
    s = re.sub(r'\bn°\s*', 'numéro ', s)
    def adresse(m):
        t = m.group(0)
        return t.replace('@', ' arobase ').replace('.', ' point ').replace('-', ' ')
    s = re.sub(r'[\w.-]+@[\w-]+(?:\.[\w-]+)+', adresse, s)
    s = re.sub(r'\b[\w-]+(?:\.(?:info|com|fr|gouv))+\b', adresse, s)
    s = re.sub(r'\bameli\b', 'améli', s)
    s = re.sub(r'\bIA\b', 'intelligence artificielle', s)
    s = re.sub(r'\bQR\b', 'ku-erre', s).replace('cfspart', 'cé effe esse part').replace('Wi-Fi', 'wifi')
    s = re.sub(r'\bMSA\b', 'emme, esse, a', s)
    s = s.replace('FranceConnect', 'France Connècte').replace('impots', 'impôts')
    s = re.sub(r'\bgouv\b', 'gouve', s)
    s = re.sub(r'\bANTS\b', 'a-enne-té-esse', s)
    s = re.sub(r'\bSMS\b', 'esse-aime-esse', s)
    s = re.sub(r'\b([A-ZÉÈ]{4,})\b', lambda m: m.group(1).capitalize(), s)
    s = re.sub(r'\s+', ' ', s).strip()
    return s

# ---------- Indices dans le texte ----------
RE_IND = re.compile(r'\[\[(.+?)\|(.+?)\|(.+?)\]\]')
def segs(txt):
    out, pos = [], 0
    for m in RE_IND.finditer(txt):
        if m.start() > pos: out.append(txt[pos:m.start()])
        t, titre, i = m.groups()
        out.append({"t": t, "titre": titre, "i": i, "lecture": f"{titre} : {i}"})
        pos = m.end()
    if pos < len(txt): out.append(txt[pos:])
    return out
def plat(txt): return RE_IND.sub(lambda m: m.group(1), txt)

def preparer_support(s):
    """Transforme les champs texte en segments et prépare la lecture."""
    s = dict(s)
    lect = []
    if s['type'] == 'sms':
        lect = [f"SMS reçu de {plat(s['de'])}.", plat(s['texte'])]
    elif s['type'] == 'appel':
        lect = [f"Appel entrant : {plat(s['de'])}.", "Au bout du fil :", plat(s['texte'])]
    elif s['type'] == 'mail':
        lect = [f"Mail reçu de {plat(s['de'])}, adresse {plat(s['adresse'])}.", f"Objet : {plat(s['objet'])}.", plat(s['texte']), f"Bouton : {plat(s['bouton'])}."]
    elif s['type'] == 'video':
        lect = [f"Vidéo sponsorisée avec {plat(s['de'])}.", plat(s['texte'])] + ([f"Bouton : {cle(s['bouton'])}."] if s.get('bouton') else [])
    elif s['type'] == 'porte':
        lect = [f"On sonne à la porte : {plat(s['de'])}.", plat(s['texte'])]
    elif s['type'] == 'whatsapp':
        lect = [f"Message WhatsApp de {plat(s['de'])}.", plat(s['texte'])]
    elif s['type'] == 'site':
        lect = [f"Page internet à l’adresse {plat(s['adresse'])}.", plat(s['titre']), plat(s['texte'])] + ([f"Bouton : {plat(s['bouton'])}."] if s.get('bouton') else [])
    elif s['type'] == 'qr':
        lect = [f"{s.get('lieu','')} : une affiche avec un QR code.", plat(s['titre']), plat(s['texte']), f"En le scannant, le téléphone ouvre l’adresse : {plat(s['adresse'])}."]
    elif s['type'] == 'annonce':
        lect = [f"Petite annonce : {plat(s['titre'])}, prix {plat(s['prix'])}, {s.get('lieu','')}.", f"Vendeur : {plat(s['de'])}."] + ([f"Message du vendeur : {plat(s['message'])}"] if s.get('message') else [])
    indices = []
    for k in ('de', 'adresse', 'objet', 'texte', 'bouton', 'numero', 'titre', 'prix', 'message'):
        if k in s and isinstance(s[k], str):
            sg = segs(s[k])
            indices += [x for x in sg if isinstance(x, dict)]
            s[k] = sg
    return s, lect, indices

def preparer_questions(liste):
    out = []
    for q in liste:
        q = dict(q)
        if 'support' in q:
            s, lect, ind = preparer_support(q['support'])
            q['support'] = s; q['lecture'] = lect
            if ind and q.get('reponse') == 'oui': q['indices'] = ind
        out.append(q)
    return out

# ---------- Toutes les phrases à enregistrer ----------
def phrases_T():
    out = []
    for k, v in T.items():
        if '{' not in v: out.append(v); continue
        p = PLAGES.get(k)
        if k in ('question', 'situation', 'etape'):
            for n in p: out += [v.format(i=i, n=n) for i in range(1, n + 1)]
        elif k == 'reponseNum': out += [v.format(i=i) for i in range(1, p + 1)]
        elif k == 'missionConsigne': out += [v.format(n=n) for n in p]
        elif k in ('missionCompteur', 'dangersCompteur'):
            for n in p: out += [v.format(x=x, n=n) for x in range(0, n + 1)]
        elif k == 'ordreQuelle': out += [v.format(k=i) for i in range(1, p + 1)]
    out += [str(i) for i in range(0, 101)]
    return out

def collecter(o, acc):
    """Récupère toutes les chaînes d’une structure de données (sauf ids/types/icônes)."""
    if isinstance(o, str): acc.append(o)
    elif isinstance(o, list):
        for x in o: collecter(x, acc)
    elif isinstance(o, dict):
        for k, v in o.items():
            if k in ('id', 'type', 'reponse', 'icone', 'classe', 'couleur', 'initiale', 'carte', 'logo', 'svg', 'bon', 'envoi', 't', 'support', 'nom', 'i', 'stat'): continue
            collecter(v, acc)

# ---------- Synthèse vocale ----------
_voix = None
def voix():
    global _voix
    if _voix is None:
        from piper import PiperVoice
        M = os.path.join(VOIX, 'fr_FR-siwis-medium')
        _voix = PiperVoice.load(M + '.onnx', M + '.onnx.json')
    return _voix
def fichier_audio(texte):
    parle = prononcer(texte)
    h = hashlib.sha1(parle.encode('utf-8')).hexdigest()[:12]
    nom = h + '.mp3'
    chemin = os.path.join(AUD, nom)
    if not os.path.exists(chemin):
        from piper import SynthesisConfig
        with tempfile.NamedTemporaryFile(suffix='.wav') as tmp:
            with wave.open(tmp.name, 'wb') as w:
                voix().synthesize_wav(parle, w, syn_config=SynthesisConfig(length_scale=1.12))
            subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', tmp.name, '-af', 'apad=pad_dur=0.3',
                            '-ac', '1', '-c:a', 'libmp3lame', '-b:a', '40k', chemin], check=True)
    return nom


# ====================================================================== PAGES
def J(o): return json.dumps(o, ensure_ascii=False, separators=(',', ':'))
def empreinte(texte):
    """FNV-1a 32 bits sur les unités UTF-16, en base 36 : la même chose que empreinte() dans app.js."""
    x, b = 0x811c9dc5, texte.encode('utf-16-le')
    for i in range(0, len(b), 2):
        x ^= b[i] | (b[i + 1] << 8); x = (x * 0x01000193) & 0xffffffff
    t, c = '', '0123456789abcdefghijklmnopqrstuvwxyz'
    while True:
        x, r = divmod(x, 36); t = c[r] + t
        if not x: return t
EMPREINTES = {}
def audio_compact(manifeste):
    """{texte: fichier} → {empreinte: fichier}, en vérifiant qu’aucune empreinte n’est partagée par deux textes."""
    out = {}
    for k, f in manifeste.items():
        e = empreinte(k)
        if EMPREINTES.setdefault(e, k) != k: raise SystemExit(f'Empreinte audio en double : {k!r} / {EMPREINTES[e]!r}')
        out[e] = f
    return out
def esc(t): return t.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;').replace('"', '&quot;')

ENTETE = '''<a class="evitement" href="#contenu">Aller au contenu</a>
<div class="bandeau-projection" role="region" aria-label="Mode atelier">
  <span>📽️ Mode atelier (projection)</span>
  <button type="button" class="btn-outil" id="btn-plein-ecran">⛶ Plein écran</button>
  <button type="button" class="btn-outil" id="btn-quitter-projection">Quitter le mode atelier</button>
</div>
<header class="bandeau">
  <a class="accueil" href="index.html"><span aria-hidden="true">🏠 </span>Jeux de prévention</a>
  <div class="outils" role="group" aria-label="Réglages rapides">
    <button type="button" class="btn-outil" id="btn-voix">🔊 Écouter</button>
    <button type="button" class="btn-outil" id="btn-taille" aria-pressed="false">A+ Agrandir</button>
    <button type="button" class="btn-outil" id="btn-reglages" aria-expanded="false" aria-controls="reglages">⚙️ Réglages</button>
  </div>
</header>
<div id="reglages" class="reglages" hidden>
  <p>Réglages, gardés sur cet appareil :</p>
  <div class="outils" role="group" aria-label="Réglages">
    <button type="button" class="btn-outil" id="btn-auto" aria-pressed="false">Lecture auto : non</button>
    <button type="button" class="btn-outil" id="btn-vitesse">🗣️ Voix : normale</button>
    <button type="button" class="btn-outil" id="btn-sons" aria-pressed="true">🔔 Sons : oui</button>
    <button type="button" class="btn-outil" id="btn-falc" aria-pressed="false">📖 Facile à lire : non</button>
    <button type="button" class="btn-outil" id="btn-dys" aria-pressed="false">🔤 Police dyslexie : non</button>
    <button type="button" class="btn-outil" id="btn-installer">📲 Installer l’application</button>
  </div>
</div>'''

COPYRIGHT_HTML = ("© 2026 Unis-Cité Val-d’Oise (association Unis-Cité). Tous droits réservés. "
                  "Textes, jeux, illustrations, diaporamas, enregistrements audio et code source protégés par le droit d’auteur "
                  "(Code de la propriété intellectuelle). Toute copie, reproduction ou réutilisation, totale ou partielle, "
                  "sans autorisation écrite d’Unis-Cité Val-d’Oise est interdite. Voir droits.html. Contact : prevuc95@gmail.com")
PIED = '''<footer>
  <div class="logos">
    <img src="img/unis-cite.png" alt="Unis-Cité" width="165" height="54" loading="lazy" decoding="async">
    <img src="img/service-civique.png" alt="Service civique" width="90" height="54" loading="lazy" decoding="async">
  </div>
  <p>Proposé par les volontaires en service civique d’Unis-Cité (Val-d’Oise). Gratuit, sans inscription, sans cookie. Statistiques anonymes pour améliorer nos ateliers : <a href="accessibilite.html#statistiques">en savoir plus</a>.</p>
  <p class="droits">© 2026 Unis-Cité Val-d’Oise. Tous droits réservés. Les jeux, les diaporamas et le code de ce site ne peuvent pas être copiés ni réutilisés sans notre autorisation écrite : <a href="droits.html">droits d’auteur</a>.</p>
  <nav aria-label="Liens utiles"><a href="index.html">Accueil</a> <a href="numeros.html">Numéros utiles</a> <a href="diaporamas.html">Diaporamas</a> <a href="diplomes.html">Diplômes</a> <a href="organiser.html">Organiser un atelier</a> <a href="agenda.html">Agenda</a> <a href="atelier.html">Mode atelier</a> <a href="accessibilite.html">Accessibilité et réglages</a> <a href="droits.html">Mentions légales</a></nav>
</footer>'''

PAGES = []
# Une couleur par thème : on la retrouve sur la carte de l’accueil, la page du thème et chaque jeu (contraste AA sur blanc).
TEINTES = {'arnaques': '#1F4FA8', 'chutes': '#1E7A3C', 'ia': '#6B3FB0', 'demarches': '#0F6E7A', 'achats': '#A8430F', 'messageries': '#A3166B',
           'motsdepasse': '#5B6300', 'demarchage': '#8A5A00', 'gestes': '#374151', 'urgences': '#B3261E'}
def teinte_de(jeu_id):
    if jeu_id in TEINTES: return TEINTES[jeu_id]
    for t in THEMES:
        if any(m['id'] == jeu_id for m in t['modules']): return TEINTES.get(t['id'])
    for d in DIAPOS.DECKS:
        if jeu_id in (d['id'], 'diapo-' + d['id'], 'deroule-' + d['id'], 'sondage-' + d['id']): return TEINTES.get(d.get('theme') or d['id'])
    return None

def page(fichier, titre, h1, intro, corps, phrases, script='', jeu=False, lecture_page=None, jeu_id='accueil', extra_js=None, noindex=False):
    phrases = list(phrases) + [h1, intro] + (lecture_page or [])
    manifeste = {}
    for p in phrases:
        k = cle(p)
        if k and k not in manifeste: manifeste[k] = fichier_audio(k)
    lecture_page = lecture_page or [h1, intro]
    entete_jeu = '''<div class="entete-jeu"><p class="progression" id="progression"></p><p class="etoiles" id="etoiles">⭐ 0 étoile</p></div>
<div class="barre" id="barre-jeu" aria-hidden="true"><div></div></div>
<div id="jeu"></div>''' if jeu else ''
    js = ''.join(f'window.{k}={J(v)};\n' for k, v in (extra_js or {}).items())
    html = f'''<!DOCTYPE html>
<!-- {COPYRIGHT_HTML} -->
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="author" content="Unis-Cité Val-d’Oise">
<meta name="copyright" content="© 2026 Unis-Cité Val-d’Oise. Tous droits réservés.">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{esc(titre)} – Jeux de prévention Unis-Cité</title>
<meta name="description" content="Petits jeux pour apprendre à éviter les arnaques, les chutes et les pièges du numérique. Proposés par les volontaires Unis-Cité du Val-d’Oise.">
<meta name="theme-color" content="#F39200">
{'<meta name="robots" content="noindex, nofollow">' if noindex else ''}
<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" href="img/icone-192.png">
<link rel="apple-touch-icon" href="img/icone-180.png">
<link rel="stylesheet" href="style.min.css">
</head>
<body{" class=\"page-module\"" if jeu else ""}{f' style="--teinte:{teinte_de(jeu_id)}"' if teinte_de(jeu_id) else ""}>
{ENTETE}
<main id="contenu" tabindex="-1">
<div id="entete-page">
<h1>{h1}</h1>
<p class="intro">{intro}</p>
</div>
{corps}
{entete_jeu}
</main>
{PIED}
<div id="annonce" class="vh" aria-live="polite"></div>
<script>
window.AUDIO={J(audio_compact(manifeste))};
window.LECTURE_PAGE={J(lecture_page)};
window.JEU_ID={J(jeu_id)};
window.STATS_URL={J(STATS_URL)};
{js}</script>
<script src="textes.js"></script>
<script src="app.min.js"></script>
{script.replace('.js"', '.min.js"')}
</body>
</html>
'''
    open(os.path.join(R, fichier), 'w').write(html)
    PAGES.append(fichier)
    return manifeste

tous = {}

# ---------------- préparation des modules
src_svg = open(os.path.join(R, 'outils', 'salon.svg.part')).read()
SVG_SALON = f'<svg viewBox="0 0 {W} {H}" aria-hidden="true" focusable="false">{src_svg}</svg>'
def zones_salon():
    out = []
    for (zid, nom, danger, x, y, w, h, titre, texte) in ZONES:
        z = {"id": zid, "nom": nom, "danger": danger, "x": round(x / W * 100, 2), "y": round(y / H * 100, 2),
             "w": round(w / W * 100, 2), "h": round(h / H * 100, 2), "titre": titre, "texte": texte,
             "annonce": ("✔ Danger trouvé : " + titre[0].lower() + titre[1:] + ".") if danger else ("👍 Pas de danger : " + titre[0].lower() + titre[1:] + ".")}
        if texte in FACILE: z["facile"] = FACILE[texte]
        out.append(z)
    out.sort(key=lambda z: z['x'] + z['w'] / 2)
    return out

def donnees_module(m):
    d = {k: v for k, v in m.items() if k not in ('questions',)}
    phrases = [m['titre'], m['intro']] + m.get('reflexes', [])
    if m['type'] == 'quiz':
        d['questions'] = preparer_questions(m['questions'])
        collecter(d['questions'], phrases); collecter(m.get('choix', []), phrases)
        phrases += [m['consigne']]
    elif m['type'] == 'chat':
        collecter(m['tours'], phrases)
    elif m['type'] == 'salon':
        d['zones'] = zones_salon(); d['svg'] = SVG_SALON
        collecter(d['zones'], phrases)
    elif m['type'] == 'ordre':
        collecter(m['etapes'], phrases); collecter(m['fin'], phrases); phrases += [m['consigne'], m['aide']]
    elif m['type'] == 'simulation':
        s = m['simu']
        for e in s['etapes']:
            ec = e['ecran']
            phrases += [e['consigne'], e['aide']]
            if ec.get('texte'): phrases.append(ec['texte'])
            if ec.get('requete'): phrases.append('Recherche : ' + ec['requete'])
            phrases += [b['texte'] for b in ec.get('bulles', [])]
            for op in e['options']:
                phrases.append(op['label'] + (', ' + op['sous'] if op.get('sous') else '') + (', ' + op['tag'] if op.get('tag') else ''))
        phrases += [s['fin']['titre'], s['fin']['texte']]
    collecter(NIVEAUX, phrases)
    return d, phrases

# ---------------- diplômes (PDF faits à partir du design des diplômes, dossier diplomes/)
DIPLOMES = [
 {"id": "arnaques", "titre": "Diplôme de détective anti-arnaque", "atelier": "Atelier « Arnaques »", "couleur": "orange",
  "texte": "Pour l’atelier sur les arnaques : faux SMS, faux conseillers, faux sites."},
 {"id": "chutes", "titre": "Diplôme de champion·ne de l’équilibre", "atelier": "Atelier « Prévention des chutes »", "couleur": "vert",
  "texte": "Pour l’atelier sur les chutes : les dangers de la maison et les bons gestes pour se relever."},
 {"id": "intelligence-artificielle", "titre": "Diplôme d’utilisateur·rice averti·e de l’IA", "atelier": "Atelier « Intelligence artificielle »", "couleur": "bleu",
  "texte": "Pour l’atelier sur l’intelligence artificielle : s’en servir avec prudence, sans tomber dans ses pièges."},
 {"id": "urgences-et-maison", "titre": "Diplôme de sentinelle de la maison", "atelier": "Atelier « Urgences et maison »", "couleur": "rouge",
  "texte": "Pour l’atelier sur les urgences : appeler les secours et se protéger du monoxyde de carbone."},
 {"id": "prevention", "titre": "Diplôme de pro de la prévention", "atelier": "Pour tous les autres ateliers", "couleur": "orange",
  "texte": "Un diplôme pour n’importe quel atelier : une ligne permet d’écrire le nom de l’atelier à la main."},
]
DIPLOME_DU_THEME = {"arnaques": "arnaques", "demarchage": "arnaques", "achats": "arnaques", "messageries": "arnaques",
                    "chutes": "chutes", "ia": "intelligence-artificielle", "urgences": "urgences-et-maison"}

# ---------------- pages modules
ordre_modules = TOUS_MODULES
for t in THEMES:
    for idx, m in enumerate(t['modules']):
        d, phrases = donnees_module(m)
        g = ordre_modules.index(m)
        suivant = ordre_modules[g + 1] if g + 1 < len(ordre_modules) else None
        h1 = f"{m['emoji']} {m['titre']}"
        lp = [h1, m['intro']]
        tous['m-' + m['id']] = page(f"m-{m['id']}.html", m['titre'], h1, m['intro'], '', phrases, jeu=True, lecture_page=lp, jeu_id=m['id'],
            extra_js={"MODULE": d, "NIVEAUX": NIVEAUX, "THEME_PAGE": f"{t['id']}.html", "PARTAGE": m['titre'], "DIPLOME": DIPLOME_DU_THEME.get(t['id'], 'prevention'),
                      "SUIVANT": ({"href": f"m-{suivant['id']}.html", "titre": suivant['titre']} if suivant else None)})

# ---------------- questions de départ et d'arrivée des diaporamas (une page par diaporama)
for d in DIAPOS.DECKS:
    if d['id'] not in DIAPOS.SONDAGES: continue
    m = DIAPOS.module_sondage(d)
    phrases = [m['titre'], m['intro']]
    for q in m['questions']:
        phrases.append(q['texte'])
        phrases += [f"{DIAPOS.LETTRES[k]} : {c}" for k, c in enumerate(q['choix'])]
        phrases.append(f"La bonne réponse : {DIAPOS.LETTRES[q['bonne']]}, {q['choix'][q['bonne']]}.")
    h1 = f"{m['emoji']} {m['titre']}"
    tous['m-' + m['id']] = page(f"m-{m['id']}.html", m['titre'], h1, m['intro'], '', phrases, jeu=True, lecture_page=[h1, m['intro']], jeu_id=m['id'],
        extra_js={"MODULE": m, "NIVEAUX": NIVEAUX, "THEME_PAGE": f"diapo-{d['id']}.html", "DIPLOME": "prevention", "SUIVANT": None})

# ---------------- pages thème
for t in THEMES:
    cartes = ''.join(
        f'<a class="carte-jeu carte-module" href="m-{m["id"]}.html" data-module="{m["id"]}"><span class="emoji" aria-hidden="true">{m["emoji"]}</span>'
        f'<span class="infos"><strong>{esc(m["titre"])}</strong><span class="duree">⏱ {m["duree"]} · {esc(m["intro"])}</span></span><span class="etat">À faire</span></a>'
        for m in t['modules'])
    deck = next((d for d in DIAPOS.proposes() if d['theme'] == t['id']), None)
    lien_diapo = f'<a class="btn" href="diapo-{deck["id"]}.html">📽️ Revoir le diaporama de l’atelier</a>' if deck else ''
    corps = f'<nav class="modules" aria-label="Modules du thème">{cartes}</nav><div class="liens-bas">{lien_diapo}<a class="btn" href="index.html">← Tous les thèmes</a></div>'
    h1 = f"{t['emoji']} {t['titre']}"
    intro = f"{t['sous']}. Choisissez un module : chacun dure 2 à 4 minutes, et se valide avec 6 bonnes réponses sur 10."
    lp = [h1, intro] + [f"{m['titre']} : {m['intro']}" for m in t['modules']]
    tous['t-' + t['id']] = page(f"{t['id']}.html", t['titre'], h1, intro, corps, lp, lecture_page=lp, jeu_id=t['id'], extra_js={"PARTAGE": t['titre']})

# ---------------- accueil
cartes = ''.join(
    f'<a class="carte-jeu carte-theme" style="--teinte:{TEINTES.get(t["id"], "#1F2A44")}" href="{t["id"]}.html" data-theme-modules="{",".join(m["id"] for m in t["modules"])}"><span class="emoji" aria-hidden="true">{t["emoji"]}</span>'
    f'<strong>{esc(t["titre"])}</strong><span class="sous">{esc(t["sous"])}</span><span class="etat">Jeux réussis : 0</span></a>' for t in THEMES)
astuce = "Astuce : le bouton Écouter lit la page à voix haute. Le bouton Réglages permet de ralentir la voix, d’avoir des textes faciles à lire ou une police adaptée à la dyslexie."
LANGUES_LIENS = ' · '.join(f'<a href="{c}.html" lang="{c}" hreflang="{c}">{X["nom"]}</a>' for c, X in __import__('traductions').LANGUES.items())
def _lien(href, emoji, texte, extra=''):
    return f'<a class="lien-rapide" href="{href}"><span aria-hidden="true">{emoji}</span><span>{texte}</span>{extra}</a>'
GROUPES = [
    ("🧰", "Pratique", [_lien("numeros.html", "☎️", "Numéros utiles"), _lien("diaporamas.html", "🖼️", "Revoir les diaporamas"),
                       _lien("accessibilite.html#installer", "📲", "Installer sur mon téléphone"), _lien("accessibilite.html", "⚙️", "Réglages : voix, taille, lecture facile")],
     f'<p class="langues">🌍 Numéros utiles et arnaques en {LANGUES_LIENS}</p>'),
    ("🤝", "Vous êtes un CCAS, une mairie, une résidence ?", [_lien("organiser.html", "📋", "Organiser un atelier gratuit"), _lien("agenda.html", "📅", "Voir nos disponibilités et demander une date")], ''),
    ("🎤", "Vous êtes volontaire ?", [_lien("atelier.html", "📽️", "Mode atelier : projeter les jeux"), _lien("diplomes.html", "🎓", "Diplômes à imprimer"), _lien("volontaires.html", "🔐", "Espace volontaires")], ''),
]
blocs = ''.join(f'<section class="groupe-liens" aria-labelledby="g{i}"><h2 id="g{i}"><span aria-hidden="true">{e} </span>{esc(t)}</h2><div class="liens-rapides">{"".join(l)}</div>{x}</section>'
                for i, (e, t, l, x) in enumerate(GROUPES))
corps = ('<div id="reprendre"></div>'
         '<a class="carnet-numeros" href="numeros.html"><span class="carnet-titre"><span aria-hidden="true">☎️ </span>Les numéros à connaître</span>'
         '<span class="carnet-liste"><span><b>15</b> SAMU</span><span><b>17</b> Police</span><span><b>18</b> Pompiers</span><span><b>112</b> Urgences</span></span>'
         '<span class="carnet-plus">Tous les numéros utiles</span></a>'
         f'<h2 class="titre-themes">Choisissez un thème</h2><nav class="jeux jeux-themes" aria-label="Choisir un thème">{cartes}</nav>'
         '<section class="prochains" id="prochains-ateliers" hidden></section>'
         f'{blocs}<p class="intro astuce">{astuce}</p>')
h1, intro = "Bienvenue !", "Des petits jeux pour réviser ce qu’on a vu pendant les ateliers. Chaque jeu dure quelques minutes, sans chrono. Vos jeux réussis sont gardés sur cet appareil."
lp = [h1, intro, "Choisissez un thème :"] + [f"{t['titre']} : {t['sous']}." for t in THEMES] + [astuce]
# La question du jour : une phrase vrai/faux tirée des modules (la même pour tout le monde, chaque jour).
QDJ = []
for t in THEMES:
    for m in t['modules']:
        if m['type'] != 'quiz': continue
        for q in m.get('questions', []):
            if q.get('reponse') in ('vrai', 'faux') and q.get('texte') and not q.get('action'):
                QDJ.append({"texte": q['texte'], "reponse": q['reponse'], "explication": q['explication'], "facile": q.get('facile'),
                            "stat": q['stat'], "module": m['id'], "titre": m['titre']})
corps = corps.replace('<section class="prochains"', '<section class="question qdj" id="question-du-jour" aria-labelledby="qdj-h" hidden></section><section class="prochains"', 1)
open(os.path.join(R, 'qdj.json'), 'w').write(J(QDJ))   # chargé par l’accueil seulement quand il en a besoin
qdj_phrases = [x for q in QDJ for x in (q['texte'], q['explication'], q['facile']) if x] + ['Vrai', 'Faux']
tous['index'] = page('index.html', 'Accueil', h1, intro, corps, lp + qdj_phrases, lecture_page=lp, extra_js={"PARTAGE": "Jeux de prévention Unis-Cité", "AGENDA_URL": AGENDA_URL, "MODULES_INFOS": {m["id"]: [m["titre"], m["emoji"], t["id"]] for t in THEMES for m in t["modules"]}}, script='<script src="agenda.js"></script>')

# ---------------- mode atelier
liste = ''.join(f'<h2>{t["emoji"]} {esc(t["titre"])}</h2><div class="modules">' + ''.join(
    f'<a class="carte-jeu carte-module" href="m-{m["id"]}.html?projection=1"><span class="emoji" aria-hidden="true">{m["emoji"]}</span><span class="infos"><strong>▶ {esc(m["titre"])}</strong><span class="duree">⏱ {m["duree"]}</span></span></a>'
    for m in t['modules']) + '</div>' for t in THEMES)
aide_atelier = ("Comment faire : branchez l’ordinateur au vidéoprojecteur, choisissez un module, puis touchez « Plein écran ». "
                "Pour chaque question, le groupe vote à main levée, et vous touchez la réponse choisie par la majorité. "
                "Les questions changent à chaque partie. En mode atelier, les réponses du groupe ne sont pas comptées dans les statistiques, seulement le nombre de séances.")
aide_diapos = ("Les diaporamas des ateliers sont aussi sur le site, avec les exercices glissés au bon moment : "
               "ouvrez-en un, touchez « Plein écran », puis avancez avec les flèches du clavier ou les boutons. "
               "Vos notes d’animateur s’affichent avec le bouton « Notes de l’animateur ».")
liens_deroules = '<ul class="liens-deroules">' + ''.join(
    f'<li><a href="deroule-{d["id"]}.html">🖨️ Déroulé à imprimer : {esc(d["titre"])}</a></li>' for d in DIAPOS.proposes()) + \
    '<li><a href="diplomes/Affiche-jeux-prevention.pdf">🖼️ L’affiche du site à imprimer (A4, PDF), avec un QR code : pour les résidences, les CCAS et les clubs</a></li></ul>'
def ko_papier(i): f = os.path.join(R, 'papier', f'Atelier-sans-ecran-{i}.pdf'); return round(os.path.getsize(f) / 1024 / 1024, 1) if os.path.exists(f) else 0
def _pages_pdf(f):
    try: return len(re.findall(rb'/Type\s*/Page[^s]', open(f, 'rb').read()))
    except OSError: return 0
liens_papier = '<ul class="liens-deroules">' + ''.join(
    f'<li><a href="papier/Atelier-sans-ecran-{d["id"]}.pdf" type="application/pdf">📄 Version sans écran : {esc(d["titre"])} <span class="petit">(PDF, {_pages_pdf(os.path.join(R, "papier", "Atelier-sans-ecran-" + d["id"] + ".pdf"))} pages, {str(ko_papier(d["id"])).replace(".", ",")} Mo)</span></a></li>'
    for d in DIAPOS.proposes()) + '<li><a href="papier/Feuille-de-presence.pdf" type="application/pdf">📝 Feuille de présence sans nom (âges, femmes et hommes) <span class="petit">(PDF, 1 page)</span></a></li></ul>'
liens_diapos = '<div class="modules">' + ''.join(
    f'<a class="carte-jeu carte-module" href="diapo-{d["id"]}.html"><span class="emoji" aria-hidden="true">{d["emoji"]}</span><span class="infos"><strong>▶ {esc(d["titre"])}</strong><span class="duree">{esc(d["sous"])}</span></span></a>'
    for d in DIAPOS.proposes()) + '</div>'
corps = ('<p class="retour info">🔐 Agenda, demandes des partenaires et disponibilités : <a href="volontaires.html">l’espace volontaires</a>.</p>'
         f'<h2>🖼️ Les diaporamas</h2><p>{aide_diapos}</p>{liens_diapos}'
         f'<h2 id="deroules">🖨️ Les déroulés de l’animateur</h2><p>Pour préparer l’atelier : chaque diapo avec l’heure prévue et ce qu’il faut dire. Pratique pour une première animation.</p>{liens_deroules}'
         '<h2 id="sans-ecran">📄 Sans vidéoprojecteur : la version sur papier</h2><p>Pas d’écran sur place, ou une panne ? Chaque atelier existe en classeur A4 paysage à imprimer : les diapos en grand, puis chaque question sur une page et sa réponse sur la suivante, avec une feuille de comptage des votes pour le bilan. Imprimez en couleur, recto seul, et glissez les pages dans un porte-vues.</p>'
         + liens_papier +
         '<h2>🎓 Les diplômes</h2><p>À la fin de l’atelier, imprimez les diplômes et remplissez-les à la main. <a href="diplomes.html">Voir les diplômes à imprimer</a>.</p>'
         f'<h2>🎮 Projeter un module seul</h2><p>{aide_atelier}</p>{liste}')
h1, intro = "📽️ Mode atelier", "Pour les volontaires en service civique : projetez un module sur grand écran et jouez avec tout le groupe."
tous['atelier'] = page('atelier.html', 'Mode atelier', h1, intro, corps, [aide_atelier, aide_diapos], lecture_page=[h1, intro, aide_diapos, aide_atelier], jeu_id='atelier')

# ---------------- partenaires : organiser un atelier, agenda public, espace volontaires
ALERTE = ('<form id="form-alerte" class="form-agenda alerte" novalidate><h2 id="alerte-titre">🔔 Aucune date ne vous convient ?</h2>'
          '<p>Laissez votre e-mail : nous vous écrirons <strong>une seule fois</strong>, dès que de nouvelles dates seront ouvertes. Ensuite, votre adresse est effacée.</p>'
          '<p class="champ"><label for="al-email">E-mail *</label><input id="al-email" type="email" autocomplete="email" maxlength="120"></p>'
          '<p class="champ"><label for="al-commune">Commune (facultatif)</label><input id="al-commune" type="text" list="communes-95" maxlength="80"></p>'
          '<p class="piege" aria-hidden="true"><label for="al-site">Ne pas remplir</label><input id="al-site" type="text" tabindex="-1" autocomplete="off"></p>'
          '<p class="case"><input type="checkbox" id="al-accord"><label for="al-accord">J’accepte de recevoir ce message unique. Mon adresse est effacée après l’envoi, et au plus tard après un an.</label></p>'
          '<p class="retour mauvais" role="alert" hidden></p><p><button class="btn" type="submit">Me prévenir</button></p></form>')
COMMUNES_95 = [c[0] for c in json.load(open(os.path.join(R, 'outils', 'communes-95.json')))]   # zone d’intervention : le Val-d’Oise
THEMES_AGENDA = {"arnaques": "Les arnaques : ne vous faites pas avoir !", "chutes": "Prévention des chutes : restons debout !",
                 "ia": "L’intelligence artificielle : mode d’emploi", "urgences": "Urgences et maison : les bons réflexes",
                 "autre": "Autre thème, à définir ensemble"}
import math
DELAI_MODIF_JOURS, DELAI_RESA_JOURS = 7, 14   # mêmes valeurs que dans outils/agenda.gs
TELEPHONES_HTML = '<a href="tel:0612289314">06 12 28 93 14</a> (Nina) ou <a href="tel:0663986225">06 63 98 62 25</a> (Virasay)'
for _d in DIAPOS.DECKS:
    if not _d.get('propose', True): THEMES_AGENDA.pop(_d['id'], None)
def _minutes(d):
    a, b = DIAPOS.duree_atelier(d, {m['id']: m for m in TOUS_MODULES})
    return int(math.ceil((a + b) / 15.0) * 15)   # diapos + jeux en groupe, arrondi au quart d’heure au-dessus
DUREES_AGENDA = {d['id']: _minutes(d) for d in DIAPOS.proposes()}
DUREES_AGENDA.update({'autre': 90})
def _h(m): return ((f"{m // 60} h {m % 60:02d}".replace(" h 00", " h")) if m >= 60 else f"{m} min").replace(" ", "\u00a0")
def _duree(d): return _h(_minutes(d))
cartes_ateliers = ''.join(
    f'<li class="carte-atelier"><p class="quoi">{d["emoji"]} {esc(d["titre"])}</p><p>{esc(d["sous"])}</p>'
    f'<p class="petit">Environ {_duree(d)}, jeux compris.</p><p><a href="diapo-{d["id"]}.html">Voir le diaporama</a></p></li>' for d in DIAPOS.proposes())
ORG = [
 ("Pour qui ?", "Pour les CCAS, les mairies, les résidences autonomie, les EHPAD, les clubs, les centres sociaux, les médiathèques et les associations du Val-d’Oise qui accueillent des personnes âgées. Nous venons dans tout le Val-d’Oise (95), dans vos locaux."),
 ("Comment se passe un atelier ?", "Deux volontaires animent l’atelier, pour un groupe de 6 à 15 personnes. On part de situations de tous les jours, on joue ensemble sur grand écran, on vote à main levée, et chacun repart avec un diplôme et un marque-page avec les numéros utiles. Pas besoin de savoir se servir d’un ordinateur. Un atelier dure de 1 h 30 à 2 h, jeux compris, en semaine entre 10 h et 17 h."),
 ("Combien ça coûte ?", "Rien : les ateliers sont gratuits. Ils sont animés par des volontaires en service civique d’Unis-Cité."),
 ("De quoi avons-nous besoin ?", "Une salle avec des chaises, une prise électrique, et si possible un vidéoprojecteur ou une grande télévision avec une prise HDMI. Pas d’écran ? Nous venons avec une version sur papier de l’atelier. Internet est pratique, mais pas obligatoire : les jeux marchent aussi hors connexion. Dites-nous ce que vous avez dans le formulaire."),
 ("Et après l’atelier ?", "Nous vous envoyons un bilan d’une page : le nombre de participants et ce que le groupe a retenu, entre les questions du début et celles de la fin. Vous pouvez le reprendre dans votre bilan d’activité. Les participants peuvent rejouer chez eux, gratuitement et sans inscription, sur ce site."),
 ("Un cycle de 3 ateliers", "Pour aller plus loin, nous proposons un cycle de 3 ateliers sur 3 dates : les arnaques, la prévention des chutes, puis l’intelligence artificielle. Il suffit de cocher « cycle » dans la demande et de choisir 3 créneaux."),
]
FAQ = [
 ("Combien de participants ?", "Idéalement de 6 à 15 personnes, pour que chacun puisse participer. Pour un groupe plus grand, parlons-en : nous pouvons prévoir deux séances."),
 ("Faut-il savoir se servir d’un téléphone ou d’un ordinateur ?", "Non. Tout se fait en groupe, sur grand écran, en votant à main levée. Personne n’a besoin de toucher un appareil."),
 ("Faut-il une connexion internet ?", "Non. Nous venons avec notre ordinateur et les jeux marchent hors connexion. Il nous faut seulement une prise électrique, et si possible un vidéoprojecteur ou une grande télévision avec une prise HDMI."),
 ("Qui invite les participants ?", "C’est vous : vous connaissez votre public. Dès que l’atelier est confirmé, nous vous envoyons une affiche à votre nom avec la date et le lieu, et un petit texte d’invitation prêt à l’emploi."),
 ("Combien de temps à l’avance faut-il demander ?", "Au moins 2 semaines avant, pour vous laisser le temps d’inviter les participants : notre agenda en ligne propose donc des dates à partir de 2 semaines. Pour une date plus proche, appelez-nous : nous verrons ensemble si c’est possible. Nous vous recontactons au plus vite après votre demande."),
 ("Et sans vidéoprojecteur ni télévision ?", "Pas de souci : nous venons avec une version sur papier de l’atelier, en grand format. Les questions se posent de la même façon, à main levée. Dites-le-nous simplement dans la demande."),
 ("Où intervenez-vous ?", "Dans tout le Val-d’Oise (95), directement dans vos locaux : salle de CCAS, résidence, club, médiathèque, centre social…"),
 ("Et pour les personnes malentendantes ou malvoyantes ?", "Tout ce qui est dit est aussi écrit en grand à l’écran, et les jeux peuvent être lus à voix haute. Dites-nous dans la demande si certains participants ont des besoins particuliers."),
 ("Combien ça coûte ?", "Rien. Les ateliers sont gratuits : ils sont animés par des volontaires en service civique d’Unis-Cité."),
 ("Et si nous devons changer la date ou annuler ?", "L’e-mail de confirmation contient un lien personnel : jusqu’à 7 jours avant l’atelier, vous pouvez le reporter (une fois) ou l’annuler en ligne. Après, vos participants sont déjà invités et nous avons préparé l’atelier : appelez-nous, nous trouverons une solution ensemble."),
]
corps = (f'<p><a class="btn btn-principal" href="agenda.html#form-demande-titre">📅 Voir nos disponibilités et demander un atelier</a></p>'
         '<section id="chiffres-direct" class="encart-chiffres" aria-labelledby="chiffres-titre" hidden></section>'
         '<section id="temoignages" class="temoignages" aria-labelledby="temoignages-titre" hidden></section>'
         + ''.join(f'<h2>{esc(a)}</h2><p>{esc(b)}</p>' for a, b in ORG)
         + f'<h2>Les ateliers proposés</h2><ul class="liste-ateliers">{cartes_ateliers}</ul>'
         + '<p>Un autre sujet vous intéresse ? Dites-le-nous dans la demande : on en parle ensemble.</p>'
         '<h2>Comment demander un atelier ?</h2><ol class="etapes"><li>Regardez nos créneaux libres dans l’agenda.</li><li>Choisissez un ou plusieurs créneaux, ou proposez vos dates, et remplissez la demande (2 minutes).</li><li>Vous recevez tout de suite un e-mail de confirmation, et un volontaire vous recontacte au plus vite.</li><li>Une fois l’atelier calé, nous vous envoyons une affiche à votre nom, un texte d’invitation, la date à ajouter à votre agenda et un rappel 2 jours avant.</li><li>Après l’atelier : le bilan, et une minute pour nous donner votre avis.</li></ol>'
         '<p><a class="btn btn-principal" href="agenda.html#form-demande-titre">📝 Faire une demande</a> <a class="btn" href="diplomes/Brochure-ateliers-Unis-Cite-95.pdf">📄 Notre brochure de présentation (PDF)</a></p>'
         + '<h2>Questions fréquentes</h2>' + ''.join(f'<details class="faq"><summary>{esc(q)}</summary><p>{esc(r)}</p></details>' for q, r in FAQ)
         + f'<h2>Nous contacter</h2><p>Unis-Cité Val-d’Oise, 22 rue de la Voie des Bans, 95100 Argenteuil. E-mail : <a href="mailto:prevuc95@gmail.com">prevuc95@gmail.com</a>. Téléphone : {TELEPHONES_HTML}.</p>')
h1, intro = "🤝 Organiser un atelier", "Les volontaires en service civique d’Unis-Cité viennent animer gratuitement chez vous des ateliers de prévention pour les seniors : arnaques, chutes, intelligence artificielle."
lp = [h1, intro] + [x for ab in ORG for x in ab] + [x for qr in FAQ for x in qr]
tous['organiser'] = page('organiser.html', 'Organiser un atelier', h1, intro, corps, lp, lecture_page=lp, jeu_id='organiser',
                         extra_js={"PARTAGE": "Organiser un atelier de prévention seniors", "AGENDA_URL": AGENDA_URL}, script='<script src="agenda.js"></script>')

types_struct = ['CCAS', 'Mairie', 'Résidence autonomie ou EHPAD', 'Association', 'Centre social', 'Médiathèque', 'Autre']
def _champ(id_, label, inp, aide=''):
    return f'<p class="champ"><label for="{id_}">{label}</label>{f"<span class=\"aide\" id=\"{id_}-aide\">{aide}</span>" if aide else ""}{inp}</p>'
cases_themes = ''.join(f'<p class="case"><input type="checkbox" name="theme" id="t-{k}" value="{k}"><label for="t-{k}">{esc(v)} <span class="petit">(environ {_h(DUREES_AGENDA[k])})</span></label></p>' for k, v in THEMES_AGENDA.items())
cases_equip = ''.join(f'<p class="case"><input type="checkbox" name="equipement" id="e-{i}" value="{esc(v)}"><label for="e-{i}">{esc(v)}</label></p>'
                      for i, v in enumerate(['Vidéoprojecteur ou grande télévision', 'Prise HDMI', 'Connexion internet (wifi)', 'Micro']))
RGPD_FORM = ("Vos coordonnées servent seulement à organiser l’atelier avec vous. Elles sont lues par les volontaires et l’équipe Unis-Cité Val-d’Oise, "
             "gardées dans un fichier du compte Google d’Unis-Cité Val-d’Oise, et effacées 3 ans après votre demande. "
             "Vous pouvez demander à les voir, les corriger ou les effacer : prevuc95@gmail.com ou dpo@uniscite.fr. Plus d’informations : mentions légales.")
form = (
 '<h2 id="form-demande-titre">📝 Demander un atelier</h2>'
 '<form id="form-demande" class="question form-agenda" novalidate>'
 '<div id="form-erreurs" class="retour mauvais" tabindex="-1" hidden></div>'
 '<p class="petit">Les champs marqués d’une étoile (*) sont obligatoires.</p>'
 '<fieldset><legend>Votre structure</legend>'
 + _champ('d-structure', 'Nom de la structure *', '<input id="d-structure" type="text" autocomplete="organization" required maxlength="120">')
 + _champ('d-type', 'Type de structure *', '<select id="d-type" required><option value="">Choisir…</option>' + ''.join(f'<option>{esc(t)}</option>' for t in types_struct) + '</select>')
 + _champ('d-commune', 'Commune (Val-d’Oise) *', '<input id="d-commune" type="text" list="communes-95" autocomplete="address-level2" required maxlength="80" aria-describedby="d-commune-aide">'
          + '<datalist id="communes-95">' + ''.join(f'<option value="{esc(c)}">' for c in COMMUNES_95) + '</datalist>', 'Nous intervenons dans tout le Val-d’Oise (95). Commencez à taper, puis choisissez dans la liste.')
 + _champ('d-contact', 'Personne à contacter (prénom et nom) *', '<input id="d-contact" type="text" autocomplete="name" required maxlength="100">')
 + _champ('d-email', 'E-mail *', '<input id="d-email" type="email" autocomplete="email" required maxlength="120">')
 + _champ('d-tel', 'Téléphone', '<input id="d-tel" type="tel" autocomplete="tel" maxlength="30">')
 + '</fieldset><fieldset><legend>L’atelier</legend>'
 '<fieldset class="groupe-cases"><legend>Quel(s) atelier(s) ? *</legend>'
 '<p class="case case-cycle"><input type="checkbox" id="d-cycle"><label for="d-cycle"><strong>Un cycle de 3 ateliers</strong> : arnaques, chutes, intelligence artificielle, sur 3 dates <span class="petit">(le plus complet)</span></label></p>'
 + cases_themes + '</fieldset>'
 + '<div class="champ"><p class="label-like" id="d-creneaux-titre">Créneaux choisis dans l’agenda</p><div id="d-creneaux" class="creneaux-choisis" tabindex="-1" aria-labelledby="d-creneaux-titre" aria-live="polite"></div></div>'
 + _champ('d-dates', 'Ou vos dates et horaires possibles', '<textarea id="d-dates" rows="2" maxlength="300" aria-describedby="d-dates-aide"></textarea>', 'En semaine, entre 10 h et 17 h. Par exemple : les mercredis après-midi de février.')
 + _champ('d-participants', 'Nombre de participants (environ)', '<input id="d-participants" type="text" inputmode="numeric" maxlength="20">')
 + _champ('d-lieu', 'Adresse où aura lieu l’atelier (Val-d’Oise)', '<input id="d-lieu" type="text" autocomplete="off" maxlength="200" placeholder="Exemple : 12 rue des Lilas, 95120 Ermont">')
 + '<fieldset class="groupe-cases"><legend>Sur place, vous avez…</legend>' + cases_equip + '</fieldset>'
 + _champ('d-message', 'Un message pour nous (facultatif)', '<textarea id="d-message" rows="3" maxlength="1500"></textarea>')
 + '<p class="piege" aria-hidden="true"><label for="d-site">Ne pas remplir</label><input id="d-site" type="text" tabindex="-1" autocomplete="off"></p>'
 + f'<p class="petit" id="d-rgpd">{esc(RGPD_FORM)} <a href="droits.html#donnees">Mentions légales</a>.</p>'
 '<p class="case"><input type="checkbox" id="d-accord" required aria-describedby="d-rgpd"><label for="d-accord">J’accepte qu’Unis-Cité Val-d’Oise garde ces informations pour organiser l’atelier. *</label></p>'
 '</fieldset><p><button class="btn btn-principal" type="submit">Envoyer ma demande</button></p></form>')
corps = ('<p>Les jours en vert sont ceux où nos volontaires sont disponibles. Touchez un jour, puis « Choisir ce créneau ». '
         'Vous pouvez choisir plusieurs créneaux (pour un cycle d’ateliers, ou pour nous laisser le choix), ou proposer vos propres dates. <a href="organiser.html">Comment se passe un atelier ?</a></p>'
         '<h2>🟢 Nos disponibilités</h2><p class="retour info">⏰ Nous animons les ateliers en semaine, entre 10 h et 17 h. '
         f'Un atelier dure de {_h(min(DUREES_AGENDA.values()))} à {_h(max(DUREES_AGENDA.values()))}, jeux compris : les créneaux proposés laissent le temps de tout faire. '
         f'Ils commencent au moins 2 semaines après aujourd’hui, pour vous laisser le temps d’inviter les participants. Une date plus proche ? Appelez-nous : {TELEPHONES_HTML}.</p>'
         '<div id="agenda-calendrier" class="agenda-calendrier"></div>'
         + ALERTE + '<h2>🎤 Ateliers ouverts à tous</h2><div id="agenda-ateliers"></div>' + form)
h1, intro = "📅 Agenda des ateliers", "Pour les CCAS, mairies, résidences et associations : voyez quand nos volontaires sont disponibles, et demandez un atelier gratuit en 2 minutes."
lp = [h1, intro, "Les jours en vert sont ceux où nos volontaires sont disponibles. Touchez un jour, puis « Choisir ce créneau ». Vous pouvez choisir plusieurs créneaux, ou proposer vos propres dates.", RGPD_FORM,
      'Merci, votre demande est bien envoyée !', 'Vous allez recevoir un e-mail de confirmation. Un volontaire vous recontacte au plus vite, par e-mail ou par téléphone.', 'Il manque des informations.', 'Il manque une information.',
      'Indiquez le nom de votre structure.', 'Choisissez le type de structure.', 'Indiquez la commune.', 'Indiquez le nom de la personne à contacter.',
      'Indiquez une adresse e-mail valide, par exemple nom@mairie.fr.', 'Choisissez au moins un atelier.', 'Choisissez un ou plusieurs créneaux dans l’agenda, ou proposez des dates.', 'Pour un cycle de 3 ateliers, choisissez 3 créneaux, ou proposez d’autres dates.', 'Nous intervenons seulement dans le Val-d’Oise (95) : choisissez votre commune dans la liste.',
      'Cochez la case pour accepter que nous gardions vos coordonnées pour organiser l’atelier.', 'Beaucoup de demandes ont été envoyées : réessayez un peu plus tard.',
      'Certaines informations manquent. Vérifiez le formulaire.', 'La demande n’a pas pu être envoyée. Vérifiez la connexion internet et réessayez.']
tous['agenda'] = page('agenda.html', 'Agenda des ateliers', h1, intro, corps, lp, lecture_page=lp[:3], jeu_id='agenda',
                      extra_js={"AGENDA_URL": AGENDA_URL, "AGENDA_THEMES": THEMES_AGENDA, "AGENDA_DUREES": DUREES_AGENDA, "COMMUNES_95": COMMUNES_95, "PARTAGE": "Agenda des ateliers de prévention seniors"}, script='<script src="agenda.js"></script>')

h1, intro = "🔐 Espace volontaires", "Pour l’équipe Unis-Cité Val-d’Oise : les demandes des partenaires, nos disponibilités et les ateliers prévus, reliés à l’agenda Google de l’équipe."
tous['volontaires'] = page('volontaires.html', 'Espace volontaires', h1, intro, '<div id="espace-volontaires"></div><datalist id="communes-95">' + ''.join(f'<option value="{esc(c)}">' for c in COMMUNES_95) + '</datalist>', [], lecture_page=[h1, intro], jeu_id='volontaires',
                           extra_js={"AGENDA_URL": AGENDA_URL, "AGENDA_THEMES": THEMES_AGENDA, "AGENDA_DUREES": DUREES_AGENDA}, script='<script src="agenda.js"></script><script src="volontaires.js"></script>', noindex=True)

h1, intro = "📅 Votre atelier", "Suivez votre demande d’atelier, changez la date ou annulez."
corps = (f'<p class="retour info">⏰ Vous pouvez reporter un atelier (une fois) ou l’annuler en ligne jusqu’à {DELAI_MODIF_JOURS} jours avant. '
         f'Après, vos participants sont déjà invités : appelez-nous au {TELEPHONES_HTML}.</p><div id="gerer" aria-live="polite"></div>')
tous['gerer'] = page('gerer.html', 'Votre atelier', h1, intro, corps, [], lecture_page=[h1, intro], jeu_id='gerer',
                     extra_js={"AGENDA_URL": AGENDA_URL}, script='<script src="agenda.js"></script>', noindex=True)
h1, intro = "💬 Votre avis sur l’atelier", "4 questions, 1 minute : votre avis nous aide à améliorer les ateliers."
tous['avis'] = page('avis.html', 'Votre avis sur l’atelier', h1, intro, '<div id="avis" aria-live="polite"></div>', [], lecture_page=[h1, intro], jeu_id='avis',
                    extra_js={"AGENDA_URL": AGENDA_URL}, script='<script src="agenda.js"></script>', noindex=True)

# ---------------- diplômes à imprimer
def taille_ko(f): return round(os.path.getsize(os.path.join(R, 'diplomes', f)) / 1024)
cartes = ''.join(
    f'<article class="carte-diplome" id="{d["id"]}"><img src="diplomes/Diplome-{d["id"]}.webp" width="840" height="594" loading="lazy" '
    f'alt="Aperçu : {esc(d["titre"])}, avec des lignes vides pour écrire le nom, le lieu, la date et la signature.">'
    f'<div class="infos"><h2>{esc(d["titre"])}</h2><p class="atelier">{esc(d["atelier"])}</p><p>{esc(d["texte"])}</p>'
    f'<a class="btn btn-principal" href="diplomes/Diplome-{d["id"]}.pdf" type="application/pdf">📄 Imprimer ce diplôme<span class="vh"> : {esc(d["titre"])}</span> <span class="petit">(PDF, {taille_ko("Diplome-" + d["id"] + ".pdf")} Ko)</span></a></div></article>'
    for d in DIPLOMES)
aide_diplome = ("Imprimez le diplôme de votre atelier, puis écrivez à la main le nom de la personne, le lieu et la date, et signez. "
                "Chaque diplôme tient sur une feuille A4, avec un rappel des bons réflexes et un QR code pour rejouer chez soi.")
conseils = ["Format A4, orientation paysage.", "Échelle « taille réelle » ou 100 %, et impression en couleur.",
            "Une petite marge blanche autour du cadre, c’est normal : aucune imprimante ne le coupe.",
            "Un papier un peu épais, entre 160 et 200 grammes, donne un plus beau rendu."]
corps = (f'<p class="intro">{aide_diplome}</p><div class="diplomes">{cartes}</div>'
         f'<p><a class="btn" href="diplomes/Diplomes-ateliers-Unis-Cite-tous.pdf" type="application/pdf">📚 Les 5 diplômes dans un seul fichier <span class="petit">(PDF, 5 pages, {taille_ko("Diplomes-ateliers-Unis-Cite-tous.pdf")} Ko)</span></a></p>'
         '<section class="encart"><h2>🖨️ Pour bien imprimer</h2><ul>' + ''.join(f'<li>{c}</li>' for c in conseils) + '</ul></section>')
h1, intro = "🎓 Les diplômes des ateliers", "À imprimer et à remplir à la main, pour féliciter les participants."
lp = [h1, intro, aide_diplome] + [f"{d['titre']}. {d['atelier']}. {d['texte']}" for d in DIPLOMES] + ["Pour bien imprimer :"] + conseils
tous['diplomes'] = page('diplomes.html', 'Diplômes des ateliers', h1, intro, corps, lp, lecture_page=lp, jeu_id='diplomes')

# ---------------- diaporamas des ateliers
mods_par_id = {m['id']: m for m in TOUS_MODULES}
VISIONNEUSE = '''<section class="visionneuse" id="visionneuse" aria-label="Diaporama">
<div class="diapo-scene" id="diapo-scene" role="group" aria-roledescription="diapo" aria-live="off"></div>
<div class="diapo-commandes" role="group" aria-label="Changer de diapo">
  <button type="button" class="btn" id="diapo-prec">◀ Précédente</button>
  <p class="diapo-compteur" id="diapo-compteur"></p>
  <button type="button" class="btn btn-principal" id="diapo-suiv">Suivante ▶</button>
</div>
<div class="diapo-outils" role="group" aria-label="Options du diaporama">
  <button type="button" class="btn-outil" id="diapo-sommaire-btn" aria-expanded="false" aria-controls="diapo-sommaire">☰ Sommaire</button>
  <button type="button" class="btn-outil" id="diapo-texte-btn" aria-pressed="false" aria-controls="diapo-texte">📄 Texte de la diapo</button>
  <button type="button" class="btn-outil" id="diapo-notes-btn" aria-pressed="false" aria-controls="diapo-notes">📝 Notes de l’animateur</button>
  <button type="button" class="btn-outil" id="diapo-plein">⛶ Plein écran</button>
</div>
<p class="diapo-droits">© Unis-Cité Val-d’Oise. Diaporama protégé par le droit d’auteur : reproduction interdite sans autorisation (<a href="droits.html">en savoir plus</a>).</p>
<nav class="diapo-panneau diapo-sommaire" id="diapo-sommaire" aria-label="Sommaire du diaporama" hidden></nav>
<div class="diapo-panneau" id="diapo-texte" hidden></div>
<div class="diapo-panneau notes" id="diapo-notes" hidden></div>
</section>'''
aide_clavier = "Flèches du clavier ou boutons pour avancer. Les exercices se jouent directement dans le diaporama."
for d in DIAPOS.DECKS:
    L = DIAPOS.charger(d, mods_par_id)
    phrases = [p for x in L for p in x['parties']] + [x['titre'] for x in L]
    h1 = f"{d['emoji']} {d['titre']}"
    intro = f"{d['sous']} {aide_clavier}"
    # Tout ce qu'il faut pour projeter ce diaporama sans internet (bouton « Préparer l'atelier hors connexion »)
    pages_ex = sorted({f"m-{x['module']}.html" for x in L if x['type'] == 'exercice'})
    audio_ex = sorted({'audio/' + f for x in pages_ex for f in tous[x[:-5]].values()})
    hors_ligne = [f"diapo-{d['id']}.html", f"deroule-{d['id']}.html"] + pages_ex + [x['src'] for x in L if x['type'] == 'image'] + [y for x in L if x['type'] == 'film' for y in (x['src'], x['poster'])] + audio_ex
    tous['diapo-' + d['id']] = page(f"diapo-{d['id']}.html", 'Diaporama : ' + d['titre'], h1, intro, VISIONNEUSE, phrases,
        lecture_page=[h1, intro], jeu_id='diapo-' + d['id'], extra_js={"DIAPO": {"id": d['id'], "diapos": L, "deroule": f"deroule-{d['id']}.html", "horsLigne": f"hors-ligne-{d['id']}.json"}})
    open(os.path.join(R, f"hors-ligne-{d['id']}.json"), 'w').write(J(hors_ligne))

# ---------------- déroulés de l'animateur, à imprimer (un par diaporama)
from PIL import Image
def miniature(src):
    """Petite image de la diapo pour le déroulé (légère à imprimer et à télécharger)."""
    dest = src.replace('.webp', '-mini.jpg')
    ps, pd = os.path.join(R, src), os.path.join(R, dest)
    if not os.path.exists(pd) or os.path.getmtime(pd) < os.path.getmtime(ps):
        im = Image.open(ps).convert('RGB'); im.thumbnail((400, 225)); im.save(pd, 'JPEG', quality=72, optimize=True)
    return dest
def mn_txt(x):
    x = int(round(x)); return f"{x} min"
for d in DIAPOS.DECKS:
    L = DIAPOS.charger(d, mods_par_id)
    a, b = DIAPOS.duree_atelier(d, mods_par_id)
    lignes, cumul = [], 0
    for k, x in enumerate(L):
        mn = x.get('minutes', 2)
        icone = {'exercice': '🎮', 'video': '🎬', 'film': '🎬'}.get(x['type'], '')
        vignette = f'<img src="{miniature(x["src"] if x["type"] == "image" else x["papier"])}" alt="" width="160" height="90" loading="lazy">' if x['type'] in ('image', 'film') else ''
        lignes.append(f'<tr class="type-{x["type"]}"><td class="deroule-heure" data-debut="{cumul}">{int(cumul) // 60}:{int(cumul) % 60:02d}</td>'
                      f'<td>{mn_txt(mn)}</td><td class="deroule-diapo"><span class="deroule-num">{k + 1}</span>{vignette}<strong>{esc(icone + " " if icone else "")}{esc(x["titre"])}</strong></td>'
                      f'<td class="deroule-notes">{esc(x.get("notes") or "")}</td></tr>')
        cumul += mn
    corps = (f'<div class="deroule-outils"><label for="deroule-debut">Heure de début de l’atelier</label> <input type="time" id="deroule-debut" value="14:00"> '
             f'<button type="button" class="btn btn-principal" onclick="window.print()">🖨️ Imprimer</button> '
             f'<a class="btn" href="deroules/Deroule-{d["id"]}.pdf" download>📄 PDF</a> <a class="btn" href="diapo-{d["id"]}.html">▶ Ouvrir le diaporama</a> <a class="btn" href="papier/Atelier-sans-ecran-{d["id"]}.pdf">📄 Version sans écran</a></div>'
             f'<p class="deroule-total">Durée prévue : <strong>{DIAPOS.en_heures(a + b)}</strong>, dont {DIAPOS.en_heures(b)} d’exercices en groupe. '
             f'Prévoir une pause de 10 minutes si le groupe le demande. Les vidéos YouTube demandent internet.</p>'
             '<table class="deroule"><caption class="vh">Déroulé diapo par diapo</caption><thead><tr><th scope="col">Heure</th><th scope="col">Durée</th><th scope="col">Diapo</th><th scope="col">Ce que fait l’animateur</th></tr></thead>'
             f'<tbody>{"".join(lignes)}</tbody></table>')
    h1, intro = f"🖨️ Déroulé : {d['titre']}", "Le fil de l’atelier, diapo par diapo, avec l’heure prévue et les notes de l’animateur. Choisissez l’heure de début, puis imprimez."
    tous['deroule-' + d['id']] = page(f"deroule-{d['id']}.html", 'Déroulé : ' + d['titre'], h1, intro, corps, [], lecture_page=[h1, intro],
        jeu_id='deroule-' + d['id'], extra_js={"DEROULE": d['id']})
def duree_txt(d):
    a, b = DIAPOS.duree_atelier(d, mods_par_id)
    return f"⏱️ En atelier : environ {DIAPOS.en_heures(a + b)}, exercices compris."
cartes = ''.join(
    f'<a class="carte-jeu carte-diaporama" href="diapo-{d["id"]}.html"><img src="diapos/{d["id"]}/01.webp" alt="" width="1600" height="900" loading="lazy">'
    f'<strong>{d["emoji"]} {esc(d["titre"])}</strong><span class="sous">{esc(d["sous"])}</span><span class="sous duree-atelier">{esc(duree_txt(d))}</span></a>' for d in DIAPOS.proposes())
h1, intro = "🖼️ Les diaporamas des ateliers", "Revoyez les diapos de l’atelier, à votre rythme, avec les exercices au bon moment."
corps = (f'<nav class="jeux" aria-label="Choisir un diaporama">{cartes}</nav><p class="intro">{aide_clavier}</p>'
         f'<h2>Pour les animateurs</h2><p>Le déroulé de chaque atelier, à imprimer, et l’affiche pour faire connaître le site.</p>{liens_deroules}')
lp = [h1, intro] + [f"{d['titre']} : {d['sous']} {duree_txt(d)}" for d in DIAPOS.proposes()]
tous['diaporamas'] = page('diaporamas.html', 'Diaporamas des ateliers', h1, intro, corps, lp, lecture_page=lp, jeu_id='diaporamas')

# ---------------- numéros
NUMS = [("17", "Police secours : danger immédiat, quelqu’un chez vous."),
        ("15", "SAMU : urgence médicale, une chute avec blessure."),
        ("18", "Pompiers : incendie, fuite de gaz, monoxyde de carbone, accident."),
        ("112", "Numéro d’urgence européen, depuis n’importe quel téléphone."),
        ("114", "Urgence par SMS, pour les personnes sourdes ou malentendantes."),
        ("33700", "Signaler un SMS ou un appel suspect : on transfère le SMS, c’est gratuit."),
        ("17Cyber", "Sur le site 17cyber.gouv.fr : victime d’une arnaque en ligne, aide 24 h/24."),
        ("115", "Une personne à la rue en danger, à cause du froid ou de la chaleur : gratuit, jour et nuit."),
        ("0 800 06 66 66", "Canicule info service : conseils pendant les fortes chaleurs, appel gratuit de 9 h à 19 h.")]
def lien_numero(n, inner=None):
    """Le numéro devient un lien : appel, SMS ou site (le téléphone demande toujours de confirmer avant d’appeler)."""
    inner = inner or n
    if n == '17Cyber': return f'<a class="num" href="https://www.17cyber.gouv.fr/" aria-label="Ouvrir le site 17Cyber">{inner}</a>'
    if n in ('114', '33700'): return f'<a class="num" href="sms:{n}" aria-label="Envoyer un SMS au {n}">{inner}</a>'
    return f'<a class="num" href="tel:{n.replace(" ", "")}" aria-label="Appeler le {n}">{inner}</a>'
corps = ('<p class="intro petit">Touchez un numéro pour l’appeler depuis votre téléphone.</p>'
         '<ul class="numeros" style="list-style:none;padding:0">' + ''.join(f'<li class="numero">{lien_numero(n)}<span>{t}</span></li>' for n, t in NUMS) + '</ul>')
perdu_t, perdu = "Vous avez perdu de l’argent ?", "Appelez tout de suite votre banque pour faire opposition : le numéro est au dos de votre carte. Puis portez plainte au commissariat ou à la gendarmerie."
corps += f'<h2>{perdu_t}</h2><p>{perdu}</p>'
corps += '<h2>🌍 Dans d’autres langues</h2><p>' + ' · '.join(f'<a href="{c}.html" lang="{c}" hreflang="{c}">{X["nom"]}</a> ({X["nom_fr"]})' for c, X in __import__('traductions').LANGUES.items()) + '</p>'
h1, intro = "Numéros utiles", "À garder près du téléphone."
lp = [h1, intro] + [f"{n} : {t}" for n, t in NUMS] + [perdu_t, perdu]
tous['numeros'] = page('numeros.html', 'Numéros utiles', h1, intro, corps, lp, lecture_page=lp, jeu_id='numeros', extra_js={"PARTAGE": "Les numéros utiles"})

# ---------------- pages traduites (arabe, portugais, turc) : numéros utiles, réflexes anti-arnaques, petit jeu
import traductions as TR
for code_l, L in TR.LANGUES.items():
    nums = ''.join(f'<li class="numero">{re.sub(r' aria-label="[^"]*"', '', lien_numero(n)).replace("<a ", "<a dir=\"ltr\" ", 1)}<span>{esc(t)}</span></li>' for n, t in zip(TR.NUMEROS, L['numeros']))
    quiz = [{"texte": q, "reponse": r, "explication": e} for q, r, e in zip(L['questions'], TR.REPONSES, L['explications'])]
    autres = ' · '.join(f'<a href="{c}.html" lang="{c}" hreflang="{c}">{esc(X["nom"])}</a>' for c, X in TR.LANGUES.items() if c != code_l)
    js_l = {k: L[k] for k in ('ecouter', 'arreter', 'pas_voix', 'vrai', 'faux', 'bravo', 'rate', 'suivante', 'question_n', 'score', 'rejouer', 'bonne', 'votre', 'voix')}
    js_l['code'] = code_l
    html = f"""<!DOCTYPE html>
<!-- {COPYRIGHT_HTML} -->
<html lang="{code_l}" dir="{L['dir']}">
<head>
<meta charset="utf-8">
<meta name="author" content="Unis-Cité Val-d’Oise">
<meta name="copyright" content="© 2026 Unis-Cité Val-d’Oise. Tous droits réservés.">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{esc(L['titre'])} – Unis-Cité</title>
<meta name="theme-color" content="#F39200">
<link rel="alternate" hreflang="fr" href="numeros.html">
<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" href="img/icone-192.png">
<link rel="stylesheet" href="style.min.css">
</head>
<body class="page-traduite">
<a class="evitement" href="#contenu">{esc(L['aller'])}</a>
<header class="bandeau">
  <a class="accueil" href="index.html" lang="fr"><span aria-hidden="true">🏠 </span>Jeux de prévention</a>
  <div class="outils"><button type="button" class="btn-outil" id="trad-ecouter" aria-pressed="false">{esc(L['ecouter'])}</button>
  <a class="btn-outil" href="numeros.html" lang="fr" hreflang="fr">🇫🇷 {esc(L['version_fr'])}</a></div>
</header>
<main id="contenu" tabindex="-1">
<h1>{esc(L['titre'])}</h1>
<p class="intro">{esc(L['intro'])}</p>
<p id="trad-message" class="retour info" role="status" hidden></p>
<h2>☎️ {esc(L['h_numeros'])}</h2>
<ul class="numeros" style="list-style:none;padding:0">{nums}</ul>
<h2>📞 {esc(L['h_appel'])}</h2>
<ol class="etapes">{''.join(f'<li>{esc(x)}</li>' for x in L['appel'])}</ol>
<h2>🛡️ {esc(L['h_reflexes'])}</h2>
<ul class="reflexes-liste">{''.join(f'<li>{esc(x)}</li>' for x in L['reflexes'])}</ul>
<h2>💶 {esc(L['h_perdu'])}</h2>
<p>{esc(L['perdu'])}</p>
<h2>🎮 {esc(L['h_jeu'])}</h2>
<div id="trad-jeu"></div>
<p class="trad-pied petit">{autres}</p>
<p class="trad-pied petit">{esc(L['erreur'])} <a href="mailto:prevuc95@gmail.com">prevuc95@gmail.com</a></p>
</main>
<footer lang="fr">
  <div class="logos"><img src="img/unis-cite.png" alt="Unis-Cité" width="165" height="54" loading="lazy" decoding="async"> <img src="img/service-civique.png" alt="Service civique" width="90" height="54" loading="lazy" decoding="async"></div>
  <p class="droits">© 2026 Unis-Cité Val-d’Oise. Tous droits réservés. Reproduction interdite sans autorisation : <a href="droits.html">droits d’auteur</a>.</p>
</footer>
<div id="annonce" class="vh" aria-live="polite"></div>
<script>
window.TRAD = {J(js_l)};
window.TRAD_QUIZ = {J(quiz)};
window.STATS_URL = {J(STATS_URL)};
</script>
<script src="trad.min.js"></script>
</body>
</html>
"""
    open(os.path.join(R, f'{code_l}.html'), 'w').write(html)
    PAGES.append(f'{code_l}.html')
liens_langues = ' · '.join(f'<a href="{c}.html" lang="{c}" hreflang="{c}">{esc(X["nom"])}</a> <span class="vh">({X["nom_fr"]})</span>' for c, X in TR.LANGUES.items())

# ---------------- accessibilité et réglages
ACC = [
 ("Écouter la page", "Le bouton Écouter, en haut de chaque page, lit à voix haute la question en cours, les réponses possibles et les explications. Appuyez de nouveau pour arrêter. La voix est enregistrée sur le site : elle fonctionne sur tous les téléphones, tablettes et ordinateurs, même sans réglage."),
 ("Les réglages", "Le bouton Réglages ouvre les options : Lecture auto lit chaque nouvelle question toute seule ; Voix règle la vitesse de lecture, normale, lente ou rapide ; Sons coupe les petits bruits de bonne et mauvaise réponse ; Facile à lire donne des explications en phrases courtes, une idée par ligne ; Police dyslexie change l’écriture pour une police plus facile à lire pour les personnes dyslexiques, avec plus d’espace entre les lettres. Tous ces réglages sont gardés sur votre appareil."),
 ("Agrandir le texte", "Le bouton A+ agrandit tout le texte. On peut aussi zoomer avec deux doigts sur un téléphone."),
 ("Avec un lecteur d’écran", "Le site fonctionne avec VoiceOver sur iPhone et iPad, TalkBack sur Android, et NVDA ou le Narrateur sur ordinateur. Tous les jeux se jouent avec des boutons, au clavier comme au toucher. Après chaque réponse, le lecteur d’écran est placé directement sur l’explication. Si vous utilisez un lecteur d’écran, laissez Lecture auto sur non, pour que les deux voix ne parlent pas en même temps."),
 ("Au clavier", "La touche Tabulation passe d’un bouton à l’autre, la touche Entrée ou Espace appuie sur le bouton. Un lien caché « Aller au contenu » permet de sauter le haut de la page."),
 ("Votre progression", "Les modules validés sont gardés sur cet appareil seulement, pour que vous voyiez où vous en êtes. Rien n’est envoyé avec. Vous pouvez tout effacer avec le bouton ci-dessous."),
 ("Installer l’application", "Vous pouvez installer les jeux comme une application, avec une icône sur l’écran d’accueil, et jouer même sans internet aux pages déjà ouvertes. Sur Android avec Chrome : touchez le bouton ci-dessous, ou le menu en haut à droite, puis « Installer l’application » ou « Ajouter à l’écran d’accueil ». Sur iPhone et iPad avec Safari : touchez le bouton Partager, le carré avec une flèche vers le haut, puis « Sur l’écran d’accueil »."),
 ("Statistiques anonymes", "Pour améliorer nos ateliers, le site compte de façon anonyme les parties jouées, les bonnes et mauvaises réponses et le score, avec la date du jour. Il ne garde ni nom, ni adresse IP, ni identifiant, et n’utilise aucun cookie : impossible de savoir qui a joué. Les chiffres sont enregistrés dans un tableau de l’association Unis-Cité Val-d’Oise. Ils servent à adapter nos ateliers et à rendre compte de leur utilité. Vous pouvez refuser avec le bouton ci-dessous. Si votre navigateur demande à ne pas être pisté, rien n’est envoyé."),
 ("Crédits", "La voix est la voix française libre « Siwis », de Piper, sous licence Creative Commons Attribution 4.0. La police pour la dyslexie est OpenDyslexic, sous licence SIL Open Font. Les textes « Facile à lire » suivent les principes du facile à lire et à comprendre, sans le logo officiel, qui demande une relecture par des personnes concernées."),
]
def section_acc(a, b):
    if a == 'Statistiques anonymes':
        return f'<h2 id="statistiques">{a}</h2><p>{b}</p><p><button type="button" class="btn" id="btn-stats" aria-pressed="true">Participer aux statistiques anonymes : oui</button></p>'
    if a == 'Votre progression':
        return f'<h2 id="progression-section">{a}</h2><p>{b}</p><p><button type="button" class="btn" id="btn-effacer">🗑️ Effacer ma progression</button></p>'
    if a == 'Installer l’application':
        return f'<h2 id="installer">{a}</h2><p>{b}</p><p class="si-installable" hidden><button type="button" class="btn btn-principal" onclick="document.getElementById(\'btn-installer\').click()">📲 Installer maintenant</button></p>'
    return f'<h2>{a}</h2><p>{b}</p>'
corps = ''.join(section_acc(a, b) for a, b in ACC)
h1, intro = "Accessibilité et réglages", "Ce site est pensé pour être utilisé par tout le monde, y compris les personnes aveugles, malvoyantes ou dyslexiques."
lp = [h1, intro] + [x for ab in ACC for x in ab]
tous['acc'] = page('accessibilite.html', 'Accessibilité et réglages', h1, intro, corps, lp, lecture_page=lp, jeu_id='accessibilite')

# ---------------- droits d'auteur
DROITS = [
 ("Éditeur du site", "Association Unis-Cité, association déclarée (loi du 1er juillet 1901), SIREN 398 191 569. Siège : 21 boulevard Ney, 75018 Paris. Téléphone : 01 53 41 81 43. Courriel : national@uniscite.fr."),
 ("Réalisation", "Site conçu et réalisé par les volontaires en service civique de l’antenne Unis-Cité Val-d’Oise, 22 rue de la Voie des Bans, 95100 Argenteuil. Courriel de l’antenne : valdoise@uniscite.fr. Courriel du site : prevuc95@gmail.com."),
 ("Directeur de la publication", "Le représentant légal de l’association Unis-Cité, joignable à l’adresse du siège ci-dessus."),
 ("À qui appartient ce site", "Ce site, ses jeux, ses diaporamas, ses diplômes, ses textes, ses dessins, ses enregistrements audio et son code informatique ont été conçus et réalisés par les volontaires en service civique d’Unis-Cité, antenne du Val-d’Oise. Ils appartiennent à l’association Unis-Cité. Tous droits réservés."),
 ("Ce que vous pouvez faire", "Jouer, revoir les diaporamas, imprimer les diplômes pour les remettre aux participants de nos ateliers, utiliser le site avec un groupe, et partager l’adresse du site : tout cela est permis et gratuit."),
 ("Ce qui est interdit sans autorisation", "Tout le reste est protégé par le droit d’auteur, aux articles L.111-1 et L.122-4 du Code de la propriété intellectuelle. Sans l’autorisation écrite d’Unis-Cité Val-d’Oise, il est interdit de copier, reproduire, modifier, republier, vendre ou réutiliser, en tout ou en partie, les textes, les jeux, les dessins, les diaporamas, les enregistrements audio, les diplômes et le code source du site, même gratuitement et même pour une autre association. Le fait que le code soit visible dans le navigateur ou sur GitHub ne donne aucun droit de le réutiliser. Une reproduction sans autorisation est une contrefaçon, punie par les articles L.335-2 et suivants du même code."),
 ("Demander une autorisation", "Vous êtes une association, une mairie, un CCAS ou un établissement, et vous voulez utiliser ces outils ? Écrivez-nous à prevuc95@gmail.com en expliquant votre projet : nous répondons volontiers."),
 ("Ce qui ne nous appartient pas", "Les logos Unis-Cité et Service civique appartiennent à leurs propriétaires. Les vidéos appartiennent à Cybermalveillance.gouv.fr et à l’Institut national de la consommation : elles sont seulement affichées depuis leur chaîne officielle, ou par un lien vers leur site. La voix « Siwis » de Piper reste sous licence Creative Commons Attribution 4.0, et la police OpenDyslexic sous licence SIL Open Font. Les numéros d’urgence et les règles officielles citées sont des informations publiques."),
 ("Hébergement", "Le site est hébergé par GitHub Pages, un service de GitHub, Inc., 88 Colin P. Kelly Jr. Street, San Francisco, CA 94107, États-Unis. Contact : support.github.com."),
 ("Données personnelles", "Les jeux ne demandent aucune donnée personnelle et le site n’utilise aucun cookie. Les statistiques sont anonymes : voir la page Accessibilité et réglages. Pour toute question sur vos données, le délégué à la protection des données d’Unis-Cité répond à dpo@uniscite.fr."),
 ("Demandes d’atelier", "Le formulaire de la page Agenda est le seul endroit où des coordonnées sont demandées : le nom de la structure, la commune, le nom, l’e-mail et le téléphone de la personne à contacter, et les informations sur l’atelier. Responsable : Unis-Cité Val-d’Oise. But : organiser l’atelier avec vous et vous recontacter à son sujet. Base légale : votre accord, donné en cochant la case du formulaire. Qui les lit : les volontaires et l’équipe Unis-Cité Val-d’Oise, et personne d’autre. Où : dans un fichier et un agenda du compte Google d’Unis-Cité Val-d’Oise (Google peut traiter ces données hors de l’Union européenne, dans le cadre du « Data Privacy Framework »). Durée : effacement 3 ans après la demande. Vos droits : voir, corriger, effacer vos données, retirer votre accord ou vous opposer à leur usage, en écrivant à prevuc95@gmail.com ou à dpo@uniscite.fr. Vous pouvez aussi saisir la CNIL (cnil.fr). La page publique Agenda ne montre que nos créneaux libres et les ateliers ouverts à tous : jamais vos coordonnées."),
]
corps = ''.join(f'<h2{" id=\"donnees\"" if a == "Demandes d’atelier" else ""}>{esc(a)}</h2><p>{esc(b)}</p>' for a, b in DROITS)
h1, intro = "© Mentions légales et droits d’auteur", "Qui publie ce site, ce que vous pouvez en faire, et ce qui demande notre accord."
lp = [h1, intro] + [x for ab in DROITS for x in ab]
tous['droits'] = page('droits.html', 'Mentions légales et droits d’auteur', h1, intro, corps, lp, lecture_page=lp, jeu_id='droits')

# ---------------- application installable : manifeste, icônes, service worker
from PIL import Image, ImageDraw
def icone(taille, marge=0.0):
    im = Image.new('RGBA', (taille, taille), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    r = int(taille * (0.22 if marge == 0 else 0))
    d.rounded_rectangle([0, 0, taille - 1, taille - 1], radius=r, fill='#F39200')
    s = taille * (1 - 2 * marge) / 512.0; o = taille * marge
    P = lambda x, y: (o + x * s, o + y * s)
    bouclier = [P(256, 70), P(410, 130), P(410, 250), P(395, 330), P(340, 400), P(256, 450), P(172, 400), P(117, 330), P(102, 250), P(102, 130)]
    d.polygon(bouclier, fill='#FFF8F0')
    d.line([P(180, 260), P(240, 320), P(345, 195)], fill='#1F2A44', width=max(3, int(44 * s)), joint='curve')
    return im
os.makedirs(os.path.join(R, 'img'), exist_ok=True)
icone(192).save(os.path.join(R, 'img', 'icone-192.png'))
icone(512).save(os.path.join(R, 'img', 'icone-512.png'))
icone(180).convert('RGB').save(os.path.join(R, 'img', 'icone-180.png'))
icone(512, marge=0.12).save(os.path.join(R, 'img', 'icone-maskable-512.png'))
manif = {"name": "Jeux de prévention – Unis-Cité", "short_name": "Prévention", "description": "Petits jeux pour éviter les arnaques, les chutes et les pièges du numérique.",
         "lang": "fr", "start_url": "./?src=app", "scope": "./", "display": "standalone", "background_color": "#FFF8F0", "theme_color": "#F39200",
         "icons": [{"src": "img/icone-192.png", "sizes": "192x192", "type": "image/png"}, {"src": "img/icone-512.png", "sizes": "512x512", "type": "image/png"},
                   {"src": "img/icone-maskable-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable"}]}
open(os.path.join(R, 'manifest.webmanifest'), 'w').write(J(manif))

# Textes communs à toutes les pages (et leurs voix) : un seul fichier, gardé en cache par le navigateur
manifeste_T = {}
for p in phrases_T():
    k = cle(p)
    if k and k not in manifeste_T: manifeste_T[k] = fichier_audio(k)
open(os.path.join(R, 'textes.js'), 'w').write('/* © 2026 Unis-Cité Val-d’Oise. Tous droits réservés. Fichier créé par outils/build.py : ne pas modifier à la main. */\n'
    f'window.T={J(T)};\nwindow.AUDIO_T={J(audio_compact(manifeste_T))};\n')
tous['_textes'] = manifeste_T

# Nettoyage des fichiers audio qui ne servent plus
utilises = set(v for m in tous.values() for v in m.values())
for f in os.listdir(AUD):
    if f not in utilises: os.remove(os.path.join(AUD, f))
# anciennes pages remplacées
for f in os.listdir(R):
    if f.endswith('.html') and f not in PAGES: os.remove(os.path.join(R, f)); print('page retirée :', f)


# Fichiers allégés pour le navigateur (*.min.js, style.min.css). On modifie toujours les fichiers d’origine (app.js, style.css…).
ENTETE_MIN = '/* © 2026 Unis-Cité Val-d’Oise. Tous droits réservés. Reproduction ou réutilisation interdite sans autorisation écrite (voir droits.html). */\n'
try:
    import rjsmin, rcssmin
    def _min_js(t): return rjsmin.jsmin(t)
    def _min_css(t): return rcssmin.cssmin(t)
except ImportError:   # sans les modules (pip install rjsmin rcssmin), on recopie simplement les fichiers
    print('rjsmin / rcssmin absents : fichiers recopiés sans allègement')
    def _min_js(t): return t
    def _min_css(t): return t
for src, dst in [('app.js', 'app.min.js'), ('agenda.js', 'agenda.min.js'), ('volontaires.js', 'volontaires.min.js'), ('trad.js', 'trad.min.js')]:
    open(os.path.join(R, dst), 'w').write(ENTETE_MIN + _min_js(open(os.path.join(R, src)).read()))
open(os.path.join(R, 'style.min.css'), 'w').write(ENTETE_MIN + _min_css(open(os.path.join(R, 'style.css')).read()))

coquille = PAGES + ['style.min.css', 'textes.js', 'app.min.js', 'agenda.min.js', 'trad.min.js', 'qdj.json', 'manifest.webmanifest',
            'fonts/atkinson-hyperlegible-latin-400-normal.woff2', 'fonts/atkinson-hyperlegible-latin-700-normal.woff2', 'img/unis-cite.png', 'img/service-civique.png', 'img/icone-192.png', 'img/icone-512.png',
                    'fonts/opendyslexic-latin-400-normal.woff2', 'fonts/opendyslexic-latin-700-normal.woff2']
h = hashlib.sha1()
# volontaires.min.js est hors coquille, mais un changement doit aussi vider l’ancien cache
for f in sorted(coquille + ['volontaires.min.js']): h.update(open(os.path.join(R, f), 'rb').read())
version = h.hexdigest()[:10]
sw = f'''/* Service worker : le site marche aussi sans internet (pages déjà visitées et voix déjà écoutées).
   © 2026 Unis-Cité Val-d’Oise. Tous droits réservés. Reproduction interdite sans autorisation écrite. */
var VERSION = 'jp-{version}';
var COQUILLE = {J(['./'] + coquille)};
self.addEventListener('install', function (e) {{
  e.waitUntil(caches.open(VERSION).then(function (c) {{ return c.addAll(COQUILLE); }}).then(function () {{ return self.skipWaiting(); }}));
}});
self.addEventListener('activate', function (e) {{
  e.waitUntil(caches.keys().then(function (ks) {{
    return Promise.all(ks.filter(function (k) {{ return k !== VERSION && k !== 'jp-audio' && k !== 'jp-atelier'; }}).map(function (k) {{ return caches.delete(k); }}));
  }}).then(function () {{ return self.clients.claim(); }}));
}});
self.addEventListener('fetch', function (e) {{
  var req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  if (url.pathname.indexOf('/audio/') !== -1) {{
    e.respondWith(caches.open('jp-audio').then(function (c) {{
      return c.match(req).then(function (r) {{ return r || fetch(req).then(function (res) {{ if (res.ok) c.put(req, res.clone()); return res; }}); }});
    }}));
    return;
  }}
  if (req.mode === 'navigate') {{
    e.respondWith(fetch(req).then(function (res) {{ var copie = res.clone(); caches.open(VERSION).then(function (c) {{ c.put(req, copie); }}); return res; }})
      .catch(function () {{ return caches.match(req, {{ ignoreSearch: true }}).then(function (r) {{ return r || caches.match('index.html'); }}); }}));
    return;
  }}
  e.respondWith(caches.match(req, {{ ignoreSearch: true }}).then(function (r) {{
    var reseau = fetch(req).then(function (res) {{ if (res.ok) {{ var copie = res.clone(); caches.open(VERSION).then(function (c) {{ c.put(req, copie); }}); }} return res; }});
    return r || reseau;
  }}));
}});
'''
open(os.path.join(R, 'sw.js'), 'w').write(sw)
taille = sum(os.path.getsize(os.path.join(AUD, f)) for f in os.listdir(AUD))
print(f'{len(PAGES)} pages, {len(utilises)} fichiers audio, {taille/1e6:.1f} Mo, version {version}')
