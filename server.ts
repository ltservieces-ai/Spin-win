import crypto from 'crypto';
import dotenv from 'dotenv';
import express, { NextFunction, Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

const __filename =
  typeof import.meta?.url === 'string' ? fileURLToPath(import.meta.url) : '';
const __dirname = __filename ? path.dirname(__filename) : process.cwd();

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';
const IS_VERCEL = Boolean(
  process.env.VERCEL || process.env.VERCEL_ENV || process.env.NOW_REGION
);

const ADMIN_EMAIL = 'dcmlniget@gmail.com';
const DEFAULT_ADMIN_CREDENTIAL = {
  salt: 'a6e638e56fa203dbbd114a943df1e936',
  hash: '4e78d14f0df46567112dc5e74f1c295b0db6d09ecbf98f0111ff71879da409ae',
};

const DATA_DIR = IS_VERCEL
  ? path.join('/tmp', 'invest-earn-data')
  : path.resolve(__dirname, '.data');
const STORE_PATH = path.join(DATA_DIR, 'store.json');

function resolveSessionSecret(): string {
  if (process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16) {
    return process.env.SESSION_SECRET;
  }
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const secretFile = path.join(DATA_DIR, '.session_secret');
    if (fs.existsSync(secretFile)) {
      const saved = fs.readFileSync(secretFile, 'utf8').trim();
      if (saved.length >= 32) return saved;
    }
    const generated = crypto.randomBytes(32).toString('hex');
    fs.writeFileSync(secretFile, generated, 'utf8');
    return generated;
  } catch {
    return crypto.randomBytes(32).toString('hex');
  }
}

// Server-only secrets & configuration (never exposed to client bundle)
const SESSION_SECRET = resolveSessionSecret();

interface UserRecord {
  name: string;
  email?: string;
  phone: string;
  passwordHash: string;
  passwordSalt: string;
  inviteCode: string;
  referredBy?: string;
  balance: number;
  rechargeBalance: number;
  totalIncome: number;
  freeSpinsLeft: number;
  blocked: boolean;
  createdAt: string;
}

interface ProductRecord {
  id: string;
  name: string;
  category: 'normal' | 'vip';
  price: number;
  dailyIncome: number;
  days: number;
  priceIncreaseAmount: number;
  priceIncreaseDays: number;
  limit: number;
  image: string;
  images: string[];
  description: string;
  views: number;
  purchases: number;
}

interface OrderRecord {
  orderId: string;
  userPhone: string;
  productId: string;
  productName: string;
  amount: number;
  dailyIncome: number;
  days: number;
  payMode: 'upi' | 'ton' | 'wallet';
  utr: string;
  status: 'Pending Verification' | 'Approved' | 'Rejected';
  createdAt: string;
}

interface UserPlanRecord {
  id: string;
  userPhone: string;
  productId: string;
  productName: string;
  purchasePrice: number;
  currentValue: number;
  dailyIncome: number;
  days: number;
  daysClaimed: number;
  priceIncreaseAmount: number;
  priceIncreaseDays: number;
  priceHikeCredited: number;
  lastClaimAt: string | null;
  status: 'Active' | 'Completed';
  createdAt: string;
}

interface WithdrawalRecord {
  id: string;
  userPhone: string;
  amount: number;
  destination: string;
  status: 'Pending' | 'Paid' | 'Rejected';
  createdAt: string;
}

interface AppSettings {
  maintenance: boolean;
  maintenanceMsg: string;
  supportLink: string;
  channelLink: string;
  upiEnabled: boolean;
  upiId: string;
  merchantName: string;
  tonEnabled: boolean;
  tonAddress: string;
  tonRateInr: number;
  imgbbApiKey?: string;
  popup: {
    enabled: boolean;
    title: string;
    minDeposit: number;
    minWithdraw: number;
    level1: number;
    level2: number;
    level3: number;
  };
}

interface StoreState {
  users: Record<string, UserRecord>;
  products: Record<string, ProductRecord>;
  orders: Record<string, OrderRecord>;
  userPlans: Record<string, UserPlanRecord>;
  withdrawals: Record<string, WithdrawalRecord>;
  settings: AppSettings;
  adminCredential?: {
    hash: string;
    salt: string;
  };
}

interface SessionPayload {
  phone: string;
  role: 'user' | 'admin';
  iat: number;
  exp: number;
}

interface AuthenticatedRequest extends Request {
  session?: SessionPayload;
}

const DEFAULT_STORE: StoreState = {
  users: {},
  products: {
    prod_1: {
      id: 'prod_1',
      name: 'Offer Plan - Daily Withdrawal',
      category: 'normal',
      price: 720,
      dailyIncome: 4354,
      days: 2,
      priceIncreaseAmount: 150,
      priceIncreaseDays: 3,
      limit: 10,
      image: '/images/plan_offer_vault_1795839405829.jpg',
      images: [
        '/images/plan_offer_vault_1795839405829.jpg',
        '/images/hero_invest_banner_1795839405374.jpg',
        '/images/plan_daily_card_1795839405147.jpg',
        '/images/plan_vip_chest_1795839405770.jpg',
      ],
      description:
        'High-velocity short-cycle offer plan with daily profit collection, instant wallet withdrawal, and scheduled value appreciation.',
      views: 0,
      purchases: 0,
    },
    prod_2: {
      id: 'prod_2',
      name: 'Product A - Daily Withdrawal',
      category: 'normal',
      price: 285,
      dailyIncome: 245,
      days: 30,
      priceIncreaseAmount: 65,
      priceIncreaseDays: 5,
      limit: 10,
      image: '/images/plan_daily_card_1795839405147.jpg',
      images: [
        '/images/plan_daily_card_1795839405147.jpg',
        '/images/plan_offer_vault_1795839405829.jpg',
        '/images/hero_invest_banner_1795839405374.jpg',
        '/images/brand_emblem_logo_1795839405460.jpg',
      ],
      description:
        'Steady 30-day starter investment asset built for consistent daily returns and progressive market price appreciation.',
      views: 0,
      purchases: 0,
    },
    prod_3: {
      id: 'prod_3',
      name: 'VIP Gold Crown Plan',
      category: 'vip',
      price: 1500,
      dailyIncome: 1100,
      days: 15,
      priceIncreaseAmount: 300,
      priceIncreaseDays: 4,
      limit: 5,
      image: '/images/plan_vip_chest_1795839405770.jpg',
      images: [
        '/images/plan_vip_chest_1795839405770.jpg',
        '/images/plan_offer_vault_1795839405829.jpg',
        '/images/hero_invest_banner_1795839405374.jpg',
        '/images/plan_daily_card_1795839405147.jpg',
      ],
      description:
        'Priority VIP tier offering accelerated daily payouts, maximum price hike bonus, and Level 1–3 referral rewards.',
      views: 0,
      purchases: 0,
    },
  },
  orders: {},
  userPlans: {},
  withdrawals: {},
  settings: {
    maintenance: false,
    maintenanceMsg: 'System upgrade in progress. Please check back shortly.',
    supportLink: 'https://t.me/support',
    channelLink: 'https://t.me/investandearn_channel',
    upiEnabled: true,
    upiId: 'devanshpaykrde@fam',
    merchantName: 'Invest & Earn',
    tonEnabled: true,
    tonAddress: 'UQDOdReNMCzsmA2VWJfkPUlsfDQkEeVpxRWi4CQ7_P1wMErT',
    tonRateInr: 480,
    imgbbApiKey: '',
    popup: {
      enabled: true,
      title: 'Welcome To Invest & Earn',
      minDeposit: 250,
      minWithdraw: 120,
      level1: 40,
      level2: 3,
      level3: 1,
    },
  },
};

function ensureStore(): StoreState {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(STORE_PATH)) {
    fs.writeFileSync(STORE_PATH, JSON.stringify(DEFAULT_STORE, null, 2), 'utf8');
    return structuredClone(DEFAULT_STORE);
  }
  try {
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<StoreState>;
    const rawSettings = (parsed.settings || {}) as Partial<AppSettings>;
    const rawProducts = parsed.products || structuredClone(DEFAULT_STORE.products);
    const normalizedProducts: Record<string, ProductRecord> = {};
    for (const [key, prod] of Object.entries(rawProducts)) {
      const imgs =
        Array.isArray(prod.images) && prod.images.length > 0
          ? prod.images.slice(0, 4)
          : [prod.image];
      normalizedProducts[key] = {
        ...prod,
        image: (prod.image || imgs[0] || '/images/plan_offer_vault_1795839405829.jpg').replace(
          '/src/assets/images/',
          '/images/'
        ),
        images: imgs.map((u) => u.replace('/src/assets/images/', '/images/')),
        description:
          typeof prod.description === 'string' && prod.description.trim()
            ? prod.description
            : 'Verified daily yield investment plan with instant wallet withdrawals and scheduled value appreciation.',
      };
    }
    return {
      users: parsed.users || {},
      products: normalizedProducts,
      orders: parsed.orders || {},
      userPlans: parsed.userPlans || {},
      withdrawals: parsed.withdrawals || {},
      settings: {
        ...DEFAULT_STORE.settings,
        maintenance: rawSettings.maintenance ?? DEFAULT_STORE.settings.maintenance,
        maintenanceMsg: rawSettings.maintenanceMsg ?? DEFAULT_STORE.settings.maintenanceMsg,
        supportLink: rawSettings.supportLink ?? DEFAULT_STORE.settings.supportLink,
        channelLink: rawSettings.channelLink ?? DEFAULT_STORE.settings.channelLink,
        upiEnabled: rawSettings.upiEnabled ?? DEFAULT_STORE.settings.upiEnabled,
        upiId: rawSettings.upiId ?? DEFAULT_STORE.settings.upiId,
        merchantName: rawSettings.merchantName ?? DEFAULT_STORE.settings.merchantName,
        tonEnabled: rawSettings.tonEnabled ?? DEFAULT_STORE.settings.tonEnabled,
        tonAddress: rawSettings.tonAddress ?? DEFAULT_STORE.settings.tonAddress,
        tonRateInr: rawSettings.tonRateInr ?? DEFAULT_STORE.settings.tonRateInr,
        imgbbApiKey: rawSettings.imgbbApiKey ?? DEFAULT_STORE.settings.imgbbApiKey,
        popup: {
          ...DEFAULT_STORE.settings.popup,
          ...(rawSettings.popup || {}),
        },
      },
      adminCredential: parsed.adminCredential,
    };
  } catch {
    return structuredClone(DEFAULT_STORE);
  }
}

let store: StoreState = ensureStore();

function persistStore() {
  const tmpPath = `${STORE_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(store, null, 2), 'utf8');
  fs.renameSync(tmpPath, STORE_PATH);
}

function hashSecret(secret: string, salt?: string): { hash: string; salt: string } {
  const usedSalt = salt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(secret, usedSalt, 32).toString('hex');
  return { hash: derived, salt: usedSalt };
}

function verifySecret(secret: string, expectedHash: string, salt: string): boolean {
  const derived = crypto.scryptSync(secret, salt, 32);
  const expectedBuf = Buffer.from(expectedHash, 'hex');
  if (derived.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(derived, expectedBuf);
}

function signToken(payload: Omit<SessionPayload, 'iat' | 'exp'>): string {
  const fullPayload: SessionPayload = {
    ...payload,
    iat: Date.now(),
    exp: Date.now() + 1000 * 60 * 60 * 24 * 7,
  };
  const encoded = Buffer.from(JSON.stringify(fullPayload)).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyToken(token: string | undefined): SessionPayload | null {
  if (!token || !token.includes('.')) return null;
  const [encoded, sig] = token.split('.');
  if (!encoded || !sig) return null;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as SessionPayload;
    if (!parsed.phone || !parsed.role || parsed.exp < Date.now()) return null;
    return parsed;
  } catch {
    return null;
  }
}

function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const cookies: Record<string, string> = {};
  if (!cookieHeader) return cookies;
  cookieHeader.split(';').forEach((part) => {
    const idx = part.indexOf('=');
    if (idx > 0) {
      const k = part.slice(0, idx).trim();
      const v = part.slice(idx + 1).trim();
      cookies[k] = decodeURIComponent(v);
    }
  });
  return cookies;
}

function sanitizeUser(u: UserRecord) {
  return {
    name: u.name,
    email: u.email || (u.phone.includes('@') ? u.phone : undefined),
    phone: u.phone,
    inviteCode: u.inviteCode,
    balance: u.balance,
    rechargeBalance: u.rechargeBalance,
    totalIncome: u.totalIncome,
    freeSpinsLeft: u.freeSpinsLeft,
    blocked: u.blocked,
    createdAt: u.createdAt,
  };
}

function sanitizePublicSettings(s: AppSettings) {
  return {
    maintenance: s.maintenance,
    maintenanceMsg: s.maintenanceMsg,
    supportLink: s.supportLink,
    channelLink: s.channelLink,
    upiEnabled: s.upiEnabled,
    upiId: s.upiId,
    merchantName: s.merchantName,
    tonEnabled: s.tonEnabled,
    tonAddress: s.tonAddress,
    tonRateInr: s.tonRateInr,
    popup: s.popup,
  };
}

async function resolveImgbbUrlIfNeeded(rawUrl: string): Promise<string> {
  const clean = rawUrl.trim().slice(0, 400);
  let parsed: URL;
  try {
    parsed = new URL(clean);
  } catch {
    throw new Error('Please enter valid ImgBB image URLs (https://i.ibb.co/...), not local paths.');
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new Error('Only http/https image URLs (such as https://i.ibb.co/...) are allowed.');
  }
  // If user pasted an ibb.co share link instead of direct i.ibb.co link, resolve og:image safely
  if (parsed.hostname === 'ibb.co' || parsed.hostname === 'www.ibb.co') {
    try {
      const resp = await fetch(clean, { signal: AbortSignal.timeout(4500) });
      if (resp.ok) {
        const html = await resp.text();
        const match =
          html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["'](https:\/\/i\.ibb\.co\/[^"']+)["']/i) ||
          html.match(/content=["'](https:\/\/i\.ibb\.co\/[^"']+)["'][^>]+property=["']og:image["']/i);
        if (match && match[1]) {
          return match[1].trim();
        }
      }
    } catch {
      // Fall back to user-provided URL if fetch fails
    }
  }
  return clean;
}

function getTeamCounts(phone: string) {
  const users = Object.values(store.users);
  const l1 = users.filter((u) => u.referredBy === phone);
  const l1Phones = new Set(l1.map((u) => u.phone));
  const l2 = users.filter((u) => u.referredBy && l1Phones.has(u.referredBy));
  const l2Phones = new Set(l2.map((u) => u.phone));
  const l3 = users.filter((u) => u.referredBy && l2Phones.has(u.referredBy));
  return {
    level1: l1.length,
    level2: l2.length,
    level3: l3.length,
    total: l1.length + l2.length + l3.length,
  };
}

function normalizePhone(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) return digits.slice(2);
  if (digits.length === 10) return digits;
  return '';
}

function normalizeEmail(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim().toLowerCase();
  if (trimmed.length < 5 || trimmed.length > 120) return '';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) return '';
  return trimmed;
}

function normalizeLoginIdentifier(raw: unknown): string {
  const email = normalizeEmail(raw);
  if (email) return email;
  const phone = normalizePhone(raw);
  if (phone) return phone;
  return '';
}

function setSessionCookie(res: Response, token: string) {
  const cookieParts = [
    `ie_session=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'Secure',
    'SameSite=None',
    'Partitioned',
    `Max-Age=${60 * 60 * 24 * 7}`,
  ];
  res.setHeader('Set-Cookie', cookieParts.join('; '));
}

function clearSessionCookie(res: Response) {
  res.setHeader(
    'Set-Cookie',
    'ie_session=; Path=/; HttpOnly; Secure; SameSite=None; Partitioned; Max-Age=0'
  );
}

function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  let token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : undefined;
  let usingCookie = false;
  if (!token) {
    const cookies = parseCookies(req.headers.cookie);
    token = cookies['ie_session'];
    usingCookie = Boolean(token);
  }
  if (usingCookie && ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
    const origin = req.headers.origin;
    const host = (req.headers['x-forwarded-host'] || req.headers.host || '') as string;
    const hasCustomHeader = req.headers['x-requested-with'] === 'InvestAndEarn';
    const originMatches =
      origin &&
      host &&
      (() => {
        try {
          return new URL(origin).host === host;
        } catch {
          return false;
        }
      })();
    if (!originMatches && !hasCustomHeader) {
      res.status(403).json({ error: 'Cross-origin mutation blocked' });
      return;
    }
  }
  const session = verifyToken(token);
  if (!session) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const user = store.users[session.phone];
  if (session.role === 'user' && (!user || user.blocked)) {
    res.status(403).json({ error: user?.blocked ? 'Account suspended' : 'User not found' });
    return;
  }
  req.session = session;
  next();
}

function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  requireAuth(req, res, () => {
    if (req.session?.role !== 'admin') {
      res.status(403).json({ error: 'Admin access denied' });
      return;
    }
    next();
  });
}

// Lower wheel prize segments (8 segments)
const WHEEL_SEGMENTS = [5, 10, 15, 20, 25, 50, 10, 100];
const WHEEL_WEIGHTS = [24, 24, 16, 14, 10, 6, 5, 1];

function pickWeightedWheelIndex(): number {
  const roll = crypto.randomInt(0, 100);
  let cumulative = 0;
  for (let i = 0; i < WHEEL_WEIGHTS.length; i++) {
    cumulative += WHEEL_WEIGHTS[i];
    if (roll < cumulative) return i;
  }
  return 0;
}

function activatePlanForUser(user: UserRecord, prod: ProductRecord) {
  const planId = `PLAN_${Date.now()}_${crypto.randomInt(100, 999)}`;
  const userPlan: UserPlanRecord = {
    id: planId,
    userPhone: user.phone,
    productId: prod.id,
    productName: prod.name,
    purchasePrice: prod.price,
    currentValue: prod.price,
    dailyIncome: prod.dailyIncome,
    days: prod.days,
    daysClaimed: 0,
    priceIncreaseAmount: prod.priceIncreaseAmount || 0,
    priceIncreaseDays: prod.priceIncreaseDays || 0,
    priceHikeCredited: 0,
    lastClaimAt: null,
    status: 'Active',
    createdAt: new Date().toISOString(),
  };
  store.userPlans[planId] = userPlan;
  prod.purchases = (prod.purchases || 0) + 1;

  // Referral commissions
  if (user.referredBy && store.users[user.referredBy]) {
    const l1User = store.users[user.referredBy];
    const l1Comm = Math.round((prod.price * store.settings.popup.level1) / 100);
    l1User.balance += l1Comm;
    l1User.totalIncome += l1Comm;
    if (l1User.referredBy && store.users[l1User.referredBy]) {
      const l2User = store.users[l1User.referredBy];
      const l2Comm = Math.round((prod.price * store.settings.popup.level2) / 100);
      l2User.balance += l2Comm;
      l2User.totalIncome += l2Comm;
      if (l2User.referredBy && store.users[l2User.referredBy]) {
        const l3User = store.users[l2User.referredBy];
        const l3Comm = Math.round((prod.price * store.settings.popup.level3) / 100);
        l3User.balance += l3Comm;
        l3User.totalIncome += l3Comm;
      }
    }
  }
  return userPlan;
}

export async function createApp(options?: { apiOnly?: boolean }) {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(express.json({ limit: '4mb' }));

  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('X-DNS-Prefetch-Control', 'off');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    if (req.path.endsWith('.map') || req.path.startsWith('/.data')) {
      res.status(404).end();
      return;
    }
    next();
  });

  app.get('/api/bootstrap', (_req, res) => {
    res.json({
      settings: sanitizePublicSettings(store.settings),
      products: Object.values(store.products),
      wheelSegments: WHEEL_SEGMENTS,
    });
  });

  // Auth: Register (Email + Password)
  app.post('/api/auth/register', (req, res) => {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim().slice(0, 50) : '';
    const email = normalizeEmail(req.body?.email);
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const inviteCode = typeof req.body?.inviteCode === 'string' ? req.body.inviteCode.trim().slice(0, 32) : '162353';

    if (!name) {
      res.status(400).json({ error: 'Please enter your name' });
      return;
    }
    if (!email) {
      res.status(400).json({ error: 'Enter a valid email address' });
      return;
    }
    if (password.length < 6) {
      res.status(400).json({ error: 'Password must be at least 6 characters' });
      return;
    }

    if (email === ADMIN_EMAIL) {
      res.status(403).json({ error: 'Use Login for administrator access' });
      return;
    }

    if (store.users[email]) {
      res.status(409).json({ error: 'Email already registered. Please login.' });
      return;
    }

    const { hash, salt } = hashSecret(password);
    const referrer = Object.values(store.users).find(
      (u) =>
        u.email === inviteCode.toLowerCase() ||
        u.phone === inviteCode ||
        u.inviteCode === inviteCode
    );

    const newInviteCode = crypto.randomInt(100000, 1000000).toString();
    const newUser: UserRecord = {
      name,
      email,
      phone: email,
      passwordHash: hash,
      passwordSalt: salt,
      inviteCode: newInviteCode,
      referredBy: referrer?.phone,
      balance: 0,
      rechargeBalance: 0,
      totalIncome: 0,
      freeSpinsLeft: 3,
      blocked: false,
      createdAt: new Date().toISOString(),
    };

    store.users[email] = newUser;
    persistStore();

    const token = signToken({ phone: email, role: 'user' });
    setSessionCookie(res, token);

    res.json({
      token,
      role: 'user',
      user: sanitizeUser(newUser),
      team: getTeamCounts(email),
    });
  });

  // Auth: Login (Email + Password, or Admin Phone + Password)
  app.post('/api/auth/login', (req, res) => {
    const rawIdentifier = req.body?.identifier ?? req.body?.email ?? req.body?.phone;
    const id = normalizeLoginIdentifier(rawIdentifier);
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!id || !password) {
      res.status(400).json({ error: 'Email and password are required' });
      return;
    }

    if (id === ADMIN_EMAIL) {
      const cred = store.adminCredential || DEFAULT_ADMIN_CREDENTIAL;
      if (!verifySecret(password, cred.hash, cred.salt)) {
        res.status(401).json({ error: 'Invalid admin credentials' });
        return;
      }

      if (!store.users[id]) {
        const { hash, salt } = hashSecret(password);
        store.users[id] = {
          name: 'Administrator',
          email: id,
          phone: id,
          passwordHash: hash,
          passwordSalt: salt,
          inviteCode: 'ADMIN1',
          balance: 0,
          rechargeBalance: 0,
          totalIncome: 0,
          freeSpinsLeft: 3,
          blocked: false,
          createdAt: new Date().toISOString(),
        };
      }
      persistStore();

      const token = signToken({ phone: id, role: 'admin' });
      setSessionCookie(res, token);
      res.json({
        token,
        role: 'admin',
        user: sanitizeUser(store.users[id]),
        team: getTeamCounts(id),
      });
      return;
    }

    const user = store.users[id];
    if (!user) {
      res.status(404).json({ error: 'Account not found. Please register first.' });
      return;
    }
    if (user.blocked) {
      res.status(403).json({ error: 'Your account has been suspended by admin.' });
      return;
    }
    if (!verifySecret(password, user.passwordHash, user.passwordSalt)) {
      res.status(401).json({ error: 'Incorrect password' });
      return;
    }

    const token = signToken({ phone: id, role: 'user' });
    setSessionCookie(res, token);

    res.json({
      token,
      role: 'user',
      user: sanitizeUser(user),
      team: getTeamCounts(id),
    });
  });

  app.post('/api/auth/logout', (_req, res) => {
    clearSessionCookie(res);
    res.json({ ok: true });
  });

  app.get('/api/me', requireAuth, (req: AuthenticatedRequest, res) => {
    const phone = req.session!.phone;
    const user = store.users[phone];
    const userOrders = Object.values(store.orders)
      .filter((o) => o.userPhone === phone)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const userPlans = Object.values(store.userPlans)
      .filter((p) => p.userPhone === phone)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const userWithdrawals = Object.values(store.withdrawals)
      .filter((w) => w.userPhone === phone)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    res.json({
      role: req.session!.role,
      user: user ? sanitizeUser(user) : null,
      orders: userOrders,
      plans: userPlans,
      withdrawals: userWithdrawals,
      team: getTeamCounts(phone),
    });
  });

  app.post('/api/products/:id/view', (req, res) => {
    const id = req.params.id;
    if (store.products[id]) {
      store.products[id].views = (store.products[id].views || 0) + 1;
      persistStore();
    }
    res.json({ ok: true });
  });

  // Spin Wheel (3 free spins, then ₹20 per spin)
  app.post('/api/wheel/spin', requireAuth, (req: AuthenticatedRequest, res) => {
    const phone = req.session!.phone;
    const user = store.users[phone];
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    let usedFreeSpin = false;
    if (user.freeSpinsLeft > 0) {
      user.freeSpinsLeft -= 1;
      usedFreeSpin = true;
    } else if (user.balance >= 20) {
      user.balance -= 20;
    } else {
      res.status(400).json({
        error: 'Insufficient balance. ₹20 per spin required after 3 free spins.',
        code: 'INSUFFICIENT_BALANCE',
      });
      return;
    }

    const segmentIndex = pickWeightedWheelIndex();
    const prize = WHEEL_SEGMENTS[segmentIndex];
    user.balance += prize;
    user.totalIncome += prize;
    persistStore();

    res.json({
      segmentIndex,
      prize,
      usedFreeSpin,
      cost: usedFreeSpin ? 0 : 20,
      user: sanitizeUser(user),
    });
  });

  // Purchase Plan Instantly using Wallet Balance
  app.post('/api/plans/buy-wallet', requireAuth, (req: AuthenticatedRequest, res) => {
    const phone = req.session!.phone;
    const user = store.users[phone];
    const productId = typeof req.body?.productId === 'string' ? req.body.productId : '';
    const prod = store.products[productId];

    if (!user || !prod) {
      res.status(404).json({ error: 'Plan or user not found' });
      return;
    }
    if (user.balance < prod.price) {
      res.status(400).json({ error: 'Insufficient wallet balance. Recharge or pay via UPI/TON.' });
      return;
    }

    user.balance -= prod.price;
    const orderId = `ORD_${Date.now()}_${crypto.randomInt(100, 999)}`;
    store.orders[orderId] = {
      orderId,
      userPhone: phone,
      productId: prod.id,
      productName: prod.name,
      amount: prod.price,
      dailyIncome: prod.dailyIncome,
      days: prod.days,
      payMode: 'wallet',
      utr: 'WALLET_INSTANT',
      status: 'Approved',
      createdAt: new Date().toISOString(),
    };
    const plan = activatePlanForUser(user, prod);
    persistStore();

    res.json({ plan, user: sanitizeUser(user) });
  });

  // Claim daily return / price-hike profit from active plan into withdrawable wallet
  app.post('/api/plans/:planId/claim', requireAuth, (req: AuthenticatedRequest, res) => {
    const phone = req.session!.phone;
    const user = store.users[phone];
    const plan = store.userPlans[String(req.params.planId)];

    if (!user || !plan || plan.userPhone !== phone) {
      res.status(404).json({ error: 'Plan not found' });
      return;
    }
    if (plan.status === 'Completed' || plan.daysClaimed >= plan.days) {
      res.status(400).json({ error: 'Plan cycle already completed' });
      return;
    }

    // Credit 1 cycle daily income + proportional price hike appreciation
    const hikeBonus =
      plan.priceHikeCredited === 0 && plan.currentValue > plan.purchasePrice
        ? plan.currentValue - plan.purchasePrice
        : 0;
    const payout = plan.dailyIncome + hikeBonus;

    plan.daysClaimed += 1;
    plan.priceHikeCredited += hikeBonus;
    plan.lastClaimAt = new Date().toISOString();
    if (plan.daysClaimed >= plan.days) {
      plan.status = 'Completed';
    }

    user.balance += payout;
    user.totalIncome += payout;
    persistStore();

    res.json({ payout, hikeBonus, plan, user: sanitizeUser(user) });
  });

  // Create Payment Order (Plan or Recharge via UPI / TON)
  app.post('/api/orders', requireAuth, (req: AuthenticatedRequest, res) => {
    const phone = req.session!.phone;
    const productId = typeof req.body?.productId === 'string' ? req.body.productId : '';
    const payMode = req.body?.payMode === 'ton' ? 'ton' : 'upi';
    const utr = typeof req.body?.utr === 'string' ? req.body.utr.trim() : '';
    const rawAmount = Number(req.body?.amount);

    if (!utr || utr.length < 6 || utr.length > 80) {
      res.status(400).json({ error: 'Enter a valid UTR or Transaction Hash (min 6 characters)' });
      return;
    }

    let productName = 'Wallet Recharge';
    let amount = rawAmount;
    let dailyIncome = 0;
    let days = 0;

    if (productId !== 'wallet_recharge') {
      const prod = store.products[productId];
      if (!prod) {
        res.status(404).json({ error: 'Selected plan does not exist' });
        return;
      }
      productName = prod.name;
      amount = prod.price;
      dailyIncome = prod.dailyIncome;
      days = prod.days;
    } else {
      if (!Number.isFinite(amount) || amount < store.settings.popup.minDeposit) {
        res.status(400).json({
          error: `Minimum deposit is ₹${store.settings.popup.minDeposit}`,
        });
        return;
      }
    }

    const orderId = `ORD_${Date.now()}_${crypto.randomInt(100, 999)}`;
    const order: OrderRecord = {
      orderId,
      userPhone: phone,
      productId,
      productName,
      amount,
      dailyIncome,
      days,
      payMode,
      utr,
      status: 'Pending Verification',
      createdAt: new Date().toISOString(),
    };

    store.orders[orderId] = order;
    persistStore();

    res.json({ order });
  });

  // Withdrawal Request
  app.post('/api/withdraw', requireAuth, (req: AuthenticatedRequest, res) => {
    const phone = req.session!.phone;
    const user = store.users[phone];
    const amount = Number(req.body?.amount);
    const destination = typeof req.body?.destination === 'string' ? req.body.destination.trim() : '';

    const minWithdraw = store.settings.popup.minWithdraw || 120;
    if (!Number.isFinite(amount) || amount < minWithdraw) {
      res.status(400).json({ error: `Minimum withdrawal is ₹${minWithdraw}` });
      return;
    }
    if (!user || user.balance < amount) {
      res.status(400).json({ error: 'Insufficient wallet balance' });
      return;
    }
    if (!destination || destination.length < 5 || destination.length > 100) {
      res.status(400).json({ error: 'Enter a valid UPI ID or TON address' });
      return;
    }

    user.balance -= amount;
    const id = `WD_${Date.now()}_${crypto.randomInt(100, 999)}`;
    const withdrawal: WithdrawalRecord = {
      id,
      userPhone: phone,
      amount,
      destination,
      status: 'Pending',
      createdAt: new Date().toISOString(),
    };
    store.withdrawals[id] = withdrawal;
    persistStore();

    res.json({ withdrawal, user: sanitizeUser(user) });
  });

  // ================= ADMIN ROUTES =================
  app.get('/api/admin/overview', requireAdmin, (_req, res) => {
    res.json({
      users: Object.values(store.users).map(sanitizeUser),
      products: Object.values(store.products),
      orders: Object.values(store.orders).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      withdrawals: Object.values(store.withdrawals).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      settings: {
        ...sanitizePublicSettings(store.settings),
        imgbbApiKey: store.settings.imgbbApiKey || '',
      },
    });
  });

  app.post('/api/admin/upload-imgbb', requireAdmin, async (req, res) => {
    const apiKey =
      typeof req.body?.apiKey === 'string' && req.body.apiKey.trim()
        ? req.body.apiKey.trim().slice(0, 120)
        : (store.settings.imgbbApiKey || '').trim();
    const rawBase64 = typeof req.body?.imageBase64 === 'string' ? req.body.imageBase64.trim() : '';

    if (!apiKey) {
      res.status(400).json({ error: 'Enter your ImgBB API Key first, or paste direct https://i.ibb.co/... URLs.' });
      return;
    }
    if (!rawBase64) {
      res.status(400).json({ error: 'Image data is required' });
      return;
    }

    const cleanedBase64 = rawBase64.replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, '');
    if (cleanedBase64.length > 4_000_000) {
      res.status(400).json({ error: 'Image is too large. Please choose a smaller image.' });
      return;
    }

    if (typeof req.body?.apiKey === 'string' && req.body.apiKey.trim()) {
      store.settings.imgbbApiKey = apiKey;
      persistStore();
    }

    try {
      const form = new URLSearchParams();
      form.set('key', apiKey);
      form.set('image', cleanedBase64);
      const imgbbRes = await fetch('https://api.imgbb.com/1/upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: form.toString(),
        signal: AbortSignal.timeout(15000),
      });
      const imgbbJson = (await imgbbRes.json()) as {
        success?: boolean;
        data?: { url?: string; display_url?: string };
        error?: { message?: string };
      };
      if (!imgbbRes.ok || !imgbbJson?.success || !(imgbbJson.data?.url || imgbbJson.data?.display_url)) {
        res.status(400).json({
          error: imgbbJson?.error?.message || 'ImgBB upload failed. Verify your ImgBB API key.',
        });
        return;
      }
      res.json({ url: imgbbJson.data.url || imgbbJson.data.display_url });
    } catch {
      res.status(502).json({ error: 'Could not reach ImgBB upload service. Try pasting an ImgBB URL directly.' });
    }
  });

  app.post('/api/admin/users/:phone/adjust', requireAdmin, (req, res) => {
    const userId = normalizeLoginIdentifier(decodeURIComponent(String(req.params.phone || '')));
    const user = store.users[userId];
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    const deltaBalance = Number(req.body?.deltaBalance || 0);
    const deltaSpins = Number(req.body?.deltaSpins || 0);
    if (Number.isFinite(deltaBalance)) {
      user.balance = Math.max(0, user.balance + deltaBalance);
    }
    if (Number.isFinite(deltaSpins)) {
      user.freeSpinsLeft = Math.max(0, user.freeSpinsLeft + deltaSpins);
    }
    persistStore();
    res.json({ user: sanitizeUser(user) });
  });

  app.post('/api/admin/users/:phone/block', requireAdmin, (req, res) => {
    const userId = normalizeLoginIdentifier(decodeURIComponent(String(req.params.phone || '')));
    const user = store.users[userId];
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    user.blocked = Boolean(req.body?.blocked);
    persistStore();
    res.json({ user: sanitizeUser(user) });
  });

  app.post('/api/admin/products', requireAdmin, async (req, res) => {
    const id =
      typeof req.body?.id === 'string' && req.body.id.trim()
        ? req.body.id.trim()
        : `prod_${Date.now()}`;
    const existing = store.products[id];
    const rawInputs: string[] = Array.isArray(req.body?.images)
      ? req.body.images
          .filter((item: unknown): item is string => typeof item === 'string')
          .map((item: string) => item.trim().slice(0, 400))
          .filter(Boolean)
          .slice(0, 4)
      : [];
    if (
      rawInputs.length === 0 &&
      typeof req.body?.image === 'string' &&
      req.body.image.trim()
    ) {
      rawInputs.push(req.body.image.trim().slice(0, 400));
    }

    if (rawInputs.length === 0) {
      res.status(400).json({ error: 'Please add at least 1 ImgBB image URL (https://i.ibb.co/...).' });
      return;
    }

    let resolvedImages: string[];
    try {
      resolvedImages = await Promise.all(rawInputs.map((u: string) => resolveImgbbUrlIfNeeded(u)));
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Invalid product image URL.',
      });
      return;
    }

    const primaryImg = resolvedImages[0];

    const prod: ProductRecord = {
      id,
      name: String(req.body?.name || 'New Plan').trim().slice(0, 80),
      category: req.body?.category === 'vip' ? 'vip' : 'normal',
      price: Math.max(1, Number(req.body?.price) || 100),
      dailyIncome: Math.max(0, Number(req.body?.dailyIncome) || 0),
      days: Math.max(1, Number(req.body?.days) || 1),
      priceIncreaseAmount: Math.max(0, Number(req.body?.priceIncreaseAmount) || 0),
      priceIncreaseDays: Math.max(0, Number(req.body?.priceIncreaseDays) || 0),
      limit: Math.max(1, Number(req.body?.limit) || 10),
      image: primaryImg,
      images: resolvedImages,
      description:
        typeof req.body?.description === 'string' && req.body.description.trim()
          ? req.body.description.trim().slice(0, 600)
          : 'Verified daily yield investment plan with instant wallet withdrawals and scheduled value appreciation.',
      views: existing?.views || 0,
      purchases: existing?.purchases || 0,
    };
    store.products[id] = prod;
    persistStore();
    res.json({ product: prod });
  });

  // Trigger Price Hike on a product -> raises price & credits appreciation to holders' wallets
  app.post('/api/admin/products/:id/hike', requireAdmin, (req, res) => {
    const id = String(req.params.id);
    const prod = store.products[id];
    if (!prod) {
      res.status(404).json({ error: 'Product not found' });
      return;
    }
    const hikeAmt = Math.max(1, Number(req.body?.amount || prod.priceIncreaseAmount || 50));
    prod.price += hikeAmt;

    let holdersCredited = 0;
    Object.values(store.userPlans).forEach((plan) => {
      if (plan.productId === id && plan.status === 'Active') {
        plan.currentValue += hikeAmt;
        plan.priceHikeCredited += hikeAmt;
        const holder = store.users[plan.userPhone];
        if (holder) {
          holder.balance += hikeAmt;
          holder.totalIncome += hikeAmt;
          holdersCredited += 1;
        }
      }
    });
    persistStore();
    res.json({ product: prod, hikeAmt, holdersCredited });
  });

  app.delete('/api/admin/products/:id', requireAdmin, (req, res) => {
    const id = String(req.params.id);
    if (!store.products[id]) {
      res.status(404).json({ error: 'Product not found' });
      return;
    }
    delete store.products[id];
    persistStore();
    res.json({ ok: true });
  });

  app.post('/api/admin/orders/:orderId/action', requireAdmin, (req, res) => {
    const orderId = String(req.params.orderId);
    const action = req.body?.action === 'reject' ? 'reject' : 'approve';
    const order = store.orders[orderId];
    if (!order) {
      res.status(404).json({ error: 'Order not found' });
      return;
    }
    if (order.status !== 'Pending Verification') {
      res.status(400).json({ error: 'Order already processed' });
      return;
    }
    if (action === 'reject') {
      order.status = 'Rejected';
      persistStore();
      res.json({ order });
      return;
    }

    order.status = 'Approved';
    const user = store.users[order.userPhone];
    if (user) {
      if (order.productId === 'wallet_recharge') {
        user.balance += order.amount;
        user.rechargeBalance += order.amount;
      } else {
        const prod = store.products[order.productId];
        if (prod) {
          activatePlanForUser(user, prod);
        }
      }
    }
    persistStore();
    res.json({ order });
  });

  app.post('/api/admin/withdrawals/:id/action', requireAdmin, (req, res) => {
    const id = String(req.params.id);
    const action = req.body?.action === 'reject' ? 'reject' : 'approve';
    const wd = store.withdrawals[id];
    if (!wd) {
      res.status(404).json({ error: 'Withdrawal not found' });
      return;
    }
    if (wd.status !== 'Pending') {
      res.status(400).json({ error: 'Withdrawal already processed' });
      return;
    }
    if (action === 'reject') {
      wd.status = 'Rejected';
      if (store.users[wd.userPhone]) {
        store.users[wd.userPhone].balance += wd.amount;
      }
    } else {
      wd.status = 'Paid';
    }
    persistStore();
    res.json({ withdrawal: wd });
  });

  app.put('/api/admin/settings', requireAdmin, (req, res) => {
    const body = req.body || {};
    store.settings = {
      ...store.settings,
      maintenance: typeof body.maintenance === 'boolean' ? body.maintenance : store.settings.maintenance,
      maintenanceMsg:
        typeof body.maintenanceMsg === 'string'
          ? body.maintenanceMsg.slice(0, 300)
          : store.settings.maintenanceMsg,
      supportLink: (() => {
        if (typeof body.supportLink !== 'string') return store.settings.supportLink;
        const v = body.supportLink.trim().slice(0, 200);
        try {
          const u = new URL(v);
          return u.protocol === 'http:' || u.protocol === 'https:' ? v : store.settings.supportLink;
        } catch {
          return store.settings.supportLink;
        }
      })(),
      channelLink: (() => {
        if (typeof body.channelLink !== 'string') return store.settings.channelLink;
        const v = body.channelLink.trim().slice(0, 200);
        try {
          const u = new URL(v);
          return u.protocol === 'http:' || u.protocol === 'https:' ? v : store.settings.channelLink;
        } catch {
          return store.settings.channelLink;
        }
      })(),
      upiEnabled: typeof body.upiEnabled === 'boolean' ? body.upiEnabled : store.settings.upiEnabled,
      upiId: typeof body.upiId === 'string' ? body.upiId.trim().slice(0, 100) : store.settings.upiId,
      merchantName:
        typeof body.merchantName === 'string'
          ? body.merchantName.trim().slice(0, 80)
          : store.settings.merchantName,
      tonEnabled: typeof body.tonEnabled === 'boolean' ? body.tonEnabled : store.settings.tonEnabled,
      tonAddress:
        typeof body.tonAddress === 'string'
          ? body.tonAddress.trim().slice(0, 120)
          : store.settings.tonAddress,
      tonRateInr:
        Number.isFinite(Number(body.tonRateInr)) && Number(body.tonRateInr) > 0
          ? Number(body.tonRateInr)
          : store.settings.tonRateInr,
      imgbbApiKey:
        typeof body.imgbbApiKey === 'string'
          ? body.imgbbApiKey.trim().slice(0, 120)
          : store.settings.imgbbApiKey,
      popup: {
        ...store.settings.popup,
        ...(body.popup || {}),
      },
    };
    persistStore();
    res.json({
      settings: sanitizePublicSettings(store.settings),
    });
  });

  if (!options?.apiOnly) {
    if (!IS_PROD) {
      const { createServer: createViteServer } = await import('vite');
      const vite = await createViteServer({
        server: { middlewareMode: true },
        appType: 'spa',
      });
      app.use(vite.middlewares);
    } else {
      const distDir = path.resolve(__dirname, 'dist');
      app.use(express.static(distDir, { dotfiles: 'deny' }));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  return app;
}

const isDirectExecution =
  !IS_VERCEL &&
  Boolean(
    process.argv[1] &&
      (path.basename(process.argv[1]) === 'server.ts' ||
        path.basename(process.argv[1]) === 'server.js')
  );

if (isDirectExecution) {
  createApp().then((app) => {
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`Invest & Earn server listening on port ${PORT}`);
    });
  });
}
