export let SB_URL = localStorage.getItem('sb_url') || '';
export let SB_KEY = localStorage.getItem('sb_key') || '';

export function setCredentials(url: string, key: string) {
  SB_URL = url;
  SB_KEY = key;
  localStorage.setItem('sb_url', url);
  localStorage.setItem('sb_key', key);
}

function sbHeaders(extra = {}) {
  return {
    'Content-Type': 'application/json',
    'apikey': SB_KEY,
    'Authorization': 'Bearer ' + SB_KEY,
    ...extra
  };
}

export async function sbGet(table: string, query = '') {
  const r = await fetch(`${SB_URL}/rest/v1/${table}${query}`, {
    method: 'GET',
    headers: sbHeaders({ 'Accept': 'application/json' })
  });
  if (!r.ok) throw new Error(((await r.json()) as any).message || r.statusText);
  return r.json();
}

export async function sbUpsert(table: string, body: any) {
  const r = await fetch(`${SB_URL}/rest/v1/${table}`, {
    method: 'POST',
    headers: sbHeaders({ 'Prefer': 'resolution=merge-duplicates,return=minimal' }),
    body: JSON.stringify(body)
  });
  if (!r.ok) throw new Error(((await r.json()) as any).message || r.statusText);
}

export async function sbInsert(table: string, body: any) {
  const r = await fetch(`${SB_URL}/rest/v1/${table}`, {
    method: 'POST',
    headers: sbHeaders({ 'Prefer': 'return=minimal' }),
    body: JSON.stringify(body)
  });
  if (!r.ok) throw new Error(((await r.json()) as any).message || r.statusText);
}

export async function sbPatch(table: string, match: string, body: any) {
  const r = await fetch(`${SB_URL}/rest/v1/${table}?${match}`, {
    method: 'PATCH',
    headers: sbHeaders({ 'Prefer': 'return=minimal' }),
    body: JSON.stringify(body)
  });
  if (!r.ok) throw new Error(((await r.json()) as any).message || r.statusText);
}
