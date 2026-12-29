/* Certains sites (Mobalytics) affichent leurs textes avec l'éditeur Lexical, qui remet le texte d'origine dès qu'on le change.
   Ici la page est en lecture seule : on coupe juste cette surveillance pour laisser la traduction affichée. */
(() => {
  const f = () => { for (const e of document.querySelectorAll('[data-lexical-editor][contenteditable="false"]')) { const o = e.__lexicalEditor && e.__lexicalEditor._observer; if (o && !o.mzt) { o.mzt = 1; o.disconnect(); o.observe = () => {}; } } };
  f(); setInterval(f, 400);
})();
