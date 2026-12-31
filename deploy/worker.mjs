const prefix = '/cr';

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname !== prefix && !url.pathname.startsWith(prefix + '/')) {
      return new Response('Not found', { status: 404 });
    }

    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return new Response(null, { status: 405, headers: { Allow: 'GET, HEAD' } });
    }

    if (url.pathname === prefix) {
      url.pathname += '/';
      return Response.redirect(url, 308);
    }

    url.pathname = url.pathname.slice(prefix.length);
    if (url.pathname === '/') url.pathname = '/index.html';

    const asset = await env.ASSETS.fetch(new Request(url, request));
    const response = new Response(asset.body, asset);
    response.headers.set('X-Robots-Tag', 'noindex, nofollow');
    response.headers.set('X-Content-Type-Options', 'nosniff');
    return response;
  }
};
