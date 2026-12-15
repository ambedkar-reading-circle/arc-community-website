import { describe, expect, it, vi } from 'vitest';
import { handleCallback } from '../../src/api/callback.js';

const ENV = {
    GITHUB_CLIENT_ID: 'test-id',
    GITHUB_CLIENT_SECRET: 'test-secret',
    CMS_REPO: 'ambedkar-reading-circle/arc-community-website',
};

function request(search = '') {
    return new Request(`https://arc-community.in/api/callback${search}`);
}

function stubGithub({ exchange, access }) {
    return {
        github: {
            exchangeCode: exchange ?? vi.fn().mockResolvedValue({ access_token: 'tok-123' }),
            checkAccess: access ?? vi.fn().mockResolvedValue({ outcome: 'granted' }),
        },
    };
}

describe('handleCallback', () => {
    it('returns 400 when the code parameter is missing', async () => {
        const response = await handleCallback(request(), ENV, stubGithub({}));
        expect(response.status).toBe(400);
        expect(await response.text()).toBe('missing code parameter');
    });

    it('returns 401 with the Decap error contract when the exchange fails', async () => {
        const exchange = vi.fn().mockResolvedValue({ error: 'bad_verification_code' });
        const response = await handleCallback(request('?code=abc'), ENV, stubGithub({ exchange }));
        expect(response.status).toBe(401);
        const body = await response.text();
        expect(body).toContain('authorization:github:error:');
        expect(body).toContain('bad_verification_code');
    });

    it('returns the no-access page when push access is denied', async () => {
        const access = vi.fn().mockResolvedValue({ outcome: 'denied', login: 'someone' });
        const response = await handleCallback(request('?code=abc'), ENV, stubGithub({ access }));
        expect(response.status).toBe(200);
        const body = await response.text();
        expect(body).toContain('No write access');
        expect(body).toContain('@someone');
        expect(body).toContain('ambedkar-reading-circle/arc-community-website');
    });

    it('returns the retry page when access cannot be verified', async () => {
        const access = vi.fn().mockResolvedValue({ outcome: 'unverifiable' });
        const response = await handleCallback(request('?code=abc'), ENV, stubGithub({ access }));
        expect(response.status).toBe(200);
        const body = await response.text();
        expect(body).toContain('Could not verify your access');
        expect(body).not.toContain('authorization:github:');
    });

    it('fails closed on an unexpected outcome instead of handing over the token', async () => {
        const access = vi.fn().mockResolvedValue({ outcome: 'something-unexpected' });
        const response = await handleCallback(request('?code=abc'), ENV, stubGithub({ access }));
        expect(response.status).toBe(200);
        const body = await response.text();
        expect(body).toContain('Could not verify your access');
        expect(body).not.toContain('authorization:github:');
    });

    it('returns the repository-unavailable page when the repo lookup 404s', async () => {
        const access = vi.fn().mockResolvedValue({ outcome: 'not_found' });
        const response = await handleCallback(request('?code=abc'), ENV, stubGithub({ access }));
        expect(response.status).toBe(200);
        const body = await response.text();
        expect(body).toContain('Repository unavailable');
        expect(body).not.toContain('write access');
        expect(body).not.toContain('authorization:github:');
    });

    it('returns the Decap success contract with the token when access is granted', async () => {
        const access = vi.fn().mockResolvedValue({ outcome: 'granted' });
        const response = await handleCallback(request('?code=abc'), ENV, stubGithub({ access }));
        expect(response.status).toBe(200);
        const body = await response.text();
        expect(body).toContain('authorization:github:success:');
        expect(body).toContain('"token":"tok-123"');
        expect(body).toContain('"provider":"github"');
    });

    it('passes the exchanged token to the access check', async () => {
        const exchange = vi.fn().mockResolvedValue({ access_token: 'tok-123' });
        const access = vi.fn().mockResolvedValue({ outcome: 'granted' });
        await handleCallback(request('?code=abc'), ENV, stubGithub({ exchange, access }));
        expect(exchange).toHaveBeenCalledWith(ENV, 'abc');
        expect(access).toHaveBeenCalledWith(ENV, 'tok-123');
    });

    it('returns 500 when the github client throws', async () => {
        const exchange = vi.fn().mockRejectedValue(new Error('network down'));
        const response = await handleCallback(request('?code=abc'), ENV, stubGithub({ exchange }));
        expect(response.status).toBe(500);
        expect(await response.text()).toBe('Internal Server Error');
    });
});
