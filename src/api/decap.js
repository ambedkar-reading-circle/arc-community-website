function postMessageBody(status, content) {
    return `
    <script>
      const receiveMessage = (message) => {
        window.opener.postMessage(
          'authorization:github:${status}:${JSON.stringify(content)}',
          message.origin
        );
        window.removeEventListener("message", receiveMessage, false);
      }
      window.addEventListener("message", receiveMessage, false);
      window.opener.postMessage("authorizing:github", "*");
    </script>
    `;
}

export function successBody(token) {
    return postMessageBody('success', {
        token,
        provider: 'github',
    });
}

export function errorBody(result) {
    return postMessageBody('error', result);
}
