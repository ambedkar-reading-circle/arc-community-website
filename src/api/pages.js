export function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (ch) => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
    })[ch]);
}

function page(title, heading, bodyHtml) {
    return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${title}</title>
<style>
  @import url('https://fonts.googleapis.com/css2?family=Miriam+Libre:wght@400;700&display=swap');
  body {
    margin: 0;
    min-height: 100vh;
    display: flex;
    align-items: center;
    justify-content: center;
    background: #ffe;
    color: #1a1a1a;
    font-family: "Miriam Libre", system-ui, -apple-system, sans-serif;
    line-height: 1.6;
    padding: 1rem;
  }
  main {
    max-width: 26rem;
    background: #fffdf5;
    border: 1px solid #d8d4c4;
    border-top: 4px solid #131857;
    border-radius: 6px;
    padding: 1.5rem 1.75rem 1.75rem;
  }
  svg { display: block; margin-bottom: .5rem; }
  h1 { color: #131857; font-size: 1.2rem; margin: .25rem 0 .5rem; }
  p { font-size: .925rem; margin: .5rem 0; }
  code { background: #f2f0e4; border-radius: 4px; padding: .1em .35em; font-size: .85em; }
  button {
    margin-top: .75rem;
    background: #131857;
    color: #fff;
    border: 0;
    border-radius: 6px;
    padding: .5rem 1.25rem;
    font: inherit;
    cursor: pointer;
  }
  button:hover { background: #2a319a; }
</style>
</head>
<body>
<main>
  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#131857" stroke-width="2" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>
  <h1>${heading}</h1>
  ${bodyHtml}
  <button type="button" onclick="window.close()">Close window</button>
</main>
</body>
</html>`;
}

export function noAccessPage(login, repo) {
    const who = login
        ? `You are signed in as <strong>@${escapeHtml(login)}</strong>, but your GitHub account does not have write access to `
        : 'The GitHub account you signed in with does not appear to have write access to ';
    const body = `<p>${who}<strong>${escapeHtml(repo)}</strong> — the repository this site's content lives in. Write access is required to edit content here.</p>
  <p>Ask a repository admin to add you as a collaborator with the <strong>Write</strong> role: on GitHub, open the repository &rarr; <em>Settings</em> &rarr; <em>Collaborators</em> &rarr; <em>Add people</em>.</p>
  <p>Once added, close this window and click &ldquo;Login with GitHub&rdquo; again.</p>`;
    return page('No write access — ARC Community Website', 'No write access', body);
}

export function unverifiablePage() {
    const body = `<p>We could not verify repository access just now. This is usually temporary — please close this window and try logging in again in a few minutes. If it keeps happening, contact a site admin.</p>`;
    return page('ARC Community Website', 'Could not verify your access', body);
}

export function repoUnavailablePage() {
    const body = `<p>The content repository could not be found. The site may be misconfigured or the repository may have been moved — please contact a site admin.</p>`;
    return page('ARC Community Website', 'Repository unavailable', body);
}
