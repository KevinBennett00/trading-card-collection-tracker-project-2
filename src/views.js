'use strict';

const siteName = 'Trading Card Collection Tracker';
const htmlEntities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/**
 * Converts characters with special meaning in HTML into literal text. Use for
 * any user-provided value inserted into text or a quoted attribute.
 * @param {string} value Plain text to display.
 * @returns {string} HTML-escaped text.
 */
function escapeHtml(value) {
  return value.replace(/[&<>"']/g, (character) => htmlEntities[character]);
}

/** Wraps trusted page markup in the shared document layout. */
function renderPage(title, content) {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(title)} | ${siteName}</title>
  <link rel="stylesheet" href="/styles.css">
</head>
<body>
  <header class="site-header"><div class="container"><a class="brand" href="/">${siteName}</a></div></header>
  <main class="container">${content}</main>
</body>
</html>`;
}

/** Builds the path for a saved card's details. The ID occupies one URL segment. */
function cardPath(id) {
  return `/cards/${encodeURIComponent(id)}`;
}

/** Renders a count and a table of saved cards, or an empty state. */
function renderCollection(cards) {
  const heading = `<h1>My collection</h1>
    <p class="muted">${cards.length} ${cards.length === 1 ? 'card' : 'cards'} in your collection</p>`;

  if (cards.length === 0) {
    return renderPage('My collection', `${heading}<section class="panel empty">
      <h2>No cards yet</h2><p class="muted">Your saved cards will appear here.</p>
    </section>`);
  }

  const rows = cards.map((card) => `<tr>
      <th scope="row"><a href="${escapeHtml(cardPath(card.id))}">${escapeHtml(card.name)}</a></th>
      <td>${escapeHtml(card.game)}</td><td>${escapeHtml(card.setName)}</td>
      <td>${escapeHtml(card.cardNumber)}</td>
    </tr>`).join('\n');

  return renderPage('My collection', `${heading}
    <div class="panel table-scroll" tabindex="0" role="region" aria-label="Saved trading cards">
      <table aria-label="Saved trading cards">
        <thead><tr><th scope="col">Name</th><th scope="col">Game</th><th scope="col">Set name</th><th scope="col">Card number</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </div>`);
}

/** Renders the name and recorded fields for one card. */
function renderDetails(card) {
  return renderPage(card.name, `<p><a href="/">Back to collection</a></p>
    <p class="eyebrow">Card details</p>
    <h1>${escapeHtml(card.name)}</h1>
    <dl class="panel details">
      <div><dt>Game</dt><dd>${escapeHtml(card.game)}</dd></div>
      <div><dt>Set name</dt><dd>${escapeHtml(card.setName)}</dd></div>
      <div><dt>Card number</dt><dd>${escapeHtml(card.cardNumber)}</dd></div>
    </dl>`);
}

/** Renders a short status explanation with a link to the collection. */
function renderMessage(title, message) {
  return renderPage(title, `<h1>${escapeHtml(title)}</h1><p>${escapeHtml(message)}</p>
    <p><a href="/">Back to collection</a></p>`);
}

module.exports = { renderCollection, renderDetails, renderMessage };
