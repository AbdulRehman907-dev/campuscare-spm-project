/*
 * application-server.js - Starts the local CampusCare server
 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const dispatchApiRequest = require('./api-handler');

const listeningPort = process.env.PORT || 3000;
const webRoot = path.join(__dirname, '..', 'frontend');

const mimeTypes = {
  '.html': 'text/html',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.png': 'image/png',
  '.svg': 'image/svg+xml'
};

function parseRequestBody(rawBody) {
  try {
    return JSON.parse(rawBody || '{}') || {};
  } catch (_) {
    return {};
  }
}

const application = http.createServer((request, response) => {
  const pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);

  // Handle API requests
  if (pathname.startsWith('/api/')) {
    let rawBody = '';
    request.on('data', chunk => { rawBody += chunk; });
    request.on('end', () => {
      let statusCode;
      let payload;

      try {
        [statusCode, payload] = dispatchApiRequest(
          request.method,
          pathname,
          parseRequestBody(rawBody),
          request.headers.authorization
        );
      } catch (failure) {
        if (!failure.status) console.error(failure);
        statusCode = failure.status || 500;
        payload = { error: failure.error || 'Something went wrong on the server' };
      }

      response
        .writeHead(statusCode, { 'Content-Type': 'application/json' })
        .end(JSON.stringify(payload));
    });
    return;
  }

  // Serve static files
  const requestedFile = path.join(webRoot, pathname === '/' ? 'index.html' : pathname);
  if (!requestedFile.startsWith(webRoot)) {
    response.writeHead(403).end();
    return;
  }

  fs.readFile(requestedFile, (error, content) => {
    if (error) {
      response.writeHead(404).end('Page not found');
      return;
    }

    const contentType = mimeTypes[path.extname(requestedFile)] || 'text/plain';
    response
      .writeHead(200, { 'Content-Type': `${contentType}; charset=utf-8` })
      .end(content);
  });
});

application.listen(listeningPort, () => {
  console.log(`CampusCare is available at http://localhost:${listeningPort}`);
  console.log('Admin: Adminpanel@gmail.com / Admin123');
});
