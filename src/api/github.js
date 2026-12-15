const GITHUB_API = 'https://api.github.com';
const USER_AGENT = 'arc-community-website-oauth';

export function repoName(env) {
    if (!env || !env.CMS_REPO) {
        throw new Error('CMS_REPO is not configured');
    }
    return env.CMS_REPO;
}

async function fetchJson(path, token) {
    const response = await fetch(GITHUB_API + path, {
        headers: {
            'authorization': `Bearer ${token}`,
            'accept': 'application/vnd.github+json',
            'user-agent': USER_AGENT,
        },
    });
    const data = response.ok ? await response.json() : null;
    return { status: response.status, ok: response.ok, data };
}

export async function exchangeCode(env, code) {
    const response = await fetch('https://github.com/login/oauth/access_token', {
        method: 'POST',
        headers: {
            'content-type': 'application/json',
            'user-agent': USER_AGENT,
            'accept': 'application/json',
        },
        body: JSON.stringify({
            client_id: env.GITHUB_CLIENT_ID,
            client_secret: env.GITHUB_CLIENT_SECRET,
            code,
        }),
    });
    return response.json();
}

export async function checkAccess(env, token) {
    try {
        const repo = await fetchJson(`/repos/${repoName(env)}`, token);
        if (repo.ok && repo.data && repo.data.permissions) {
            if (repo.data.permissions.push === true) {
                return { outcome: 'granted' };
            }
            if (repo.data.permissions.push === false) {
                const user = await fetchJson('/user', token);
                return {
                    outcome: 'denied',
                    login: user.ok && user.data && user.data.login ? user.data.login : null,
                };
            }
            return { outcome: 'unverifiable' };
        }
        if (repo.status === 404) {
            return { outcome: 'not_found' };
        }
        return { outcome: 'unverifiable' };
    } catch (error) {
        console.error(error);
        return { outcome: 'unverifiable' };
    }
}
