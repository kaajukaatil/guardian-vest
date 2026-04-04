import type { VercelRequest, VercelResponse } from '@vercel/node';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  // Extract the path after /api/alpaca
  const alpacaPath = (req.url || '').replace(/^\/api\/alpaca/, '') || '/v2/account';

  const targetUrl = `https://paper-api.alpaca.markets${alpacaPath}`;

  try {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };

    // Forward Alpaca auth headers
    if (req.headers['apca-api-key-id']) {
      headers['APCA-API-KEY-ID'] = req.headers['apca-api-key-id'] as string;
    }
    if (req.headers['apca-api-secret-key']) {
      headers['APCA-API-SECRET-KEY'] = req.headers['apca-api-secret-key'] as string;
    }

    const fetchOptions: RequestInit = {
      method: req.method || 'GET',
      headers,
    };

    if (req.method === 'POST' || req.method === 'PUT' || req.method === 'PATCH') {
      fetchOptions.body = JSON.stringify(req.body);
    }

    const response = await fetch(targetUrl, fetchOptions);
    const data = await response.text();

    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, APCA-API-KEY-ID, APCA-API-SECRET-KEY');

    if (req.method === 'OPTIONS') {
      return res.status(200).end();
    }

    res.status(response.status);
    try {
      res.json(JSON.parse(data));
    } catch {
      res.send(data);
    }
  } catch (err) {
    res.status(500).json({ error: 'Proxy error', details: String(err) });
  }
}
