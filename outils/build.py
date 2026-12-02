# -*- coding: utf-8 -*-
"""Génère les pages du site et les fichiers audio de la lecture à voix haute.

Utilisation :  pip install piper-tts   puis   python3 outils/build.py
La voix (fr_FR-siwis-medium.onnx et .onnx.json) va dans outils/voix/ (non versionnée),
ou dans le dossier indiqué par la variable PIPER_VOIX.
Seules les phrases nouvelles ou modifiées sont enregistrées ; les autres sont réutilisées."""
import json, os, re, sys, hashlib, wave, subprocess, tempfile
sys.path.insert(0, os.path.dirname(__file__))
from contenu import *
STATS_URL = os.environ.get("STATS_URL_TEST", STATS_URL)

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
    s = s.replace('«', '').replace('»', '').replace('…', '.').replace('’', "'")
    s = re.sub(r'(\d)[\s  ](\d{3})\b', r'\1\2', s)
    s = re.sub(r'(\d+),(\d\d) €', r'\1 euro \2', s)
    s = re.sub(r'\b(Question|Réponse|Situation|Étape) 1\b', r'\1 une', s)
    s = re.sub(r'(\d+) h/24', r'\1 heures sur 24', s)
    s = re.sub(r'(\d+) h\b', r'\1 heures', s)
    s = s.replace('€', 'euros').replace('17Cyber', 'dix-sept Cyber').replace('17cyber', 'dix-sept cyber').replace('Dr ', 'Docteur ')
    s = re.sub(r'\bn°\s*', 'numéro ', s)
    def adresse(m):
        t = m.group(0)
        return t.replace('@', ' arobase ').replace('.', ' point ').replace('-', ' ')
    s = re.sub(r'[\w.-]+@[\w-]+(?:\.[\w-]+)+', adresse, s)
    s = re.sub(r'\b[\w-]+(?:\.(?:info|com|fr|gouv))+\b', adresse, s)
    s = re.sub(r'\bameli\b', 'améli', s)
    s = re.sub(r'\bIA\b', 'intelligence artificielle', s)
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
    indices = []
    for k in ('de', 'adresse', 'objet', 'texte', 'bouton', 'numero'):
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
        if k == 'question':
            for n in p:
                out += [v.format(i=i, n=n) for i in range(1, n + 1)]
        elif k in ('situation', 'etape'):
            for n in p: out += [v.format(i=i, n=n) for i in range(1, n + 1)]
        elif k == 'reponseNum': out += [v.format(i=i) for i in range(1, p + 1)]
        elif k == 'missionConsigne': out += [v.format(n=n) for n in p]
        elif k == 'missionCompteur':
            for n in p: out += [v.format(x=x, n=n) for x in range(0, n + 1)]
        elif k == 'dangersCompteur':
            for n in p: out += [v.format(x=x, n=n) for x in range(0, n + 1)]
        elif k == 'ordreQuelle': out += [v.format(k=i) for i in range(1, p + 1)]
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

# ---------- Gabarit de page ----------
def page(fichier, titre, h1, intro, corps, phrases, script='', jeu=False, lecture_page=None, jeu_id='accueil'):
    phrases = list(phrases) + phrases_T() + [h1, intro] + (lecture_page or [])
    manifeste = {}
    for p in phrases:
        k = cle(p)
        if k and k not in manifeste: manifeste[k] = fichier_audio(k)
    lecture_page = lecture_page or [h1, intro]
    entete_jeu = '''<div class="entete-jeu"><p class="progression" id="progression"></p><p class="etoiles" id="etoiles">⭐ 0 étoile</p></div>
<div class="barre" id="barre-jeu" aria-hidden="true"><div></div></div>
<div id="jeu"></div>''' if jeu else ''
    html = f'''<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{titre} – Jeux de prévention Unis-Cité</title>
<meta name="description" content="Petits jeux pour apprendre à éviter les arnaques, les chutes et les pièges de l’intelligence artificielle. Proposés par les volontaires Unis-Cité du Val-d’Oise.">
<meta name="theme-color" content="#F39200">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 100%22%3E%3Ctext y=%22.9em%22 font-size=%2290%22%3E%F0%9F%9B%A1%EF%B8%8F%3C/text%3E%3C/svg%3E">
<link rel="stylesheet" href="style.css">
</head>
<body>
<a class="evitement" href="#contenu">Aller au contenu</a>
<header class="bandeau">
  <a class="accueil" href="index.html"><span aria-hidden="true">🏠 </span>Jeux de prévention</a>
  <div class="outils" role="group" aria-label="Réglages">
    <button type="button" class="btn-outil" id="btn-voix">🔊 Écouter</button>
    <button type="button" class="btn-outil" id="btn-auto" aria-pressed="false">Lecture auto : non</button>
    <button type="button" class="btn-outil" id="btn-taille" aria-pressed="false">A+ Agrandir</button>
    <button type="button" class="btn-outil" id="btn-sons" aria-pressed="true">🔔 Sons : oui</button>
  </div>
</header>
<main id="contenu" tabindex="-1">
<div id="entete-page">
<h1>{h1}</h1>
<p class="intro">{intro}</p>
</div>
{corps}
{entete_jeu}
</main>
<footer>
  <div class="logos">
    <img src="img/unis-cite.png" alt="Unis-Cité">
    <img src="img/service-civique.png" alt="Service civique">
  </div>
  <p>Proposé par les volontaires en service civique d’Unis-Cité (Val-d’Oise). Gratuit, sans inscription, sans cookie. Statistiques anonymes pour améliorer nos ateliers : <a href="accessibilite.html#statistiques">en savoir plus</a>.</p>
  <nav aria-label="Liens utiles"><a href="index.html">Accueil</a> <a href="numeros.html">Numéros utiles</a> <a href="accessibilite.html">Accessibilité et lecture à voix haute</a></nav>
</footer>
<div id="annonce" class="vh" aria-live="polite"></div>
<script>
window.T = {json.dumps(T, ensure_ascii=False)};
window.AUDIO = {json.dumps(manifeste, ensure_ascii=False)};
window.LECTURE_PAGE = {json.dumps(lecture_page, ensure_ascii=False)};
window.JEU_ID = {json.dumps(jeu_id)};
window.STATS_URL = {json.dumps(STATS_URL)};
</script>
<script src="app.js"></script>
{script}
</body>
</html>
'''
    open(os.path.join(R, fichier), 'w').write(html)
    return manifeste

def J(o): return json.dumps(o, ensure_ascii=False)
tous = {}

# ================= ACCUEIL =================
cartes = [("arnaques.html", "📞", "Les arnaques", "Arnaque ou pas ? Repérez les indices"),
          ("chutes.html", "🏠", "Les chutes", "Le salon piégé et les bons gestes"),
          ("ia.html", "🤖", "L’intelligence artificielle", "Discutez avec une IA, sans tomber dans ses pièges")]
corps = '<nav class="jeux" aria-label="Choisir un jeu">' + ''.join(
    f'<a class="carte-jeu" href="{h}"><span class="emoji" aria-hidden="true">{e}</span><strong>{t}</strong><span class="sous">{s}</span></a>' for h, e, t, s in cartes) + '</nav>'
astuce = "Astuce : le bouton Écouter lit la page à voix haute, et Lecture auto lit chaque nouvelle question toute seule."
corps += f'<p class="intro">{astuce}</p><a class="carte-jeu carte-ligne" href="numeros.html"><span aria-hidden="true">☎️</span><strong>Numéros utiles en cas de problème</strong></a>'
h1, intro = "Bienvenue !", "Des petits jeux pour réviser ce qu’on a vu pendant les ateliers. Choisissez un thème : il n’y a pas de chrono, et on peut rejouer autant qu’on veut."
lp = [h1, intro, "Choisissez un jeu :"] + [f"{t} : {s}." for _, _, t, s in cartes] + [astuce]
tous['index'] = page('index.html', 'Accueil', h1, intro, corps, lp, lecture_page=lp)

# ================= NUMÉROS =================
NUMS = [("17", "Police secours : danger immédiat, quelqu’un chez vous."),
        ("15", "SAMU : urgence médicale, une chute avec blessure."),
        ("112", "Numéro d’urgence européen, depuis n’importe quel téléphone."),
        ("114", "Urgence par SMS, pour les personnes sourdes ou malentendantes."),
        ("33700", "Signaler un SMS ou un appel suspect : on transfère le SMS, c’est gratuit."),
        ("17Cyber", "Sur le site 17cyber.gouv.fr : victime d’une arnaque en ligne, aide 24 h/24.")]
corps = '<ul class="numeros" style="list-style:none;padding:0">' + ''.join(f'<li class="numero"><b>{n}</b><span>{t}</span></li>' for n, t in NUMS) + '</ul>'
perdu_t, perdu = "Vous avez perdu de l’argent ?", "Appelez tout de suite votre banque pour faire opposition : le numéro est au dos de votre carte. Puis portez plainte au commissariat ou à la gendarmerie."
corps += f'<h2>{perdu_t}</h2><p>{perdu}</p>'
h1, intro = "Numéros utiles", "À garder près du téléphone."
lp = [h1, intro] + [f"{n} : {t}" for n, t in NUMS] + [perdu_t, perdu]
tous['numeros'] = page('numeros.html', 'Numéros utiles', h1, intro, corps, lp, lecture_page=lp, jeu_id='numeros')

# ================= ACCESSIBILITÉ =================
ACC = [
 ("Écouter la page", "Le bouton Écouter, en haut de chaque page, lit à voix haute la question en cours, les réponses possibles et les explications. Appuyez de nouveau pour arrêter. La voix est enregistrée sur le site : elle fonctionne sur tous les téléphones, tablettes et ordinateurs, même sans réglage."),
 ("Lecture automatique", "Avec Lecture auto : oui, chaque nouvelle question et chaque explication sont lues toutes seules. Pratique si on lit difficilement."),
 ("Agrandir le texte", "Le bouton A+ agrandit tout le texte. Le réglage est gardé pour la prochaine visite, sur cet appareil."),
 ("Les sons", "Un petit son indique une bonne ou une mauvaise réponse. On peut les couper avec le bouton Sons."),
 ("Avec un lecteur d’écran", "Le site fonctionne avec VoiceOver sur iPhone et iPad, TalkBack sur Android, et NVDA ou le Narrateur sur ordinateur. Tous les jeux se jouent avec des boutons, au clavier comme au toucher. Après chaque réponse, le lecteur d’écran est placé directement sur l’explication. Dans le salon, chaque objet est un bouton nommé. Si vous utilisez un lecteur d’écran, laissez Lecture auto sur non, pour que les deux voix ne parlent pas en même temps."),
 ("Au clavier", "La touche Tabulation passe d’un bouton à l’autre, la touche Entrée ou Espace appuie sur le bouton. Un lien caché « Aller au contenu » permet de sauter le haut de la page."),
 ("Statistiques anonymes", "Pour améliorer nos ateliers, le site compte de façon anonyme les parties jouées, les bonnes et mauvaises réponses et le score, avec la date du jour. Il ne garde ni nom, ni adresse IP, ni identifiant, et n’utilise aucun cookie : impossible de savoir qui a joué. Les chiffres sont enregistrés dans un tableau de l’association Unis-Cité Val-d’Oise. Ils servent à adapter nos ateliers et à rendre compte de leur utilité. Vous pouvez refuser avec le bouton ci-dessous. Si votre navigateur demande à ne pas être pisté, rien n’est envoyé."),
 ("La voix", "La voix est la voix française libre « Siwis », de Piper, sous licence Creative Commons Attribution 4.0."),
]
corps = ''.join((f'<h2 id="statistiques">{a}</h2><p>{b}</p><p><button type="button" class="btn" id="btn-stats" aria-pressed="true">Participer aux statistiques anonymes : oui</button></p>' if a == 'Statistiques anonymes' else f'<h2>{a}</h2><p>{b}</p>') for a, b in ACC)
h1, intro = "Accessibilité et lecture à voix haute", "Ce site est pensé pour être utilisé par tout le monde, y compris les personnes aveugles ou malvoyantes."
lp = [h1, intro] + [x for ab in ACC for x in ab]
tous['acc'] = page('accessibilite.html', 'Accessibilité', h1, intro, corps, lp, lecture_page=lp, jeu_id='accessibilite')

# ================= ARNAQUES =================
QA = preparer_questions(ARNAQUES)
acc = []; collecter(QA, acc); collecter(CHOIX_ARNAQUE, acc); collecter(NIVEAUX_ARNAQUES, acc); collecter(REFLEXES_ARNAQUES, acc)
acc += ["Est-ce une arnaque ?", "Bravo, vous avez fini !"]
max_a = sum(1 + len(q.get('indices', [])) + (1 if 'action' in q else 0) for q in QA)
acc += [T['scoreTxt'].format(x=x, n=max_a) for x in range(max_a + 1)]
h1, intro = "📞 Arnaque ou pas ?", "Lisez chaque message, puis dites si c’est une arnaque. Ensuite, jouez au détective : trouvez les indices qui auraient dû vous alerter !"
script = f'''<script>
window.DEMARRER = function () {{
  Jeu.quiz({{ racine: 'jeu', consigne: 'Est-ce une arnaque ?', choix: {J(CHOIX_ARNAQUE)},
    questions: {J(QA)}, titreFin: 'Bravo, vous avez fini !', niveaux: {J(NIVEAUX_ARNAQUES)},
    reflexes: {J(REFLEXES_ARNAQUES)}, suite: {{ href: 'chutes.html', label: 'Jeu suivant : les chutes →' }},
    lectureAvant: window.LECTURE_PAGE }});
}};
</script>'''
tous['arnaques'] = page('arnaques.html', 'Les arnaques', h1, intro, '', acc, script, jeu=True, jeu_id='arnaques')

# ================= IA =================
QI = preparer_questions(VF_IA)
acc = []; collecter(CHAT, acc); collecter(QI, acc); collecter(CHOIX_VF, acc); collecter(NIVEAUX_IA, acc); collecter(REFLEXES_IA, acc)
p2t, p2i = "🤖 L’IA : vrai ou faux ?", "Partie 2 sur 2 : 8 petites phrases sur l’intelligence artificielle. Vrai ou faux ?"
acc += ["Vrai ou faux ?", "Bravo, vous avez fini !", p2t, p2i]
max_i = len(CHAT) + len(QI)
acc += [T['scoreTxt'].format(x=x, n=max_i) for x in range(max_i + 1)]
h1, intro = "🤖 Discutez avec l’IA", "Partie 1 sur 2 : à chaque situation, choisissez ce que vous écririez à l’assistant IA. Attention aux pièges !"
script = f'''<script>
window.DEMARRER = function () {{
  Jeu.chat({{ racine: 'jeu', tours: {J(CHAT)}, lectureAvant: window.LECTURE_PAGE, ensuite: function () {{
    Jeu.partie({J(p2t)}, {J(p2i)});
    Jeu.quiz({{ racine: 'jeu', consigne: 'Vrai ou faux ?', choix: {J(CHOIX_VF)}, questions: {J(QI)},
      titreFin: 'Bravo, vous avez fini !', niveaux: {J(NIVEAUX_IA)}, reflexes: {J(REFLEXES_IA)},
      suite: {{ href: 'arnaques.html', label: 'Jeu suivant : les arnaques →' }}, focusDebut: true,
      lectureAvant: [{J(p2t)}, {J(p2i)}] }});
  }} }});
}};
</script>'''
tous['ia'] = page('ia.html', 'L’intelligence artificielle', h1, intro, '', acc, script, jeu=True, jeu_id='ia')

# ================= CHUTES =================
g = open(os.path.join(R, 'outils', 'salon.svg.part')).read()
svg = f'<svg viewBox="0 0 {W} {H}" aria-hidden="true" focusable="false">{g}</svg>'
zones = []
for (zid, nom, danger, x, y, w, h, titre, texte) in ZONES:
    zones.append({"id": zid, "nom": nom, "danger": danger, "x": round(x / W * 100, 2), "y": round(y / H * 100, 2),
                  "w": round(w / W * 100, 2), "h": round(h / H * 100, 2), "titre": titre, "texte": texte,
                  "annonce": ("✔ Danger trouvé : " + titre[0].lower() + titre[1:] + ".") if danger else ("👍 Pas de danger : " + titre[0].lower() + titre[1:] + ".")})
zones.sort(key=lambda z: (z['x'] + z['w'] / 2))  # ordre visuel, pour ne pas trahir les réponses
QC = preparer_questions(VF_CHUTES)
p2t, p2i = "🧍 Je suis tombé(e) : je me relève", "Partie 2 sur 3 : remettez les étapes dans l’ordre, une par une."
p3t, p3i = "✔ Les chutes : vrai ou faux ?", "Partie 3 sur 3 : 5 petites phrases sur la prévention des chutes."
ordre_consigne = "Dans quel ordre se relever après une chute ?"
ordre_aide = "Touchez l’étape qui vient en premier, puis la suivante, et ainsi de suite."
ordre_fin = {"titre": "Bravo, vous connaissez les bons gestes !", "texte": "Si vous n’arrivez pas à vous relever : appelez la téléassistance, le 15 ou le 112, couvrez-vous et changez de position de temps en temps."}
acc = []; collecter(zones, acc); collecter(RELEVER, acc); collecter(QC, acc); collecter(CHOIX_VF, acc); collecter(NIVEAUX_CHUTES, acc); collecter(REFLEXES_CHUTES, acc); collecter(ordre_fin, acc)
acc += ["Vrai ou faux ?", "Bravo, vous avez fini !", p2t, p2i, p3t, p3i, ordre_consigne, ordre_aide]
max_c = 6 + len(RELEVER) + len(QC)
acc += [T['scoreTxt'].format(x=x, n=max_c) for x in range(max_c + 1)]
h1, intro = "🏠 Le salon piégé", "Partie 1 sur 3 : voici le salon de Madame Martin. 6 dangers peuvent la faire tomber. Touchez-les sur le dessin !"
script = f'''<script>
window.DEMARRER = function () {{
  Jeu.salon({{ racine: 'jeu', svg: {J(svg)}, zones: {J(zones)}, lectureAvant: window.LECTURE_PAGE, ensuite: function () {{
    Jeu.partie({J(p2t)}, {J(p2i)});
    Jeu.ordre({{ racine: 'jeu', consigne: {J(ordre_consigne)}, aide: {J(ordre_aide)}, etapes: {J(RELEVER)}, melange: {J(RELEVER_MELANGE)},
      fin: {J(ordre_fin)}, ensuite: function () {{
        Jeu.partie({J(p3t)}, {J(p3i)});
        Jeu.quiz({{ racine: 'jeu', consigne: 'Vrai ou faux ?', choix: {J(CHOIX_VF)}, questions: {J(QC)},
          titreFin: 'Bravo, vous avez fini !', niveaux: {J(NIVEAUX_CHUTES)}, reflexes: {J(REFLEXES_CHUTES)},
          suite: {{ href: 'ia.html', label: 'Jeu suivant : l’intelligence artificielle →' }}, focusDebut: true,
          lectureAvant: [{J(p3t)}, {J(p3i)}] }});
      }} }});
  }} }});
}};
</script>'''
tous['chutes'] = page('chutes.html', 'Les chutes', h1, intro, '', acc, script, jeu=True, jeu_id='chutes')

# Nettoyage des fichiers audio qui ne servent plus
utilises = set(v for m in tous.values() for v in m.values())
for f in os.listdir(AUD):
    if f not in utilises: os.remove(os.path.join(AUD, f))
taille = sum(os.path.getsize(os.path.join(AUD, f)) for f in os.listdir(AUD))
print(f'pages ok, {len(utilises)} fichiers audio, {taille/1e6:.1f} Mo, max étoiles : arnaques {max_a}, ia {max_i}, chutes {max_c}')
