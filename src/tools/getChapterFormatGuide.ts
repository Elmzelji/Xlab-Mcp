/**
 * Tool `get_chapter_format_guide` — le HTML exact de l'editeur des chapitres
 * (Quill 2, barre d'outils complete) pour ecrire un content_html que
 * l'editeur rouvre a l'identique. Texte fixe, aucun appel a l'API.
 */

import { z } from 'zod';

export const CHAPTER_FORMAT_GUIDE = `HTML du contenu d'un chapitre (champ Description de l'editeur, Quill 2).
Ecris exactement ces balises : l'editeur rouvre alors le texte a l'identique. Un paragraphe = un <p>. Ligne vide = <p><br></p>. Pas de <div> libre, pas de <br> au milieu d'un paragraphe.

BLOCS
- Normal : <p>texte</p>
- Titres : <h1>..</h1> a <h6>..</h6>
- Citation : <blockquote>..</blockquote>
- Bloc de code : <div class="ql-code-block-container" spellcheck="false"><div class="ql-code-block">ligne 1</div><div class="ql-code-block">ligne 2</div></div> (echappe < > &)
- Alignement (sur p, h1-h6, li) : class="ql-align-center" | "ql-align-right" | "ql-align-justify" ; a gauche = aucune classe
- Retrait (sur p, h1-h6, li) : class="ql-indent-1" a "ql-indent-8" ; plusieurs classes possibles : class="ql-indent-1 ql-align-center"
- Barre d'accent a gauche (bouton barre verticale + lignes) : style="border-left-color: #e60000;" sur le bloc (p, h1-h6, li). Pas de couleur = pas de barre.

LISTES (toujours <ol>, le type est sur chaque <li>)
- Numerotee : <ol><li data-list="ordered">Un</li><li data-list="ordered">Deux</li></ol>
- A puces : data-list="bullet" ; a cocher : data-list="unchecked" (case vide) ou data-list="checked" (case cochee)
- Sous-niveau : ajoute class="ql-indent-1" (2, 3...) sur le <li>
- Le <span class="ql-ui" contenteditable="false"></span> que l'editeur met en tete de <li> est facultatif.

TEXTE
- <strong>gras</strong> <em>italique</em> <u>souligne</u> <s>barre</s>
- Lien : <a href="https://..." rel="noopener noreferrer" target="_blank">texte</a>
- Couleur du texte : <span style="color: #e60000;">..</span> (hex ou rgb)
- Surlignage : <span style="background-color: rgba(255, 255, 0, 0.5);">..</span> (rgba = couleur + opacite ; a l'affichage le fond couvre tout le bloc)
- Taille : <span class="ql-size-small">, <span class="ql-size-large">, <span class="ql-size-huge"> ; taille normale = rien
- Police : <span class="ql-font-dm-sans">..</span>. Valeurs : dm-sans, plus-jakarta-sans, manrope, figtree, work-sans, heading (Fredoka), archivo, space-grotesk, handwritten (Nanum Pen Script), playfair-display, lora, jetbrains-mono. Sans Serif = pas de classe.
  Les titres ont leur propre police par defaut : pour un titre en DM Sans, enveloppe aussi son texte (<h2><span class="ql-font-dm-sans">Titre</span></h2>).
  Toute une formation (ou des chapitres choisis) en une fois : set_class_font.
- Combiner : <strong><span class="ql-font-dm-sans ql-size-large" style="color: #5a6be3;">texte</span></strong>
- Image : <p><img src="https://..."></p>

ENCADRE "POINTS D'ACTION" (bouton carte cochee de la barre)
<blockquote data-checklist-accent="#00A055"><strong>🎯 A la fin de ce module, tu auras :</strong></blockquote><ol><li data-list="checked" data-checklist-accent="#00A055">Point 1</li><li data-list="checked" data-checklist-accent="#00A055">Point 2</li></ol>
Meme couleur sur le titre et sur chaque point. Couleurs de l'editeur : #00A055 #5A6BE3 #E35A5A #F5D35E #9333EA #2563EB #0891B2 #059669 #D97706 #DB2777.
C'est un encadre decoratif dans le texte. La liste "a faire" que les membres cochent est a part : actions_title + action_items de create_chapter / update_chapter.

VIDEO : jamais dans le HTML. Lien YouTube, Vimeo ou Loom = video_url (update_chapter) ; fichier video = fetch_chapter_video.
RETIRE A L'ENREGISTREMENT : <script>, <style>, iframe non https, formulaires, attributs on..., liens javascript:.`;

export const getChapterFormatGuideTool = {
    name: 'get_chapter_format_guide',
    description: "Guide du HTML de l'editeur des chapitres (titres, polices dont DM Sans, tailles, gras/italique/souligne/barre, couleur, surlignage, alignement, listes numerotees/puces/a cocher, retraits, bloc de code, lien, barre d'accent, encadre points d'action). A lire avant d'ecrire content_html dans create_chapter ou update_chapter.",
    inputSchema: {
        type: 'object' as const,
        properties: {},
        additionalProperties: false,
    },
    zodSchema: z.object({}),
    async handler(_args: Record<string, unknown>) {
        return { content: [{ type: 'text' as const, text: CHAPTER_FORMAT_GUIDE }] };
    },
};
