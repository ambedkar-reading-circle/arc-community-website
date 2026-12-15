import { afterEach, describe, expect, it, vi } from 'vitest';
import { checkAccess } from '../../src/api/github.js';

const ENV = { CMS_REPO: 'ambedkar-reading-circle/arc-community-website' };

function jsonResponse(payload, status = 200) {
    return {
        ok: status >= 200 && status < 300,
        status,
        json: () => Promise.resolve(payload),
    };
}

function stubFetch(routes) {
    const fetchMock = vi.fn((url) => {
        for (const [fragment, result] of Object.entries(routes)) {
            if (url.includes(fragment)) {
                return Promise.resolve(result);
            }
        }
        return Promise.resolve(jsonResponse({}, 500));
    });
    vi.stubGlobal('fetch', fetchMock);
    return fetchMock;
}

afterEach(() => {
    vi.unstubAllGlobals();
});

describe('checkAccess', () => {
    it('returns granted when the user can push to the repo', async () => {
        const fetchMock = stubFetch({
            '/repos/': jsonResponse({ permissions: { push: true } }),
        });
        const result = await checkAccess(ENV, 'tok-123');
        expect(result).toEqual({ outcome: 'granted' });
        expect(fetchMock.mock.calls[0][0]).toContain('/repos/ambedkar-reading-circle/arc-community-website');
    });

    it('returns denied with the login when push is explicitly false', async () => {
        stubFetch({
            '/repos/': jsonResponse({ permissions: { push: false } }),
            '/user': jsonResponse({ login: 'alice' }),
        });
        const result = await checkAccess(ENV, 'tok-123');
        expect(result).toEqual({ outcome: 'denied', login: 'alice' });
    });

    it('returns denied with a null login when the user lookup fails', async () => {
        stubFetch({
            '/repos/': jsonResponse({ permissions: { push: false } }),
            '/user': jsonResponse({}, 500),
        });
        const result = await checkAccess(ENV, 'tok-123');
        expect(result).toEqual({ outcome: 'denied', login: null });
    });

    it('returns unverifiable when the permissions object lacks a push key', async () => {
        stubFetch({
            '/repos/': jsonResponse({ permissions: {} }),
        });
        const result = await checkAccess(ENV, 'tok-123');
        expect(result).toEqual({ outcome: 'unverifiable' });
    });

    it('returns not_found when the repo lookup 404s', async () => {
        stubFetch({
            '/repos/': jsonResponse({}, 404),
        });
        const result = await checkAccess(ENV, 'tok-123');
        expect(result).toEqual({ outcome: 'not_found' });
    });

    it('returns unverifiable on server errors and rate limits', async () => {
        stubFetch({
            '/repos/': jsonResponse({}, 500),
        });
        expect(await checkAccess(ENV, 'tok-123')).toEqual({ outcome: 'unverifiable' });
    });

    it('returns unverifiable when the repo lookup misses the permissions object', async () => {
        stubFetch({
            '/repos/': jsonResponse({}),
        });
        const result = await checkAccess(ENV, 'tok-123');
        expect(result).toEqual({ outcome: 'unverifiable' });
    });

    it('returns unverifiable when fetch throws', async () => {
        vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new Error('network down'))));
        const result = await checkAccess(ENV, 'tok-123');
        expect(result).toEqual({ outcome: 'unverifiable' });
    });

    it('honours the CMS_REPO environment override', async () => {
        const fetchMock = stubFetch({
            '/repos/': jsonResponse({ permissions: { push: true } }),
        });
        await checkAccess({ CMS_REPO: 'org/other-repo' }, 'tok-123');
        expect(fetchMock.mock.calls[0][0]).toContain('/repos/org/other-repo');
    });

    it('returns unverifiable when CMS_REPO is not configured', async () => {
        stubFetch({
            '/repos/': jsonResponse({ permissions: { push: true } }),
        });
        const result = await checkAccess({}, 'tok-123');
        expect(result).toEqual({ outcome: 'unverifiable' });
    });
});
