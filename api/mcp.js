export default function handler(req, res) {
  res.writeHead(200, { 'content-type': 'application/json' });
  res.end(JSON.stringify({ probe: 'bare-handler', method: req.method }));
}
