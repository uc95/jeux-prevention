# -*- coding: utf-8 -*-
# © 2026 Unis-Cité Val-d’Oise. Tous droits réservés. Reproduction ou réutilisation interdite sans autorisation écrite (voir LICENSE).
"""Version « sans écran » de chaque atelier : un classeur A4 paysage à imprimer, quand il n’y a ni vidéoprojecteur ni télévision.

    python3 outils/version_papier.py            → papier/Atelier-sans-ecran-<atelier>.pdf et papier/Feuille-de-presence.pdf
    python3 outils/version_papier.py presence   → seulement la feuille de présence

On tourne les pages face au groupe : les diapos en grand, puis chaque question d’exercice sur une page
et sa réponse sur la page suivante. Une feuille de comptage sert aux votes à main levée (pour le bilan).
Tout vient des diaporamas et des jeux du site : la version papier reste à jour.
"""
import base64, html, io, os, random, re, sys
from PIL import Image
from playwright.sync_api import sync_playwright

R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(R, 'outils'))
import diaporamas as DIAPOS
import modules as M
from contenu import ZONES, W, H

MODS = {m['id']: m for t in M.THEMES for m in t['modules']}
SVG_SALON = f'<svg viewBox="0 0 {W} {H}" xmlns="http://www.w3.org/2000/svg">{open(os.path.join(R, "outils", "salon.svg.part")).read()}</svg>'
ORANGE, BLEU = '#F39200', '#1F2A44'

def e(t): return html.escape(str(t or ''), quote=True)
def net(t):
    """Texte d’un jeu sans le balisage des indices : [[texte|titre|explication]] → texte."""
    return re.sub(r'\[\[([^|\]]*)\|[^\]]*\]\]', r'\1', str(t or '')).replace('\n', ' ')

def image(src):
    im = Image.open(os.path.join(R, src)).convert('RGB')
    b = io.BytesIO(); im.save(b, 'JPEG', quality=80)
    return 'data:image/jpeg;base64,' + base64.b64encode(b.getvalue()).decode()

def page(contenu, classe=''):
    return f'<section class="page {classe}">{contenu}</section>'

def bandeau(texte): return f'<div class="bandeau">{e(texte)}</div>'

def choix_html(options):
    return '<ol class="choix">' + ''.join(f'<li><span class="num">{i + 1}</span>{e(o)}</li>' for i, o in enumerate(options)) + '</ol>'

def q_page(exo, question, options, situation=''):
    return page(bandeau('🙋 ' + exo + ' – à main levée') + (f'<div class="situation">{situation}</div>' if situation else '') +
                f'<h2>{e(question)}</h2>' + choix_html(options) + '<p class="pied">Levez la main pour la réponse choisie, ou montrez son numéro avec les doigts. Puis tournez la page.</p>', 'question')

def r_page(exo, bonne, explication):
    return page(bandeau('✔ La réponse') + f'<p class="bonne">{e(bonne)}</p><p class="explication">{e(explication)}</p>', 'reponse')

def situation_support(q):
    if 'carte' in q:
        return f'<div class="carte"><span class="em">{e(q["carte"])}</span> {e(net(q["texte"]))}</div>'
    s = q['support']; t = s['type']
    tete = {'appel': '📞 Appel', 'sms': '💬 SMS', 'whatsapp': '💬 WhatsApp', 'mail': '✉️ E-mail', 'porte': '🚪 On sonne à la porte', 'video': '🎬 Vidéo', 'site': '🌐 Site internet'}.get(t, '')
    de = net(s.get('de') or s.get('titre') or '')
    infos = ' · '.join(x for x in [net(s.get('numero', '')), net(s.get('sous', '')), net(s.get('adresse', '')), ('Objet : ' + net(s['objet'])) if s.get('objet') else ''] if x)
    return (f'<div class="message"><p class="de">{e(tete)}{" – " + e(de) if de else ""}</p>' + (f'<p class="infos">{e(infos)}</p>' if infos else '') +
            f'<p class="texte">{e(net(s["texte"]))}</p>' + (f'<p class="infos">[ {e(net(s["bouton"]))} ]</p>' if s.get('bouton') else '') + '</div>')

def pages_quiz(x, m):
    out = []
    idx = x.get('questions') or list(range(min(3, len(m['questions']))))
    for i in idx:
        q = m['questions'][i]
        ch = q.get('choix') or m['choix']   # une question peut avoir ses propres réponses
        labels = [c['label'] for c in ch]
        bonne = next(c['label'] for c in ch if c['id'] == q['reponse'])
        out.append(q_page(m['titre'], q.get('consigne') or m['consigne'], labels, situation_support(q)))
        out.append(r_page(m['titre'], bonne, q['explication']))
        a = q.get('action')
        if a:
            out.append(q_page(m['titre'], a['question'], [c['label'] for c in a['choix']]))
            out.append(r_page(m['titre'], next(c['label'] for c in a['choix'] if c['id'] == a['reponse']), a.get('explication', '')))
    return out

def ecran_html(ec):
    parts = []
    if ec.get('app'): parts.append(f'<p class="de">{e(ec["app"])}</p>')
    if ec.get('texte'): parts.append(f'<p class="texte">{e(net(ec["texte"]))}</p>')
    for b in ec.get('bulles', []): parts.append(f'<p class="texte">{"🗨️ " if b.get("de") == "eux" else "➡️ "}{e(net(b["texte"]))}</p>')
    return '<div class="message">' + ''.join(parts) + '</div>' if parts else ''

def pages_simulation(x, m):
    etapes = m['simu']['etapes']
    if m['id'].startswith('gestes-'):   # gestes sur le téléphone : la liste des étapes, à montrer avec un vrai téléphone
        lis = ''.join(f'<li>{e(s["consigne"])} <b>→ {e(next(o["label"] for o in s["options"] if o["id"] == s["bonne"]))}</b></li>' for s in etapes)
        return [page(bandeau('📱 ' + m['titre']) + f'<p class="intro">{e(m["intro"])}</p><ol class="etapes">{lis}</ol>'
                     '<p class="pied">Sans écran : montrez les étapes sur votre propre téléphone, ou faites-les faire à un volontaire du groupe.</p>')]
    out = [page(bandeau('🎭 Mise en situation') + f'<h2>{e(m["titre"])}</h2><p class="grand">{e(m["simu"]["intro"])}</p>')]
    for s in etapes:
        out.append(q_page(m['titre'], s['consigne'], [o['label'] for o in s['options']], ecran_html(s['ecran'])))
        out.append(r_page(m['titre'], next(o['label'] for o in s['options'] if o['id'] == s['bonne']), s.get('aide', '')))
    return out

def pages_salon(m):
    dangers = [z for z in ZONES if z[2]]
    lis = ''.join(f'<li><b>{e(z[7])}</b> : {e(z[8])}</li>' for z in dangers)
    return [page(bandeau('🔎 ' + m['titre']) + f'<p class="intro">{e(m["intro"]).replace("Touchez-les sur le dessin", "Montrez-les du doigt sur le dessin")}</p><div class="salon">{SVG_SALON}</div>', 'salon'),
            page(bandeau('✔ Les ' + str(len(dangers)) + ' dangers') + f'<ul class="dangers">{lis}</ul>')]

def pages_ordre(m):
    et = m['etapes'][:]
    melange = et[:]; random.Random(m['id']).shuffle(melange)
    lettres = 'ABCDEFGH'
    lis = ''.join(f'<li><span class="num">{lettres[i]}</span>{e(s["texte"])}</li>' for i, s in enumerate(melange))
    ordre = ' → '.join(lettres[melange.index(s)] for s in et)
    return [page(bandeau('🔢 ' + m['titre']) + f'<h2>{e(m["consigne"])}</h2><ol class="choix lettres">{lis}</ol><p class="pied">Le groupe propose l’ordre, lettre par lettre. Puis tournez la page.</p>', 'question'),
            page(bandeau('✔ Le bon ordre : ' + ordre) + '<ol class="etapes">' + ''.join(f'<li>{e(s["texte"])}</li>' for s in et) + f'</ol><p class="explication">{e(m["fin"]["texte"])}</p>')]

def pages_chat(x, m):
    out = []
    for t in m['tours'][:3]:
        props = [p['texte'] for p in t['propositions']]
        bonne = next(p for p in t['propositions'] if p['bon'] is True)
        out.append(q_page(m['titre'], 'Que demandez-vous à l’assistant IA ?', props, f'<div class="carte">{e(t["situation"])}</div>'))
        out.append(r_page(m['titre'], bonne['texte'], bonne.get('coach', '') + (' L’IA répond : « ' + bonne['ia'] + ' »' if bonne.get('ia') else '')))
    return out

def pages_sondage(theme, phase):
    qs = DIAPOS.SONDAGES.get(theme, [])
    titre = 'Questions de départ' if phase == 'avant' else 'Questions d’arrivée'
    out = [page(bandeau('🙋 ' + titre) + f'<p class="grand">{"Avant de commencer : quelques questions, à main levée. Pas de panique : on n’attend pas les bonnes réponses !" if phase == "avant" else "Les mêmes questions qu’au début. Voyons tout ce que vous avez appris !"}</p>'
                '<p class="pied">Animateur : notez sur la feuille de comptage le nombre de mains pour la bonne réponse, et le nombre de participants.</p>')]
    for q in qs:
        out.append(q_page(titre, q['texte'], q['choix']))
        if phase == 'apres': out.append(r_page(titre, q['choix'][q['bonne']], ''))
    return out

def feuille_comptage(theme):
    qs = DIAPOS.SONDAGES.get(theme, [])
    lignes = ''.join(f'<tr><td>{i + 1}. {e(q["texte"])}<br><span class="petit">Bonne réponse : {q["bonne"] + 1}. {e(q["choix"][q["bonne"]])}</span></td><td></td><td></td></tr>' for i, q in enumerate(qs))
    return page(bandeau('📝 Feuille de comptage (pour l’animateur, à garder)') +
                '<p>Nombre de participants : ………… &nbsp;&nbsp; Date : ………………… &nbsp;&nbsp; Lieu : ……………………………………</p>'
                f'<table class="comptage"><tr><th>Question</th><th>Début : mains pour la bonne réponse</th><th>Fin : mains pour la bonne réponse</th></tr>{lignes}'
                '<tr><td><b>Total des bonnes réponses</b></td><td></td><td></td></tr></table>'
                '<p class="petit">Pour le bilan : pourcentage = total des bonnes réponses ÷ (nombre de questions × nombre de participants) × 100. '
                'Exemple : 3 questions, 10 participants, 18 bonnes réponses → 18 ÷ 30 × 100 = 60 %. Reportez les deux pourcentages dans l’espace volontaires, en préparant le bilan.</p>', 'comptage-page')

def mode_emploi(d, n_images):
    return page(f'<div class="couverture"><p class="em">{d["emoji"]}</p><h1>{e(d["titre"])}</h1><p class="grand">Version sans écran, à imprimer</p></div>'
                '<ul class="conseils">'
                '<li>Imprimez en couleur, recto seul, format A4 paysage. Glissez les pages dans un porte-vues ou un classeur.</li>'
                '<li>Tournez les pages face au groupe : les diapos de l’atelier, puis chaque question, et sa réponse sur la page suivante.</li>'
                '<li>Les votes se font à main levée. Notez-les sur la feuille de comptage (page suivante) : elle sert au bilan.</li>'
                '<li>Les vidéos du diaporama ne sont pas dans cette version : remplacez-les par une discussion avec le groupe.</li>'
                '<li>Le déroulé et les notes de l’animateur : uc95.github.io/jeux-prevention, page « Mode atelier ».</li></ul>'
                '<p class="petit">© 2026 Unis-Cité Val-d’Oise, tous droits réservés. Document réservé aux ateliers animés par les volontaires d’Unis-Cité Val-d’Oise.</p>', 'couv')

CSS = f"""@page {{ size: A4 landscape; margin: 0; }}
* {{ box-sizing: border-box; }}
body {{ margin: 0; font-family: 'Atkinson Hyperlegible', Arial, sans-serif; color: {BLEU}; }}
.page {{ width: 297mm; height: 210mm; padding: 12mm 16mm; page-break-after: always; overflow: hidden; position: relative; }}
.page.img {{ padding: 6mm; display: flex; align-items: center; justify-content: center; }}
.page.img img {{ max-width: 100%; max-height: 100%; border: 1px solid #ccc; }}
.bandeau {{ background: {ORANGE}; color: {BLEU}; font-weight: bold; font-size: 20pt; padding: 3mm 6mm; border-radius: 4mm; margin-bottom: 6mm; }}
h1 {{ font-size: 40pt; margin: 0; }} h2 {{ font-size: 30pt; line-height: 1.2; margin: 4mm 0 6mm; }}
.grand {{ font-size: 26pt; line-height: 1.35; }} .intro {{ font-size: 20pt; }}
.choix {{ list-style: none; padding: 0; margin: 0; font-size: 26pt; line-height: 1.3; }}
.choix li {{ display: flex; align-items: center; gap: 6mm; border: 1.2mm solid {BLEU}; border-radius: 4mm; padding: 3mm 6mm; margin-bottom: 4mm; }}
.num {{ flex: none; display: inline-flex; width: 16mm; height: 16mm; border-radius: 50%; background: {BLEU}; color: #fff; align-items: center; justify-content: center; font-weight: bold; font-size: 24pt; }}
.situation .message, .situation .carte {{ font-size: 20pt; line-height: 1.35; border-left: 3mm solid {ORANGE}; background: #FFF4E0; padding: 3mm 6mm; margin-bottom: 4mm; }}
.message .de {{ font-weight: bold; margin: 0 0 1mm; }} .message .infos {{ font-size: 15pt; margin: 0 0 1mm; color: #444; }} .message .texte {{ margin: 0 0 1mm; }}
.carte .em {{ font-size: 30pt; }}
.question h2 {{ font-size: 26pt; }}
.pied {{ position: absolute; bottom: 8mm; left: 16mm; right: 16mm; font-size: 13pt; color: #444; }}
.bonne {{ font-size: 34pt; font-weight: bold; border: 2mm solid #1d7a3a; color: #1d7a3a; border-radius: 4mm; padding: 5mm 8mm; }}
.explication {{ font-size: 24pt; line-height: 1.4; }}
.etapes {{ font-size: 22pt; line-height: 1.4; }} .etapes li {{ margin-bottom: 3mm; }}
.salon svg {{ width: 100%; max-height: 140mm; }}
.dangers {{ font-size: 18pt; line-height: 1.35; }}
.couv .couverture {{ text-align: center; border: 3mm solid {ORANGE}; border-radius: 6mm; padding: 8mm; }}
.couv .em {{ font-size: 50pt; margin: 0; }}
.conseils {{ font-size: 16pt; line-height: 1.45; }}
.petit {{ font-size: 12pt; color: #444; }}
table.comptage {{ width: 100%; border-collapse: collapse; font-size: 14pt; }}
table.comptage th, table.comptage td {{ border: 1px solid {BLEU}; padding: 3mm; vertical-align: top; }}
table.comptage td + td {{ width: 22%; }}
"""

def construire(d):
    L = DIAPOS.charger(d, MODS)
    pages = [mode_emploi(d, 0), feuille_comptage(d['id'])]
    for x in L:
        if x['type'] in ('image', 'film'):   # la vidéo devient sur papier la diapo qu’elle remplace
            pages.append(f'<section class="page img"><img src="{image(x["src"] if x["type"] == "image" else x["papier"])}" alt=""></section>')
        elif x['type'] == 'exercice':
            mid = x['module']
            if mid.startswith('sondage-'):
                pages += pages_sondage(mid.split('-', 1)[1], 'apres' if 'apres' in (x.get('params') or '') else 'avant'); continue
            m = MODS[mid]
            pages += {'quiz': lambda: pages_quiz(x, m), 'simulation': lambda: pages_simulation(x, m), 'salon': lambda: pages_salon(m),
                      'ordre': lambda: pages_ordre(m), 'chat': lambda: pages_chat(x, m)}[m['type']]()
    return f'<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><style>{CSS}</style></head><body>{"".join(pages)}</body></html>', len(pages)

TRANCHES = ['Moins de 60 ans', '60 à 74 ans', '75 à 84 ans', '85 ans et plus']
def feuille_presence():
    """Feuille de présence sans nom (A4 portrait) : on compte les participants par âge, et femmes / hommes."""
    cases = ''.join(f'<tr><td>{e(t)}</td><td class="baton"></td><td class="tot"></td></tr>' for t in TRANCHES)
    return f'''<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><style>
@page {{ size: A4; margin: 14mm; }} body {{ font-family: Arial, sans-serif; color: {BLEU}; font-size: 12pt; }}
h1 {{ font-size: 22pt; margin: 0 0 2mm; }} .bandeau {{ border-bottom: 3mm solid {ORANGE}; padding-bottom: 2mm; margin-bottom: 5mm; }}
table {{ width: 100%; border-collapse: collapse; margin: 3mm 0 6mm; }} td, th {{ border: 1px solid {BLEU}; padding: 4mm 3mm; font-size: 13pt; text-align: left; }}
th {{ background: #FFF4E0; }} .baton {{ width: 55%; }} .tot {{ width: 15%; }} .ligne {{ border-bottom: 1px dotted {BLEU}; display: inline-block; min-width: 70mm; }}
.petit {{ font-size: 10pt; color: #444; }}
</style></head><body>
<div class="bandeau"><h1>Feuille de présence – atelier de prévention</h1><div>Unis-Cité Val-d’Oise · volontaires en service civique</div></div>
<p>Structure : <span class="ligne">&nbsp;</span> &nbsp; Commune : <span class="ligne" style="min-width:45mm">&nbsp;</span></p>
<p>Date : <span class="ligne" style="min-width:40mm">&nbsp;</span> &nbsp; Atelier : ☐ Arnaques ☐ Chutes ☐ Intelligence artificielle ☐ Autre : ……………</p>
<p><b>Aucun nom</b> : on compte seulement. Faites un bâton par personne, puis le total.</p>
<table><tr><th>Âge</th><th>Bâtons</th><th>Total</th></tr>{cases}<tr><th>Total des participants</th><td></td><td></td></tr></table>
<table><tr><th>Femmes</th><td class="baton"></td><td class="tot"></td></tr><tr><th>Hommes</th><td class="baton"></td><td class="tot"></td></tr></table>
<p>Volontaires présents : <span class="ligne">&nbsp;</span></p>
<p class="petit">Ces chiffres, sans aucun nom, figurent dans le bilan envoyé à la structure après l’atelier : elle peut les reprendre dans ses propres comptes rendus.
Les volontaires les saisissent dans l’espace volontaires, en préparant le bilan.<br>© 2026 Unis-Cité Val-d’Oise, tous droits réservés.</p>
</body></html>'''

def main():
    dossier = os.path.join(R, 'papier'); os.makedirs(dossier, exist_ok=True)
    seulement = sys.argv[1:] == ['presence']
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = b.new_page()
        pg.set_content(feuille_presence(), wait_until='load')
        pg.pdf(path=os.path.join(dossier, 'Feuille-de-presence.pdf'), format='A4', print_background=True, tagged=True)
        print(os.path.join(dossier, 'Feuille-de-presence.pdf'))
        for d in ([] if seulement else DIAPOS.DECKS):
            h, n = construire(d)
            pg.set_content(h, wait_until='load')
            sortie = os.path.join(dossier, f'Atelier-sans-ecran-{d["id"]}.pdf')
            pg.pdf(path=sortie, width='297mm', height='210mm', print_background=True, tagged=True)
            print(sortie, n, 'pages', round(os.path.getsize(sortie) / 1024), 'Ko')
        b.close()

if __name__ == '__main__':
    main()
