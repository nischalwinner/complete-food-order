const http = require('http');
const urls = ['/', '/dashboard', '/login', '/restaurants', '/branches', '/staff', '/menu', '/reservations', '/tables'];

function check(url) {
  return new Promise((resolve) => {
    const req = http.request({ hostname: '127.0.0.1', port: 3002, path: url, method: 'GET' }, (res) => {
      let data = '';
      res.on('data', (chunk) => data += chunk);
      res.on('end', () => resolve({ url, status: res.statusCode, body: data.slice(0,200) }));
    });
    req.on('error', (e) => resolve({ url, error: e.message }));
    req.end();
  });
}

(async () => {
  for (const u of urls) {
    const r = await check(u);
    console.log(JSON.stringify(r));
  }
})();
