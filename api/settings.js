// /api/settings.js - per-user appearance (theme code). The user id always comes from the JWT.
//   GET   -> { success, theme_code }
//   PATCH -> body { theme_code: "3-12-14" }   (POST is accepted too)
// theme_code = "homeDesign-version-historyDesign"
//   home design 1..15 | version 10 Auto, 11 Day, 12 Night, 13 Ocean, 14 Sunset | history design 10..19
import { neon } from '@neondatabase/serverless';
import jwt from 'jsonwebtoken';

const sql = neon(process.env.DATABASE_URL);
const JWT_SECRET = process.env.JWT_SECRET;
const DEFAULT_THEME = '1-10-10';

function authenticateToken(req) {
  const authHeader = req.headers.authorization;
  if (!authHeader) return null;
  const token = authHeader.split(' ')[1];
  if (!token) return null;
  try { return jwt.verify(token, JWT_SECRET); } catch (e) { return null; }
}

function validTheme(code) {
  if (typeof code !== 'string') return false;
  const m = /^(\d{1,2})-(\d{2})-(\d{2})$/.exec(code);
  if (!m) return false;
  const h = Number(m[1]), v = Number(m[2]), s = Number(m[3]);
  return h >= 1 && h <= 15 && v >= 10 && v <= 14 && s >= 10 && s <= 19;
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Credentials', true);
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,POST');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(200).end();

  const user = authenticateToken(req);
  if (!user) return res.status(401).json({ success: false, message: 'Unauthorized' });
  const userId = user.userId;

  if (req.method === 'GET') {
    try {
      const rows = await sql`SELECT theme_code FROM users WHERE id = ${userId}`;
      const code = rows[0] && validTheme(rows[0].theme_code) ? rows[0].theme_code : DEFAULT_THEME;
      return res.json({ success: true, theme_code: code });
    } catch (e) {
      console.error('Get settings error:', e);
      return res.status(500).json({ success: false, message: 'Database error' });
    }
  }

  if (req.method === 'PATCH' || req.method === 'POST') {
    const code = req.body && req.body.theme_code;
    if (!validTheme(code)) return res.status(400).json({ success: false, message: 'Invalid theme_code' });
    try {
      await sql`UPDATE users SET theme_code = ${code} WHERE id = ${userId}`;
      return res.json({ success: true, theme_code: code });
    } catch (e) {
      console.error('Save settings error:', e);
      return res.status(500).json({ success: false, message: 'Database error' });
    }
  }

  return res.status(405).json({ success: false, message: 'Method not allowed' });
}
