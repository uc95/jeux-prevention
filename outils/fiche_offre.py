# -*- coding: utf-8 -*-
# © 2026 Unis-Cité Val-d’Oise. Tous droits réservés. Reproduction ou réutilisation interdite sans autorisation écrite (voir LICENSE).
"""Fiche « Offre d’atelier » d’une page (A4, PDF), à transmettre aux CCAS, mairies et résidences.

    python3 outils/fiche_offre.py     → diplomes/Offre-ateliers-Unis-Cite.pdf (et un aperçu .webp)
Les ateliers, leurs durées et la zone viennent du site (diaporamas proposés), pour rester à jour.
"""
import base64, io, math, os, sys
import qrcode
from playwright.sync_api import sync_playwright

R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(R, 'outils'))
import diaporamas as DIAPOS
import modules as M

URL = 'https://uc95.github.io/jeux-prevention/organiser.html?src=fiche'

def data_uri(chemin):
    return 'data:image/png;base64,' + base64.b64encode(open(chemin, 'rb').read()).decode()

def qr_uri(texte):
    q = qrcode.QRCode(error_correction=qrcode.constants.ERROR_CORRECT_M, box_size=12, border=1)
    q.add_data(texte); q.make(fit=True)
    b = io.BytesIO(); q.make_image(fill_color='#1F2A44', back_color='white').save(b, format='PNG')
    return 'data:image/png;base64,' + base64.b64encode(b.getvalue()).decode()

def duree(d):
    mods = {m['id']: m for t in M.THEMES for m in t['modules']}
    a, b = DIAPOS.duree_atelier(d, mods)
    m = int(math.ceil((a + b) / 15.0) * 15)
    return (f"{m // 60} h {m % 60:02d}".replace(' h 00', ' h') if m >= 60 else f"{m} min").replace(' ', ' ')

def html():
    ateliers = ''.join(
        f'<div class="at"><div class="em">{d["emoji"]}</div><div><b>{d["titre"]}</b><br><span>{d["sous"]}</span><br><i>Environ {duree(d)}, jeux compris</i></div></div>'
        for d in DIAPOS.proposes())
    return f"""<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><style>
@page {{ size: A4; margin: 0; }}
* {{ box-sizing: border-box; }}
body {{ margin: 0; font-family: 'Lexend', 'Atkinson Hyperlegible', Arial, sans-serif; color: #1F2A44; }}
.page {{ width: 210mm; height: 296mm; overflow: hidden; padding: 13mm 14mm 10mm; display: flex; flex-direction: column; background: #FFFBF4; }}
.haut {{ background: #F39200; border-radius: 18px; padding: 16px 20px; display: flex; justify-content: space-between; align-items: center; gap: 14px; }}
.haut h1 {{ margin: 0; font-size: 33px; line-height: 1.15; }}
.haut p {{ margin: 6px 0 0; font-size: 17px; font-weight: 700; }}
.logos {{ background: #fff; border-radius: 12px; padding: 8px 10px; display: flex; gap: 8px; align-items: center; }}
.logos img {{ height: 46px; }}
.pastilles {{ display: flex; gap: 8px; margin: 12px 0 4px; flex-wrap: wrap; }}
.pastilles span {{ background: #1F2A44; color: #fff; border-radius: 999px; padding: 5px 12px; font-size: 14px; font-weight: 700; }}
h2 {{ font-size: 19px; margin: 14px 0 7px; border-bottom: 3px solid #F39200; padding-bottom: 3px; }}
.ats {{ display: grid; gap: 9px; }}
.at {{ display: flex; gap: 12px; align-items: center; background: #fff; border: 2px solid #F1D3A8; border-radius: 12px; padding: 10px 14px; font-size: 14.5px; line-height: 1.35; }}
.at .em {{ font-size: 32px; }}
.at i {{ color: #8a4b00; font-style: normal; font-weight: 700; font-size: 14px; }}
.cycle {{ background: #FFF0D6; border: 2px dashed #F39200; border-radius: 12px; padding: 9px 14px; font-size: 14.5px; margin-top: 8px; }}
.deux {{ display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }}
ul {{ margin: 0; padding-left: 20px; font-size: 14px; line-height: 1.4; }}
li {{ margin: 3px 0; }}
.demande {{ margin-top: auto; display: flex; gap: 16px; align-items: center; background: #1F2A44; color: #fff; border-radius: 18px; padding: 14px 18px; }}
.demande img {{ width: 130px; height: 130px; background: #fff; border-radius: 10px; padding: 5px; }}
.demande h3 {{ margin: 0 0 6px; font-size: 22px; color: #FFB13D; }}
.demande p {{ margin: 4px 0; font-size: 15px; }}
.pied {{ font-size: 10.5px; color: #555; text-align: center; margin-top: 8px; }}
</style></head><body><div class="page">
<div class="haut"><div><h1>Ateliers de prévention<br>pour les seniors</h1><p>Gratuits, chez vous, dans tout le Val-d’Oise</p></div>
<div class="logos"><img src="{data_uri(os.path.join(R, 'img', 'unis-cite.png'))}" alt=""><img src="{data_uri(os.path.join(R, 'img', 'service-civique.png'))}" alt=""></div></div>
<div class="pastilles"><span>100 % gratuit</span><span>6 à 15 personnes</span><span>1 h 30 à 2 h</span><span>Sans ordinateur pour les participants</span><span>Bilan envoyé après</span></div>
<h2>Les ateliers</h2>
<div class="ats">{ateliers}</div>
<div class="cycle"><b>Le cycle de 3 ateliers</b> : arnaques, chutes et intelligence artificielle, sur 3 dates. Le plus complet pour votre public.</div>
<div class="deux">
<div><h2>Comment ça se passe</h2><ul>
<li>Deux volontaires en service civique animent l’atelier, dans vos locaux.</li>
<li>Des situations de tous les jours, des jeux en groupe sur grand écran, des votes à main levée.</li>
<li>Chacun repart avec un diplôme et un marque-page des numéros utiles.</li>
<li>Après l’atelier : un bilan d’une page (participants, ce que le groupe a retenu).</li></ul></div>
<div><h2>Ce qu’il vous faut</h2><ul>
<li>Une salle, des chaises, une prise électrique.</li>
<li>Si possible un vidéoprojecteur ou une grande télévision (HDMI).</li>
<li>Internet n’est pas obligatoire.</li>
<li>Vos participants : nous vous envoyons une affiche à votre nom et un texte d’invitation.</li></ul></div>
</div>
<div class="demande"><img src="{qr_uri(URL)}" alt="QR code vers la page de demande">
<div><h3>Demander un atelier : 2 minutes</h3>
<p>Choisissez une ou plusieurs dates parmi nos disponibilités et remplissez la demande :</p>
<p><b>uc95.github.io/jeux-prevention/organiser.html</b></p>
<p>Ou écrivez-nous : <b>prevuc95@gmail.com</b>. Nous vous recontactons au plus vite.</p></div></div>
<div class="pied">Unis-Cité Val-d’Oise – 22 rue de la Voie des Bans, 95100 Argenteuil – Ateliers animés par des volontaires en service civique. © 2026 Unis-Cité Val-d’Oise.</div>
</div></body></html>"""

if __name__ == '__main__':
    sortie = os.path.join(R, 'diplomes', 'Offre-ateliers-Unis-Cite.pdf')
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = b.new_page(viewport={'width': 794, 'height': 1123})
        pg.set_content(html(), wait_until='networkidle')
        pg.pdf(path=sortie, format='A4', print_background=True, margin={'top': '0', 'right': '0', 'bottom': '0', 'left': '0'})
        pg.screenshot(path=sortie.replace('.pdf', '.png'), full_page=False)
        b.close()
    from PIL import Image
    Image.open(sortie.replace('.pdf', '.png')).save(sortie.replace('.pdf', '.webp'), quality=82)
    os.remove(sortie.replace('.pdf', '.png'))
    print(sortie, os.path.getsize(sortie))
