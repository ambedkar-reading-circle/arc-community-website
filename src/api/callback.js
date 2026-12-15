import { checkAccess, exchangeCode, repoName } from './github.js';
import { errorBody, successBody } from './decap.js';
import { noAccessPage, repoUnavailablePage, unverifiablePage } from './pages.js';

function htmlResponse(status, body) {
    return new Response(body, {
        headers: {
            'content-type': 'text/html;charset=UTF-8',
            'cache-control': 'no-store',
        },
        status,
    });
}

export async function handleCallback(request, env, { github = { checkAccess, exchangeCode } } = {}) {
    try {
        const url = new URL(request.url);
        const code = url.searchParams.get('code');
        if (!code) {
            return new Response('missing code parameter', { status: 400 });
        }
        const result = await github.exchangeCode(env, code);
        if (result.error) {
            return htmlResponse(401, errorBody(result));
        }
        const access = await github.checkAccess(env, result.access_token);
        if (access.outcome === 'denied') {
            return htmlResponse(200, noAccessPage(access.login, repoName(env)));
        }
        if (access.outcome === 'not_found') {
            return htmlResponse(200, repoUnavailablePage());
        }
        if (access.outcome === 'granted') {
            return htmlResponse(200, successBody(result.access_token));
        }
        return htmlResponse(200, unverifiablePage());
    } catch (error) {
        console.error(error);
        return htmlResponse(500, 'Internal Server Error');
    }
}
