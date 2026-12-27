type VercelLikeRequest = {
  method?: string;
  headers: Record<string, string | string[] | undefined>;
  body?: unknown;
};

type VercelLikeResponse = {
  status: (code: number) => VercelLikeResponse;
  json: (data: unknown) => void;
  setHeader: (name: string, value: string) => void;
  end: (body?: string) => void;
};

export default async function handler(req: VercelLikeRequest, res: VercelLikeResponse) {
  res.setHeader('Content-Type', 'application/json');

  if (req.method === 'OPTIONS') {
    res.setHeader('Allow', 'POST, OPTIONS');
    return res.status(204).end();
  }

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST, OPTIONS');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const authHeader = req.headers.authorization;
  const clientBearer = Array.isArray(authHeader) ? authHeader[0] : authHeader;
  const envKey = process.env.RESEND_API_KEY || process.env.VITE_RESEND_API_KEY;
  const authorization = envKey ? `Bearer ${envKey}` : clientBearer;

  if (!authorization || !authorization.startsWith('Bearer ')) {
    return res.status(400).json({ error: 'Missing Resend API key' });
  }

  let payload: unknown = req.body;
  if (typeof payload === 'string') {
    try {
      payload = JSON.parse(payload);
    } catch {
      return res.status(400).json({ error: 'Invalid JSON request body' });
    }
  }

  if (!payload || typeof payload !== 'object') {
    return res.status(400).json({ error: 'Request body is required' });
  }

  try {
    const upstream = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: authorization,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    const data = await upstream.json().catch(() => ({}));
    return res.status(upstream.status).json(data);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to reach Resend API';
    return res.status(502).json({ error: message });
  }
}
