/* Jeux de prévention – moteur commun
   - bouton « Agrandir le texte » (mémorisé sur l’appareil)
   - bouton « Écouter » (lecture à voix haute par le navigateur)
   - moteur de quiz : une question à la fois, explication après chaque réponse */

(function () {
  'use strict';

  /* ---------- Taille du texte ---------- */
  var CLE_TAILLE = 'jeux-prevention-grand-texte';
  function lireTaille() {
    try { return localStorage.getItem(CLE_TAILLE) === '1'; } catch (e) { return false; }
  }
  function ecrireTaille(v) {
    try { localStorage.setItem(CLE_TAILLE, v ? '1' : '0'); } catch (e) { /* rien */ }
  }
  function appliquerTaille(grand) {
    document.documentElement.classList.toggle('grand', grand);
    var b = document.getElementById('btn-taille');
    if (b) {
      b.textContent = grand ? 'A– Texte normal' : 'A+ Agrandir';
      b.setAttribute('aria-pressed', grand ? 'true' : 'false');
    }
  }

  /* ---------- Lecture à voix haute ---------- */
  var voixOk = 'speechSynthesis' in window;
  function parler(texte) {
    if (!voixOk || !texte) return;
    window.speechSynthesis.cancel();
    var u = new SpeechSynthesisUtterance(texte);
    u.lang = 'fr-FR';
    u.rate = 0.9;
    window.speechSynthesis.speak(u);
  }
  function texteALire() {
    var zone = document.querySelector('[data-lire]');
    return zone ? zone.innerText : document.querySelector('main').innerText;
  }

  document.addEventListener('DOMContentLoaded', function () {
    appliquerTaille(lireTaille());
    var bt = document.getElementById('btn-taille');
    if (bt) bt.addEventListener('click', function () {
      var g = !document.documentElement.classList.contains('grand');
      appliquerTaille(g);
      ecrireTaille(g);
    });
    var bv = document.getElementById('btn-voix');
    if (bv) {
      if (!voixOk) { bv.classList.add('cache'); }
      else bv.addEventListener('click', function () { parler(texteALire()); });
    }
  });

  /* ---------- Outils ---------- */
  function el(tag, attrs, enfants) {
    var n = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      if (k === 'class') n.className = attrs[k];
      else if (k === 'text') n.textContent = attrs[k];
      else n.setAttribute(k, attrs[k]);
    });
    (enfants || []).forEach(function (c) { if (c) n.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return n;
  }

  // Affiche un message comme sur un téléphone (SMS, appel, mail) ou une scène
  function rendreSupport(q) {
    if (!q.support) return null;
    var s = q.support;
    if (s.type === 'scene') return el('p', { class: 'scene', text: s.texte });
    var entetes = { sms: 'SMS REÇU', appel: 'APPEL ENTRANT', mail: 'MAIL REÇU', video: 'VIDÉO SPONSORISÉE', porte: 'ON SONNE À LA PORTE' };
    return el('div', { class: 'telephone' }, [
      el('div', { class: 'entete', text: entetes[s.type] || '' }),
      s.de ? el('div', { class: 'de', text: s.de }) : null,
      el('div', { class: 'bulle', text: s.texte })
    ]);
  }

  /* ---------- Moteur de quiz ----------
     options : { racine, questions, choix: [{id, label}], reflexes: [..], titreFin } */
  window.lancerQuiz = function (o) {
    var racine = document.getElementById(o.racine);
    var i = 0, score = 0;

    var dejaJoue = false;
    function afficher() {
      racine.innerHTML = '';
      var q = o.questions[i];
      var pct = Math.round((i / o.questions.length) * 100);
      var barre = el('div', { class: 'barre', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': String(o.questions.length), 'aria-valuenow': String(i) }, [el('div')]);
      barre.firstChild.style.width = pct + '%';
      racine.appendChild(el('p', { class: 'progression', text: 'Question ' + (i + 1) + ' sur ' + o.questions.length }));
      racine.appendChild(barre);

      var bloc = el('section', { class: 'question', 'data-lire': '' });
      bloc.appendChild(el('p', { class: 'consigne', text: q.consigne || o.consigne }));
      var sup = rendreSupport(q);
      if (sup) bloc.appendChild(sup);
      if (q.texte) bloc.appendChild(el('p', { text: q.texte }));

      var choix = el('div', { class: 'choix' });
      var boutons = (q.choix || o.choix).map(function (c) {
        var b = el('button', { class: 'btn', type: 'button', text: c.label });
        b.addEventListener('click', function () { repondre(c.id, boutons, bloc); });
        choix.appendChild(b);
        b._id = c.id;
        return b;
      });
      bloc.appendChild(choix);
      racine.appendChild(bloc);
      if (dejaJoue) {
        var premier = bloc.querySelector('.consigne');
        premier.setAttribute('tabindex', '-1');
        premier.focus();
      }
      dejaJoue = true;
    }

    function repondre(id, boutons, bloc) {
      var q = o.questions[i];
      var juste = id === q.reponse;
      if (juste) score++;
      boutons.forEach(function (b) {
        b.disabled = true;
        if (b._id === q.reponse) b.classList.add('bon');
        else if (b._id === id) b.classList.add('mauvais');
      });
      var retour = el('div', { class: 'retour ' + (juste ? 'bon' : 'mauvais'), role: 'status', 'aria-live': 'polite' }, [
        el('p', { class: 'verdict', text: juste ? '✔ Bravo, bonne réponse !' : '✖ Pas tout à fait…' }),
        el('p', { text: q.explication })
      ]);
      bloc.appendChild(retour);
      var suivant = el('button', { class: 'btn btn-principal', type: 'button', text: i + 1 < o.questions.length ? 'Question suivante →' : 'Voir mon résultat →' });
      suivant.addEventListener('click', function () {
        if (voixOk) window.speechSynthesis.cancel();
        i++;
        if (i < o.questions.length) afficher(); else fin();
      });
      bloc.appendChild(el('div', { class: 'actions' }, [suivant]));
      suivant.focus();
    }

    function fin() {
      racine.innerHTML = '';
      var n = o.questions.length;
      var message = score === n ? 'Parfait, vous avez tout juste !' :
        score >= n * 0.7 ? 'Très bien, vous avez les bons réflexes !' :
        score >= n * 0.4 ? 'Pas mal ! Relisez les bons réflexes ci-dessous.' :
        'Ce n’est pas grave : rejouez, c’est comme ça qu’on apprend !';
      var liste = el('ul');
      (o.reflexes || []).forEach(function (r) { liste.appendChild(el('li', { text: r })); });
      var rejouer = el('button', { class: 'btn btn-principal', type: 'button', text: '↺ Rejouer' });
      rejouer.addEventListener('click', function () { i = 0; score = 0; afficher(); });
      var bloc = el('section', { class: 'question resultat', 'data-lire': '' }, [
        el('h2', { text: o.titreFin || 'Votre résultat' }),
        el('p', { class: 'score', text: score + ' / ' + n }),
        el('p', { text: message }),
        o.reflexes ? el('div', { class: 'reflexes' }, [el('p', { class: 'consigne', text: 'Les bons réflexes à retenir' }), liste]) : null,
        el('div', { class: 'choix' }, [rejouer, el('a', { class: 'btn', href: 'index.html', text: '⌂ Retour à l’accueil', style: 'display:flex;align-items:center;justify-content:center;text-decoration:none;' })])
      ]);
      racine.appendChild(bloc);
      var h = bloc.querySelector('h2');
      h.setAttribute('tabindex', '-1');
      h.focus();
    }

    afficher();
  };
})();
