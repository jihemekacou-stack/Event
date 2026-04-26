import { useState, useEffect } from 'react';
import { getRes, updateResStatus, saveCfgDb, SWATCHES_DATA } from '../lib/data';
import { fmt, applyColor } from '../lib/utils';
import { DEFAULT_CFG } from '../lib/data';

function rrect(ctx: any, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h); ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r); ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
}

async function generateReceipt(res: any, c: any) {
  const canvas = document.createElement('canvas');
  const W = 620, H = 420;
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  
  const col = c.color || '#B8862A';
  // simple pale computation
  const pale = '#F5ECD7'; 
  
  ctx.fillStyle = '#FDFAF5'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = col; ctx.fillRect(0, 0, W, 96);
  ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fillRect(0, 0, W, 48);
  ctx.fillStyle = '#fff'; ctx.textAlign = 'center';
  ctx.font = 'bold 25px serif'; ctx.fillText('REÇU DE CONFIRMATION', W / 2, 35);
  ctx.font = '14px sans-serif'; ctx.fillText(c.title, W / 2, 58);
  ctx.font = '12px sans-serif'; ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.fillText('✅ RÉSERVATION CONFIRMÉE', W / 2, 80);
  
  ctx.fillStyle = pale; rrect(ctx, 24, 110, W - 48, 52, 8); ctx.fill();
  ctx.strokeStyle = col; ctx.lineWidth = 1.5; rrect(ctx, 24, 110, W - 48, 52, 8); ctx.stroke();
  ctx.fillStyle = col; ctx.font = 'bold 20px monospace'; ctx.textAlign = 'center'; ctx.fillText(res.id, W / 2, 144);
  
  const rows = [
    ['👤 Nom', res.name],
    ['📅 Date', `${c.date} — ${c.time}`],
    ['📍 Lieu', c.lieu],
    [`🎫 Places`, `${res.places} place${res.places > 1 ? 's' : ''}`],
    ['💵 Montant', fmt(res.amount)],
    ['🗓 Créé le', new Date(res.createdAt).toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' })]
  ];
  
  ctx.textAlign = 'left'; let y = 185;
  rows.forEach(([l, v]) => {
    ctx.fillStyle = '#999'; ctx.font = '11px sans-serif'; ctx.fillText(l, 40, y);
    ctx.fillStyle = '#1a1a1a'; ctx.font = 'bold 12px sans-serif'; ctx.fillText(v, 210, y);
    ctx.strokeStyle = '#e8e0d5'; ctx.lineWidth = 0.5; ctx.beginPath(); ctx.moveTo(40, y + 6); ctx.lineTo(W - 40, y + 6); ctx.stroke(); y += 27;
  });
  
  ctx.fillStyle = col; ctx.fillRect(0, H - 38, W, 38);
  ctx.fillStyle = '#fff'; ctx.font = '11px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('Reçu généré automatiquement — Conservez-le précieusement', W / 2, H - 13);
  
  const link = document.createElement('a');
  link.download = `Recu-${res.id}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
  
  setTimeout(() => {
    const msg = `Bonjour ${res.name.split(' ')[0]} ! 🎉\n\nConfirmation :\n📌 ${res.id}\n🎟 ${c.title}\n📅 ${c.date} — ${c.time}\n📍 ${c.lieu}\n🎫 ${res.places} place${res.places > 1 ? 's' : ''} · ${fmt(res.amount)}\n\nVotre reçu est joint 📎`;
    window.open(`https://wa.me/${res.phone.replace(/\D/g, '')}?text=${encodeURIComponent(msg)}`, '_blank');
  }, 800);
}

export function AdminPage({ cfg, onLogout, showToast, setLoading, setCfg }: any) {
  const [tab, setTab] = useState('res');
  const [reservations, setReservations] = useState<any[]>([]);
  const [filter, setFilter] = useState('all');
  
  // Settings state
  const [sTitle, setSTitle] = useState(cfg.title);
  const [sDate, setSDate] = useState(cfg.date);
  const [sEventDt, setSEventDt] = useState(cfg.eventDt || '');
  const [sTime, setSTime] = useState(cfg.time);
  const [sLieu, setSLieu] = useState(cfg.lieu);
  const [sDesc, setSDesc] = useState(cfg.desc);
  const [sPrice, setSPrice] = useState(cfg.price);
  const [sCapacity, setSCapacity] = useState(cfg.capacity);
  const [colorPick, setColorPick] = useState(cfg.color);
  
  const [tmpAffiche, setTmpAffiche] = useState<string | undefined>(undefined);
  const [tmpLogo, setTmpLogo] = useState<string | undefined>(undefined);
  
  const afficheSrc = tmpAffiche !== undefined ? tmpAffiche : cfg.affiche;
  const logoSrc = tmpLogo !== undefined ? tmpLogo : cfg.logo;

  const [savingConfig, setSavingConfig] = useState(false);
  const [saveOk, setSaveOk] = useState(false);

  useEffect(() => {
    loadRes();
  }, []);

  const loadRes = async () => {
    setLoading(true);
    const r = await getRes();
    setReservations(r || []);
    setLoading(false);
  };

  const handleAction = async (id: string, action: string) => {
    setLoading(true);
    try {
      await updateResStatus(id, action);
      showToast(action === 'confirmed' ? '✅ Réservation confirmée !' : '❌ Réservation rejetée');
      if (action === 'confirmed') {
        const r = reservations.find(x => x.id === id);
        if (r) generateReceipt(r, cfg);
      }
      await loadRes();
    } catch (e: any) {
      showToast('❌ ' + e.message);
    } finally {
      setLoading(false);
    }
  };

  const waAdmin = (r: any) => {
    const p = r.name.split(' ')[0];
    let msg = '';
    if (r.status === 'confirmed') msg = `Bonjour ${p} ! 🎉\n\nVotre réservation est confirmée !\n📌 ${r.id}\n🎟 ${cfg.title}\n📅 ${cfg.date} — ${cfg.time}\n📍 ${cfg.lieu}\n🎫 ${r.places} place${r.places>1?'s':''} · ${fmt(r.amount)}\n\nÀ bientôt 🙌`;
    else if (r.status === 'rejected') msg = `Bonjour ${p},\n\nNous n'avons pas pu confirmer votre réservation ${r.id}.\nContactez-nous pour plus d'infos.`;
    else msg = `Bonjour ${p},\n\nNous avons reçu votre réservation ${r.id} pour ${cfg.title}.\nMerci d'envoyer votre preuve de paiement de ${fmt(r.amount)} pour finaliser.`;
    window.open(`https://wa.me/${r.phone.replace(/\D/g, '')}?text=${encodeURIComponent(msg)}`, '_blank');
  };

  const handleImg = (e: any, type: string) => {
    const file = e.target.files[0];
    if (!file) return;
    const limit = type === 'affiche' ? 5 : 2;
    if (file.size > limit * 1024 * 1024) { showToast(`⚠️ Fichier trop lourd (max ${limit} Mo)`); return; }
    
    const reader = new FileReader();
    reader.onload = ev => {
      const b64 = ev.target?.result as string;
      if (type === 'affiche') setTmpAffiche(b64);
      else setTmpLogo(b64);
    };
    reader.readAsDataURL(file);
  };
  
  const saveConfig = async () => {
    setSavingConfig(true);
    setLoading(true);
    const newCfg = {
      ...cfg, title: sTitle, price: parseInt(sPrice as any) || cfg.price, capacity: parseInt(sCapacity as any) || cfg.capacity,
      date: sDate, eventDt: sEventDt, time: sTime, lieu: sLieu, desc: sDesc, color: colorPick,
      affiche: afficheSrc, logo: logoSrc
    };
    try {
      const resCfg = await saveCfgDb(newCfg);
      setCfg(resCfg);
      setTmpAffiche(undefined);
      setTmpLogo(undefined);
      applyColor(colorPick);
      setSaveOk(true);
      setTimeout(() => setSaveOk(false), 3000);
      showToast('💾 Sauvegardé dans Supabase !');
    } catch (e: any) {
      showToast('❌ Erreur : ' + e.message);
    } finally {
      setSavingConfig(false);
      setLoading(false);
    }
  };

  // Stats
  const pending = reservations.filter(x => x.status === 'pending').length;
  const confirmed = reservations.filter(x => x.status === 'confirmed').length;
  const occupied = reservations.filter(x => x.status !== 'rejected').reduce((s, x) => s + x.places, 0);
  const encaisses = reservations.filter(x => x.status === 'confirmed').reduce((s, x) => s + x.amount, 0);

  const dataFiltered = filter === 'all' ? reservations : reservations.filter(r => r.status === filter);

  const sl: any = { pending: '⏳ En attente', confirmed: '✅ Confirmée', rejected: '❌ Rejetée' };

  return (
    <>
      <div className="admin-topbar">
        <div className="admin-topbar-title">⚙ Backoffice <span className="db-badge">🟢 Supabase</span></div>
        <button className="btn-logout" onClick={onLogout}>Déconnexion</button>
      </div>
      <div className="admin-tabs">
        <div className={`admin-tab ${tab === 'res' ? 'active' : ''}`} onClick={() => setTab('res')}>🎟 Réservations</div>
        <div className={`admin-tab ${tab === 'cfg' ? 'active' : ''}`} onClick={() => setTab('cfg')}>⚙ Paramètres</div>
      </div>
      <div className="admin-content">
        {tab === 'res' && (
          <div className="tab-pane active">
            <div className="stats-grid">
              <div className="stat-card"><div className="stat-value">{reservations.length}</div><div className="stat-label">Total réservations</div></div>
              <div className="stat-card"><div className="stat-value">{pending}</div><div className="stat-label">En attente</div></div>
              <div className="stat-card"><div className="stat-value">{confirmed}</div><div className="stat-label">Confirmées</div></div>
              <div className="stat-card"><div className="stat-value">{occupied}/{cfg.capacity}</div><div className="stat-label">Places occupées</div></div>
              <div className="stat-card"><div className="stat-value" style={{ fontSize: 16 }}>{fmt(encaisses)}</div><div className="stat-label">FCFA encaissés</div></div>
            </div>
            
            <div className="filters">
              <button className={`filter-btn ${filter === 'all' ? 'active' : ''}`} onClick={() => setFilter('all')}>Toutes</button>
              <button className={`filter-btn ${filter === 'pending' ? 'active' : ''}`} onClick={() => setFilter('pending')}>⏳ En attente</button>
              <button className={`filter-btn ${filter === 'confirmed' ? 'active' : ''}`} onClick={() => setFilter('confirmed')}>✅ Confirmées</button>
              <button className={`filter-btn ${filter === 'rejected' ? 'active' : ''}`} onClick={() => setFilter('rejected')}>❌ Rejetées</button>
            </div>
            
            <div className="table-wrap">
              <table>
                <thead><tr><th>Référence</th><th>Nom</th><th>Téléphone</th><th>Places</th><th>Montant</th><th>Date</th><th>Statut</th><th>Actions</th></tr></thead>
                <tbody>
                  {dataFiltered.map(r => (
                    <tr key={r.id}>
                      <td><strong style={{ color: 'var(--gold)' }}>{r.id}</strong></td>
                      <td>{r.name}</td><td>{r.phone}</td><td>{r.places}</td><td>{fmt(r.amount)}</td>
                      <td>{new Date(r.createdAt).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}</td>
                      <td><span className={`status-badge status-${r.status}`}>{sl[r.status]}</span></td>
                      <td>
                        <div className="action-btns">
                          {r.status !== 'confirmed' && <button className="btn-a btn-ok" onClick={() => handleAction(r.id, 'confirmed')}>✓</button>}
                          {r.status !== 'rejected' && <button className="btn-a btn-ko" onClick={() => handleAction(r.id, 'rejected')}>✕</button>}
                          <button className="btn-a btn-wa2" onClick={() => waAdmin(r)}>💬</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {dataFiltered.length === 0 && (
                <div className="empty-st"><div style={{ fontSize: 40, marginBottom: 12 }}>📭</div><p>Aucune réservation</p></div>
              )}
            </div>
          </div>
        )}
        
        {tab === 'cfg' && (
          <div className="tab-pane active">
            <div className="settings-grid">
              <div className="s-card">
                <div className="s-card-title">📋 Informations générales</div>
                <div className="form-group"><label className="form-label">Titre</label><input type="text" className="form-input" value={sTitle} onChange={e => setSTitle(e.target.value)} /></div>
                <div className="form-group"><label className="form-label">Prix / place (FCFA)</label><input type="number" className="form-input" value={sPrice} onChange={e => setSPrice(e.target.value)} min="0" /></div>
                <div className="form-group"><label className="form-label">Capacité totale</label><input type="number" className="form-input" value={sCapacity} onChange={e => setSCapacity(e.target.value)} min="1" /></div>
              </div>
              <div className="s-card">
                <div className="s-card-title">📅 Date et Lieu</div>
                <div className="form-group"><label className="form-label">Date <span>(texte libre)</span></label><input type="text" className="form-input" value={sDate} onChange={e => setSDate(e.target.value)} /></div>
                <div className="form-group"><label className="form-label">Compte à rebours</label><input type="datetime-local" className="form-input" value={sEventDt} onChange={e => setSEventDt(e.target.value)} /></div>
                <div className="form-group"><label className="form-label">Heure</label><input type="text" className="form-input" value={sTime} onChange={e => setSTime(e.target.value)} /></div>
                <div className="form-group"><label className="form-label">Lieu & adresse</label><input type="text" className="form-input" value={sLieu} onChange={e => setSLieu(e.target.value)} /></div>
              </div>
              
              <div className="s-card full">
                <div className="s-card-title">📝 Description</div>
                <textarea className="form-input" rows={4} value={sDesc} onChange={e => setSDesc(e.target.value)} />
              </div>
              
              <div className="s-card">
                <div className="s-card-title">🖼 Affiche</div>
                {!afficheSrc ? (
                  <div className="upload-zone" onClick={() => document.getElementById('afficheIn')?.click()}>
                    <input type="file" id="afficheIn" accept="image/*" onChange={e => handleImg(e, 'affiche')} />
                    <div className="upload-icon">📸</div>
                    <p className="upload-text">Cliquez pour uploader<br /><small>Max 2 Mo recommandé</small></p>
                  </div>
                ) : (
                  <div className="preview-wrap">
                    <img className="preview-img" src={afficheSrc} alt="affiche" />
                    <button className="btn-rm" onClick={() => setTmpAffiche('')}>✕</button>
                  </div>
                )}
              </div>
              
              <div className="s-card">
                <div className="s-card-title">🏷 Logo</div>
                {!logoSrc ? (
                  <div className="upload-zone" onClick={() => document.getElementById('logoIn')?.click()}>
                    <input type="file" id="logoIn" accept="image/*" onChange={e => handleImg(e, 'logo')} />
                    <div className="upload-icon">🖼</div>
                    <p className="upload-text">PNG transparent · Max 1 Mo</p>
                  </div>
                ) : (
                  <div className="preview-wrap">
                    <img className="preview-img" src={logoSrc} alt="logo" style={{ maxHeight: 70 }} />
                    <button className="btn-rm" onClick={() => setTmpLogo('')}>✕</button>
                  </div>
                )}
                <div className="nav-preview-box">
                  Aperçu nav : 
                  {logoSrc ? <img src={logoSrc} style={{ height: 30, objectFit: 'contain' }} /> : <span className="nav-logo-text">{sTitle || 'ÉvénementCI'}</span>}
                </div>
              </div>
              
              <div className="s-card full">
                <div className="s-card-title">🎨 Couleur principale</div>
                <div className="swatches">
                  {SWATCHES_DATA.map(s => (
                    <div key={s.c} className={`swatch ${s.c === colorPick ? 'sel' : ''}`} style={{ background: s.c }} title={s.n} onClick={() => { setColorPick(s.c); applyColor(s.c); }} />
                  ))}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                  <label className="form-label" style={{ margin: 0 }}>Couleur libre :</label>
                  <input type="color" id="colorPick" value={colorPick} onChange={e => { setColorPick(e.target.value); applyColor(e.target.value); }} style={{ width: 46, height: 34, border: 'none', borderRadius: 8, cursor: 'pointer', padding: 0, background: 'none' }} />
                </div>
                <div className="color-bar" id="colorBar" />
              </div>
            </div>
            
            <div className="save-bar">
              <span className={`save-ok ${saveOk ? 'show' : ''}`}>✅ Sauvegardé dans Supabase !</span>
              <button className="btn-save" onClick={saveConfig} disabled={savingConfig}>
                {savingConfig ? '⏳ Sauvegarde…' : '💾 Enregistrer'}
              </button>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
