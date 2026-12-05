/* Term page (T061, FR-014/FR-015/FR-027) for ?view=term&id=…: label, IRI, definitions with their
 * source, typed synonyms, parents and children (told or inferred, inferred ones explained),
 * equivalent classes, all inferred superclasses, key axioms with linked terms, and the number
 * of studies with a link to them. Everything comes from the data (Term in kb-index.js). */
import { esc, plural, termHref, termPageLink, NOT_RECORDED } from './common.js';
import { labelOf, localId } from '../kb-index.js';
import { studyCountForTerm } from '../studies.js';

const field = (key, title, body) => `<section class="term-field" data-field="${key}"><h2>${esc(title)}</h2>${body}</section>`;
const none = `<p class="none">${NOT_RECORDED}</p>`;
const kindTag = (kind) => `<span class="tag ${kind === 'told' ? 'tag--told' : 'tag--inferred'}">${kind === 'told' ? 'asserted' : 'inferred'}</span>`;

function why(e) {
  if (!e) return '';
  return `<details class="why"><summary>Why</summary><ol>${e.steps.map((s) => `<li>${esc(s.text)}</li>`).join('')}</ol>` +
    (e.axioms.length ? `<p class="axioms-title">Axioms and assertions used</p><ul class="axioms">${e.axioms.map((a) => `<li><code>${esc(a.text)}</code></li>`).join('')}</ul>` : '') + '</details>';
}

function relatives(index, list, empty) {
  if (!list.length) return `<p class="none">${esc(empty)}</p>`;
  return `<ul class="relatives">${list.map((r) => `<li>${termPageLink(index, r.iri)} ${kindTag(r.kind)}${why(r.explanation)}</li>`).join('')}</ul>`;
}

function tokensHtml(index, tokens) {
  return tokens.map((t) => (t.iri ? termPageLink(index, t.iri, t.text) : esc(t.text))).join('');
}

export function renderTerm({ state, data }) {
  const { index } = data;
  const t = state.id && index.terms[state.id];
  let html = `<p class="back"><a href="./">← Home</a></p>`;
  if (!t) {
    return html + `<h1>Term not found</h1><div class="message" role="status"><p>The term <code>${esc(state.id ?? '')}</code> is not in the current data.</p></div>`;
  }
  const n = studyCountForTerm(index, t.iri);
  html += `<h1>${esc(t.label)}</h1>`;
  html += `<p class="term-meta"><span class="tag tag--term">${esc(t.kind)}</span> <code class="term-iri-code">${esc(t.iri)}</code>${t.id !== t.iri ? ` <span class="note-inline">(${esc(t.id)})</span>` : ''}</p>`;
  html += `<p class="term-studies"><a class="button button--secondary" href="${esc(termHref(t.iri))}">${plural(n, 'study', 'studies')}</a> <span class="note-inline">recorded with this term, or inferred to fall under it or its subterms</span></p>`;

  html += field('definition', 'Definition', t.definitions.length
    ? t.definitions.map((d) => `<blockquote class="definition"><p>${esc(d.value)}</p><footer class="note-inline">Source: <code>${esc(d.source)}</code></footer></blockquote>`).join('')
    : none);
  html += field('synonyms', 'Synonyms', t.synonyms.length
    ? `<ul class="synonyms">${t.synonyms.map((s) => `<li>${esc(s.value)} <span class="note-inline">(${esc(s.type)})</span></li>`).join('')}</ul>`
    : none);

  const isClass = t.kind === 'class';
  html += field('parents', t.kind === 'individual' ? 'Types' : isClass ? 'Parent classes' : 'Parent properties', relatives(index, t.parents, t.kind === 'individual' ? 'none recorded' : 'none (top level)'));
  if (t.kind !== 'individual') html += field('children', isClass ? 'Child classes' : 'Child properties', relatives(index, t.children, 'none'));
  if (isClass) {
    if (t.equivalents.length) html += field('equivalents', 'Equivalent classes (inferred)', `<ul class="relatives">${t.equivalents.map((e) => `<li>${termPageLink(index, e)}</li>`).join('')}</ul>`);
    const direct = new Set(t.parents.map((p) => p.iri));
    const more = t.ancestors.filter((a) => !direct.has(a));
    html += field('ancestors', 'All superclasses', more.length || t.parents.length
      ? `<p class="note">Every class BIKO entails this class is a kind of, beyond its direct parents.</p>${more.length ? `<ul class="ancestors">${more.map((a) => `<li>${termPageLink(index, a)}</li>`).join('')}</ul>` : '<p class="none">none beyond the parents above</p>'}`
      : '<p class="none">none</p>');
  }
  html += field('axioms', 'Key axioms', t.keyAxioms.length
    ? `<ul class="key-axioms">${t.keyAxioms.map((a) => `<li><span class="axiom-kind">${esc(a.kind)}</span> <span class="axiom">${tokensHtml(index, a.tokens)}</span></li>`).join('')}</ul>`
    : `<p class="none">none asserted</p>`);
  return html;
}

export { localId };
