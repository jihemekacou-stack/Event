import { sbGet, sbInsert, sbUpsert, sbPatch } from './supabase';
import { colorVariants } from './utils';

export const ADMIN_PW = 'admin123';
export const WHATSAPP = '2250100640854';
export const SWATCHES_DATA = [
  {n:'Or',c:'#B8862A'},{n:'Violet',c:'#7C3AED'},{n:'Rouge',c:'#DC2626'},
  {n:'Bleu',c:'#2563EB'},{n:'Émeraude',c:'#059669'},{n:'Rose',c:'#DB2777'},
  {n:'Ambre',c:'#D97706'},{n:'Indigo',c:'#4338CA'},{n:'Ardoise',c:'#475569'},
  {n:'Bronze',c:'#92400E'}
];

export const DEFAULT_CFG = {
  title: 'Nuit Prestige Abidjan 2025',
  date: 'Samedi 10 Mai 2025',
  time: 'À partir de 21h00',
  lieu: 'Sofitel Abidjan, Plateau',
  desc: "Une soirée d'exception au Sofitel Abidjan.",
  price: 2000,
  capacity: 80,
  eventDt: '',
  affiche: '',
  logo: '',
  color: '#B8862A',
  colorLight: '',
  colorPale: ''
};

export const SQL_SCHEMA = `-- ① Table configuration
CREATE TABLE IF NOT EXISTS ev_config (
  id          INTEGER PRIMARY KEY DEFAULT 1,
  title       TEXT DEFAULT 'Nuit Prestige Abidjan 2025',
  event_date  TEXT DEFAULT 'Samedi 10 Mai 2025',
  event_time  TEXT DEFAULT 'À partir de 21h00',
  lieu        TEXT DEFAULT 'Sofitel Abidjan, Plateau',
  description TEXT DEFAULT '',
  price       INTEGER DEFAULT 2000,
  capacity    INTEGER DEFAULT 80,
  event_dt    TEXT DEFAULT '',
  affiche     TEXT DEFAULT '',
  logo        TEXT DEFAULT '',
  color       TEXT DEFAULT '#B8862A',
  color_light TEXT DEFAULT '#D4A843',
  color_pale  TEXT DEFAULT '#F5ECD7'
);
INSERT INTO ev_config (id) VALUES (1)
ON CONFLICT (id) DO NOTHING;

-- ② Table réservations
CREATE TABLE IF NOT EXISTS ev_reservations (
  id         TEXT PRIMARY KEY,
  name       TEXT NOT NULL,
  phone      TEXT NOT NULL,
  email      TEXT DEFAULT '',
  places     INTEGER NOT NULL DEFAULT 1,
  amount     INTEGER NOT NULL DEFAULT 0,
  status     TEXT NOT NULL DEFAULT 'pending',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ③ Activer RLS + politiques
ALTER TABLE ev_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE ev_reservations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public_config" ON ev_config
  FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "public_reservations" ON ev_reservations
  FOR ALL USING (true) WITH CHECK (true);`;

export async function getCfg() {
  try {
    const data = await sbGet('ev_config', '?id=eq.1&select=*');
    if (!data || !data[0]) return DEFAULT_CFG;
    const d = data[0];
    return {
      title: d.title || DEFAULT_CFG.title, date: d.event_date || DEFAULT_CFG.date,
      time: d.event_time || DEFAULT_CFG.time, lieu: d.lieu || DEFAULT_CFG.lieu,
      desc: d.description || DEFAULT_CFG.desc, price: d.price || DEFAULT_CFG.price,
      capacity: d.capacity || DEFAULT_CFG.capacity, eventDt: d.event_dt || '',
      affiche: d.affiche || '', logo: d.logo || '', color: d.color || DEFAULT_CFG.color,
      colorLight: d.color_light || '', colorPale: d.color_pale || ''
    };
  } catch (e) {
    return DEFAULT_CFG;
  }
}

export async function saveCfgDb(cfg: any) {
  const { light, pale } = colorVariants(cfg.color);
  await sbUpsert('ev_config', {
    id: 1, title: cfg.title, event_date: cfg.date, event_time: cfg.time,
    lieu: cfg.lieu, description: cfg.desc, price: cfg.price, capacity: cfg.capacity,
    event_dt: cfg.eventDt || '', affiche: cfg.affiche || '', logo: cfg.logo || '',
    color: cfg.color, color_light: light, color_pale: pale
  });
  return { ...cfg, colorLight: light, colorPale: pale };
}

export async function getRes() {
  try {
    const data = await sbGet('ev_reservations', '?select=*&order=created_at.desc');
    return (data || []).map((r: any) => ({
      id: r.id, name: r.name, phone: r.phone, email: r.email,
      places: r.places, amount: r.amount, status: r.status, createdAt: r.created_at
    }));
  } catch (e) {
    return [];
  }
}

export async function insertRes(res: any) {
  await sbInsert('ev_reservations', {
    id: res.id, name: res.name, phone: res.phone, email: res.email,
    places: res.places, amount: res.amount, status: res.status, created_at: res.createdAt
  });
}

export async function updateResStatus(id: string, status: string) {
  await sbPatch('ev_reservations', `id=eq.${id}`, { status });
}

export async function placesLeft() {
  const c = await getCfg();
  const r = await getRes();
  const taken = r.filter((x: any) => x.status !== 'rejected').reduce((s: number, x: any) => s + x.places, 0);
  return Math.max(0, c.capacity - taken);
}
