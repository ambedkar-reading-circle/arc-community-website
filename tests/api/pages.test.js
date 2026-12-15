import { describe, expect, it } from 'vitest';
import { escapeHtml, noAccessPage, repoUnavailablePage, unverifiablePage } from '../../src/api/pages.js';

describe('escapeHtml', () => {
    it('escapes all HTML-special characters', () => {
        expect(escapeHtml(`<a href="x">&'`)).toBe('&lt;a href=&quot;x&quot;&gt;&amp;&#39;');
    });
});

describe('noAccessPage', () => {
    it('names the signed-in account and the repository', () => {
        const html = noAccessPage('r<d', 'org/repo');
        expect(html).toContain('@r&lt;d');
        expect(html).toContain('org/repo');
        expect(html).toContain('No write access');
        expect(html).not.toContain('authorization:github:');
    });

    it('uses generic wording when the login is unknown', () => {
        const html = noAccessPage(null, 'org/repo');
        expect(html).toContain('The GitHub account you signed in with');
    });
});

describe('unverifiablePage', () => {
    it('asks the user to retry instead of claiming denial', () => {
        const html = unverifiablePage();
        expect(html).toContain('Could not verify your access');
        expect(html).toContain('try logging in again');
        expect(html).not.toContain('does not have write access');
    });
});

describe('repoUnavailablePage', () => {
    it('points at the site configuration instead of the user', () => {
        const html = repoUnavailablePage();
        expect(html).toContain('Repository unavailable');
        expect(html).toContain('misconfigured');
        expect(html).not.toContain('write access');
        expect(html).not.toContain('collaborator');
    });
});
