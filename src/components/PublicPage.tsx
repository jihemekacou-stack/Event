import { useState, useEffect, useRef } from 'react';
import { fmt, pad } from '../lib/utils';
import { insertRes, DEFAULT_CFG, WHATSAPP } from '../lib/data';

export function PublicPage({ cfg, placesLeft, onAdminClick, showToast, setLoading }: any) {
  const [cdJ, setJ] = useState('00');
  const [cdH, setH] = useState('00');
  const [cdM, setM] = useState('00');
  const [cdS, setS] = useState('00');
  const [cdEnded, setCdEnded] = useState(false);
  
  const [fNom, setFNom] = useState('');
  const [fTel, setFTel] = useState('');
  const [fEmail, setFEmail] = useState('');
  const [fPlaces, setFPlaces] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [curRes, setCurRes] = useState<any>(null);

  const [shareOpen, setShareOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const formRef = useRef<HTMLDivElement>(null);
  const totalAmt = (cfg?.price || DEFAULT_CFG.price) * fPlaces;

  useEffect(() => {
    let intId: any;
    if (!cfg.eventDt) return;
    
    setCdEnded(false);
    const target = new Date(cfg.eventDt).getTime();
    
    const tick = () => {
      const diff = target - Date.now();
      if (diff <= 0) {
        setCdEnded(true);
        clearInterval(intId);
        return;
      }
      setJ(pad(Math.floor(diff / 86400000)));
      setH(pad(Math.floor((diff % 86400000) / 3600000)));
      setM(pad(Math.floor((diff % 3600000) / 60000)));
      setS(pad(Math.floor((diff % 60000) / 1000)));
    };
    tick();
    intId = setInterval(tick, 1000);
    return () => clearInterval(intId);
  }, [cfg.eventDt]);

  const doSubmit = async () => {
    if (!fNom) { showToast('⚠️ Entrez votre nom'); return; }
    if (!fTel) { showToast('⚠️ Entrez votre téléphone'); return; }
    
    setLoading(true);
    if (fPlaces > placesLeft) {
      setLoading(false);
      showToast(`❌ Seulement ${placesLeft} place(s) restante(s)`);
      return;
    }

    const res = {
      id: 'RES-' + Date.now().toString().slice(-6),
      name: fNom, phone: fTel, email: fEmail, places: fPlaces,
      amount: totalAmt, status: 'pending', createdAt: new Date().toISOString()
    };
    
    setSubmitting(true);
    try {
      await insertRes(res);
      setCurRes(res);
      setFNom(''); setFTel(''); setFEmail(''); setFPlaces(1);
      setConfirmOpen(true);
    } catch (e: any) {
      showToast('❌ Erreur : ' + e.message);
    } finally {
      setSubmitting(false);
      setLoading(false);
    }
  };

  const getShareText = () => `🎉 ${cfg.title}\n📅 ${cfg.date} — ${cfg.time}\n📍 ${cfg.lieu}\n🎫 Dès ${fmt(cfg.price)}\n\nRéservez votre place !`;
  
  const shareWa = () => window.open(`https://wa.me/?text=${encodeURIComponent(getShareText() + '\n' + window.location.href)}`);
  const shareFb = () => window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(window.location.href)}`);
  const shareTw = () => window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(getShareText())}&url=${encodeURIComponent(window.location.href)}`);
  const copyLink = () => navigator.clipboard.writeText(window.location.href).then(() => showToast('✅ Lien copié !')).catch(() => {});

  const openWa = () => {
    if (!curRes) return;
    const msg = `Bonjour ! Réservation effectuée.\n\n📌 Réf : ${curRes.id}\n👤 ${curRes.name}\n🎟 ${cfg.title}\n📅 ${cfg.date}\n💵 ${fmt(curRes.amount)}\n📞 ${curRes.phone}\n\nCi-joint ma preuve de paiement :`;
    window.open(`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(msg)}`, '_blank');
  };

  const [clickCount, setClickCount] = useState(0);
  const lastClickRef = useRef<number>(0);

  const handleLogoClick = () => {
    const now = Date.now();
    let newCount = clickCount;
    if (now - lastClickRef.current > 3000) {
      newCount = 1;
    } else {
      newCount = clickCount + 1;
    }
    setClickCount(newCount);
    lastClickRef.current = now;

    if (newCount > 0 && newCount < 5) {
      const rem = 5 - newCount;
      showToast(`🔒 Encore ${rem} clic${rem > 1 ? 's' : ''}…`);
    } else if (newCount >= 5) {
      showToast('🔓 Accès admin déverrouillé !');
      setClickCount(0);
      setTimeout(() => {
        onAdminClick();
      }, 600);
    }
  };

  return (
    <>
      <nav>
        <div className="nav-logo" onClick={handleLogoClick}>
          {cfg.logo ? <img src={cfg.logo} alt="Logo" style={{ height: 40, objectFit: 'contain' }} /> : <span className="nav-logo-text">{cfg.title}</span>}
        </div>
        <div className="nav-right">
          <button className="btn-share-nav" onClick={() => setShareOpen(true)}>↗ Partager</button>
        </div>
      </nav>
      
      {cfg.eventDt && (
        <div className="countdown-section">
          {!cdEnded ? (
            <>
              <div className="countdown-label">⏳ L'événement commence dans…</div>
              <div className="countdown-grid">
                <div className="cd-block"><span className="cd-value">{cdJ}</span><span className="cd-unit">Jours</span></div><div className="cd-sep">:</div>
                <div className="cd-block"><span className="cd-value">{cdH}</span><span className="cd-unit">Heures</span></div><div className="cd-sep">:</div>
                <div className="cd-block"><span className="cd-value">{cdM}</span><span className="cd-unit">Minutes</span></div><div className="cd-sep">:</div>
                <div className="cd-block"><span className="cd-value">{cdS}</span><span className="cd-unit">Secondes</span></div>
              </div>
            </>
          ) : (
            <div className="countdown-ended">🎊 L'événement a commencé !</div>
          )}
        </div>
      )}
      
      <section className="hero">
        <div className="hero-left">
          <div className="badge-exclusif">✦ Événement Exclusif</div>
          <h1 className="hero-title">{cfg.title}</h1>
          <div className="event-meta">
            <div className="event-meta-item"><div className="icon">📅</div><div><label>Date</label><strong>{cfg.date}</strong></div></div>
            <div className="event-meta-item"><div className="icon">🕘</div><div><label>Heure</label><strong>{cfg.time}</strong></div></div>
            <div className="event-meta-item"><div className="icon">📍</div><div><label>Lieu</label><strong>{cfg.lieu}</strong></div></div>
            <div className="event-meta-item"><div className="icon">🎟️</div><div><label>Places restantes</label><strong style={{ color: 'var(--gold)' }}>{placesLeft} place{placesLeft > 1 ? 's' : ''} restante{placesLeft > 1 ? 's' : ''}</strong></div></div>
          </div>
          <p className="hero-desc">{cfg.desc}</p>
          <div className="badge-prix">🎫 <span>{fmt(cfg.price)}</span> / place</div><br />
          <div className="hero-ctas">
            <button className="btn-cta" onClick={() => formRef.current?.scrollIntoView({ behavior: 'smooth' })}>Réserver ma place →</button>
            <button className="btn-share" onClick={() => setShareOpen(true)}>↗ Partager</button>
          </div>
        </div>
        <div className="hero-right">
          <div className="affiche-container">
            {cfg.affiche ? <img src={cfg.affiche} alt="Affiche" /> : <div className="affiche-placeholder"><div className="ph-icon">🎭</div><p style={{ fontFamily: '"Cormorant Garamond", serif', fontSize: 18, opacity: 0.7 }}>Affiche de l'événement</p></div>}
          </div>
        </div>
      </section>
      
      <section className="form-section" ref={formRef}>
        <div className="form-container">
          <h2 className="section-title">Réserver une Place</h2>
          <p className="section-subtitle">Remplissez le formulaire pour effectuer votre réservation</p>
          
          <div className="recap-card">
            <div className="recap-title">📋 Récapitulatif</div>
            <div className="recap-grid">
              <div className="recap-item"><label>Événement</label><span>{cfg.title}</span></div>
              <div className="recap-item"><label>Date</label><span>{cfg.date}</span></div>
              <div className="recap-item"><label>Lieu</label><span>{cfg.lieu}</span></div>
              <div className="recap-item"><label>Prix unitaire</label><span>{fmt(cfg.price)}</span></div>
            </div>
            <div className="total-row"><span className="total-label">Total :</span><span className="total-amount">{fmt(totalAmt)}</span></div>
          </div>
          
          <div className="form-card">
            <div className="form-group"><label className="form-label">Nom complet</label><input type="text" className="form-input" value={fNom} onChange={e => setFNom(e.target.value)} placeholder="Ex : Kouassi Aya" /></div>
            <div className="form-group"><label className="form-label">Téléphone</label><input type="tel" className="form-input" value={fTel} onChange={e => setFTel(e.target.value)} placeholder="Ex : 07 00 00 00 00" /></div>
            <div className="form-group"><label className="form-label">Email <span>(optionnel)</span></label><input type="email" className="form-input" value={fEmail} onChange={e => setFEmail(e.target.value)} /></div>
            <div className="form-group">
              <label className="form-label">Nombre de places <span>(1 à 5)</span></label>
              <select className="form-input" value={fPlaces} onChange={e => setFPlaces(Number(e.target.value))}>
                {[1, 2, 3, 4, 5].map(n => <option key={n} value={n}>{n} place{n>1?'s':''}</option>)}
              </select>
            </div>
            <button className="btn-submit" onClick={doSubmit} disabled={submitting}>
              {submitting ? '⏳ Envoi…' : '✓ Confirmer la réservation'}
            </button>
          </div>
        </div>
      </section>
      
      <footer><p>© 2025 — Organisateur d'événements en Côte d'Ivoire · <span style={{ color: 'var(--gold)' }}>Powered by Supabase</span></p></footer>
      
      {/* Modals */}
      {confirmOpen && curRes && (
        <div className="modal-overlay open">
          <div className="modal">
            <div className="modal-icon">🎉</div>
            <h2 className="modal-title">Réservation créée !</h2>
            <div className="modal-ref">{curRes.id}</div>
            <p className="modal-subtitle">Statut : <strong>En attente de confirmation</strong></p>
            <div className="steps-title">📲 Étapes de paiement :</div>
            <div className="step-item"><div className="step-num-m">1</div>
              <div className="step-text">Envoyez <strong>{fmt(curRes.amount)}</strong> sur l'un de ces numéros :
                <div className="pay-cards">
                  <div className="pay-card"><span className="plabel">🟠 Orange Money</span><span className="pnum">07 58 53 85 08</span></div>
                  <div className="pay-card"><span className="plabel">🔵 Wave</span><span className="pnum">07 58 82 99 04</span></div>
                </div>
              </div>
            </div>
            <div className="step-item"><div className="step-num-m">2</div><div className="step-text">Faites une <strong>capture d'écran</strong> de la confirmation</div></div>
            <div className="step-item"><div className="step-num-m">3</div><div className="step-text">Envoyez la preuve sur <strong>WhatsApp</strong> ci-dessous</div></div>
            <div className="step-item"><div className="step-num-m">4</div><div className="step-text">Confirmation sous <strong>24h</strong> après vérification</div></div>
            <button className="btn-wa" onClick={openWa}>💬 Envoyer sur WhatsApp</button>
            <button className="btn-secondary" onClick={() => setConfirmOpen(false)}>Fermer</button>
          </div>
        </div>
      )}
      
      {shareOpen && (
        <div className="modal-overlay open">
          <div className="modal">
            <div className="modal-icon">↗️</div>
            <h2 className="modal-title">Partager l'événement</h2>
            <p style={{ textAlign: 'center', color: 'var(--text-light)', fontSize: 13, marginBottom: 4 }}>Invitez vos proches !</p>
            <div className="share-grid">
              <button className="share-btn share-wa" onClick={shareWa}><span className="si">💬</span> WhatsApp</button>
              <button className="share-btn share-fb" onClick={shareFb}><span className="si">🔵</span> Facebook</button>
              <button className="share-btn share-tw" onClick={shareTw}><span className="si">𝕏</span> Twitter / X</button>
              <button className="share-btn share-cp" onClick={copyLink}><span className="si">🔗</span> Copier le lien</button>
            </div>
            <div className="share-url-row">
              <input className="share-url-inp" value={window.location.href} readOnly />
              <button className="share-copy-btn" onClick={copyLink}>Copier</button>
            </div>
            <button className="btn-secondary" style={{ marginTop: 14 }} onClick={() => setShareOpen(false)}>Fermer</button>
          </div>
        </div>
      )}
    </>
  );
}
