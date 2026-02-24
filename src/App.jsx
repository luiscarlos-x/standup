import React, { useState, useEffect, useRef } from 'react'

const TOTAL_DAYS = 90;
const TILT_THRESHOLD = 55; // degrees
const TILT_GRACE_SECONDS = 8;

// Storage helpers using localStorage for widest compatibility
async function saveData(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
}
async function loadData(key, fallback) {
  try {
    const r = localStorage.getItem(key);
    return r ? JSON.parse(r) : fallback;
  } catch { return fallback; }
}

const quotes = [
  "Liberdade não é ausência de desejo. É domínio sobre ele.",
  "Cada vez que você resiste, você se torna mais forte.",
  "Você não é o vício. Você é o homem que escolhe lutar.",
  "O desconforto de agora é o preço da liberdade de amanhã.",
  "Levante-se. Literalmente.",
  "90 dias. Um dia de cada vez. Você consegue.",
  "Seu futuro eu vai te agradecer por isso.",
];

export default function StandUpApp() {
  const [screen, setScreen] = useState('splash');
  const [days, setDays] = useState(0);
  const [startDate, setStartDate] = useState(null);
  const [checkedInToday, setCheckedInToday] = useState(false);
  const [tiltAngle, setTiltAngle] = useState(90);
  const [tiltWarning, setTiltWarning] = useState(false);
  const [tiltBlocked, setTiltBlocked] = useState(false);
  const [sensorAvailable, setSensorAvailable] = useState(false);
  const [quote] = useState(quotes[Math.floor(Math.random() * quotes.length)]);
  const [totalResists, setTotalResists] = useState(0);
  const tiltTimer = useRef(null);
  const [blockCountdown, setBlockCountdown] = useState(TILT_GRACE_SECONDS);
  const countdownRef = useRef(null);

  useEffect(() => {
    (async () => {
      const sd = await loadData('startDate', null);
      const tr = await loadData('totalResists', 0);
      const lastCheckin = await loadData('lastCheckin', null);
      setTotalResists(tr);
      if (sd) {
        setStartDate(sd);
        const elapsed = Math.floor((Date.now() - new Date(sd).getTime()) / 86400000);
        setDays(Math.min(elapsed, TOTAL_DAYS));
      }
      const today = new Date().toDateString();
      setCheckedInToday(lastCheckin === today);
      setTimeout(() => setScreen('home'), 1200);
    })();
  }, []);

  useEffect(() => {
    // We need the listener to run even when blocked to allow unblocking
    if (screen === 'splash' || screen === 'checkin' || screen === 'stats') return;

    const handleOrientation = (e) => {
      const beta = Math.abs(e.beta || 0);
      const angle = Math.round(beta);
      setTiltAngle(angle);
      setSensorAvailable(true);

      if (angle < TILT_THRESHOLD) {
        if (!tiltTimer.current && !tiltBlocked) {
          let countdown = TILT_GRACE_SECONDS;
          setBlockCountdown(countdown);
          setTiltWarning(true);
          countdownRef.current = setInterval(() => {
            countdown -= 1;
            setBlockCountdown(countdown);
            if (countdown <= 0) {
              clearInterval(countdownRef.current);
              setTiltBlocked(true);
              setTiltWarning(false);
              setScreen('blocked');
              tiltTimer.current = null;
            }
          }, 1000);
          tiltTimer.current = true;
        }
      } else {
        // Posture corrected
        if (tiltTimer.current) {
          clearInterval(countdownRef.current);
          tiltTimer.current = null;
          setTiltWarning(false);
          setBlockCountdown(TILT_GRACE_SECONDS);
        }
        if (tiltBlocked) {
          setTiltBlocked(false);
          setScreen('home');
        }
      }
    };

    if (typeof DeviceOrientationEvent !== 'undefined') {
      if (typeof DeviceOrientationEvent.requestPermission === 'function') {
        DeviceOrientationEvent.requestPermission()
          .then((r) => { if (r === 'granted') window.addEventListener('deviceorientation', handleOrientation); })
          .catch(() => setSensorAvailable(false));
      } else {
        window.addEventListener('deviceorientation', handleOrientation);
      }
    }

    return () => {
      window.removeEventListener('deviceorientation', handleOrientation);
      if (countdownRef.current) clearInterval(countdownRef.current);
      tiltTimer.current = null;
    };
  }, [screen, tiltBlocked]);

  const handleStart = async () => {
    const now = new Date().toISOString();
    setStartDate(now);
    setDays(0);
    await saveData('startDate', now);
    await saveData('lastCheckin', new Date().toDateString());
    setCheckedInToday(true);
  };

  const handleDailyCheckin = async () => {
    const today = new Date().toDateString();
    await saveData('lastCheckin', today);
    setCheckedInToday(true);
    const newResists = totalResists + 1;
    setTotalResists(newResists);
    await saveData('totalResists', newResists);
    setScreen('home');
  };

  const handleReset = async () => {
    if (confirm('Resetar o progresso? Isso apagará seus dias.')) {
      await saveData('startDate', null);
      await saveData('lastCheckin', null);
      await saveData('totalResists', 0);
      setStartDate(null);
      setDays(0);
      setCheckedInToday(false);
      setTotalResists(0);
    }
  };

  const progressPct = Math.min((days / TOTAL_DAYS) * 100, 100);

  if (screen === 'splash') {
    return (
      <div style={styles.splash}>
        <div style={styles.splashInner}>
          <div style={styles.splashIcon}>↑</div>
          <h1 style={styles.splashTitle}>STANDUP</h1>
          <p style={styles.splashSub}>Levante-se. Literalmente.</p>
        </div>
      </div>
    );
  }

  if (screen === 'blocked') {
    return (
      <div style={styles.blocked}>
        <div style={styles.blockedContent}>
          <div style={styles.blockedIcon}>⚠</div>
          <h1 style={styles.blockedTitle}>LEVANTE-SE</h1>
          <p style={styles.blockedMsg}>
            Você inclinou o celular para uma posição de risco.
            <br /><br />
            O acesso está bloqueado.
          </p>
          <div style={styles.blockedRule}>
            Regra: Celular <strong>somente em pé</strong>
          </div>
          <div style={styles.blockedInstruct}>
            Segure o aparelho na vertical para desbloquear
          </div>
          <div style={styles.tiltMeter}>
            <div style={styles.tiltLabel}>Ângulo atual: {tiltAngle}°</div>
            <div style={styles.tiltBarOuter}>
              <div style={{ ...styles.tiltBarInner, width: `${Math.min(tiltAngle / 90 * 100, 100)}%`, background: tiltAngle >= TILT_THRESHOLD ? "#4ade80" : "#ef4444" }} />
            </div>
            <div style={styles.tiltHint}>Precisa de pelo menos {TILT_THRESHOLD}°</div>
          </div>
        </div>
      </div>
    );
  }

  if (screen === 'checkin') {
    return (
      <div style={styles.checkin}>
        <div style={styles.checkinCard}>
          <div style={styles.checkinEmoji}>🦾</div>
          <h2 style={styles.checkinTitle}>Check-in Diário</h2>
          <p style={styles.checkinMsg}>
            Confirme sua postura e seu compromisso para hoje.
          </p>
          <div style={styles.checkinVow}>
            <p style={styles.vowText}>
              "Eu declaro que estou <strong>de pé</strong> agora, e que vou usar meu celular apenas nessa posição hoje."
            </p>
          </div>
          <button style={styles.checkinBtn} onClick={handleDailyCheckin}>
            ✓ Confirmo. Estou de pé.
          </button>
          <button style={styles.backBtn} onClick={() => setScreen('home')}>
            Voltar
          </button>
        </div>
      </div>
    );
  }

  if (screen === 'stats') {
    const milestones = [
      { d: 7, label: '1 semana', icon: '🌱' },
      { d: 21, label: '21 dias', icon: '🔥' },
      { d: 30, label: '1 mês', icon: '💪' },
      { d: 60, label: '2 meses', icon: '⚡' },
      { d: 90, label: 'Liberdade', icon: '🏆' },
    ];
    return (
      <div style={styles.stats}>
        <button style={styles.statsBack} onClick={() => setScreen('home')}>← Voltar</button>
        <h2 style={styles.statsTitle}>Sua Jornada</h2>
        <div style={styles.statsGrid}>
          <div style={styles.statBox}>
            <div style={styles.statNum}>{days}</div>
            <div style={styles.statLbl}>dias</div>
          </div>
          <div style={styles.statBox}>
            <div style={styles.statNum}>{TOTAL_DAYS - days}</div>
            <div style={styles.statLbl}>restantes</div>
          </div>
          <div style={styles.statBox}>
            <div style={styles.statNum}>{totalResists}</div>
            <div style={styles.statLbl}>resistências</div>
          </div>
        </div>
        <h3 style={styles.milestoneTitle}>Marcos</h3>
        <div style={styles.milestones}>
          {milestones.map((m) => (
            <div key={m.d} style={{ ...styles.milestone, opacity: days >= m.d ? 1 : 0.35 }}>
              <span style={styles.mIcon}>{m.icon}</span>
              <span style={styles.mLabel}>{m.label}</span>
              {days >= m.d && <span style={styles.mCheck}>✓</span>}
            </div>
          ))}
        </div>
        <button style={styles.resetBtn} onClick={handleReset}>Resetar progresso</button>
      </div>
    );
  }

  return (
    <div style={styles.home}>
      <div style={styles.header}>
        <span style={styles.logo}>STANDUP</span>
        <button style={styles.statsIcon} onClick={() => setScreen('stats')}>📊</button>
      </div>

      {!startDate ? (
        <div style={styles.startSection}>
          <div style={styles.bigIcon}>↑</div>
          <h2 style={styles.startTitle}>Pronto para se libertar?</h2>
          <p style={styles.startDesc}>
            90 dias usando o celular <em>somente em pé</em>.<br />
            Uma regra. Uma postura. Uma nova vida.
          </p>
          <button style={styles.startBtn} onClick={handleStart}>
            Começar agora
          </button>
        </div>
      ) : (
        <>
          <div style={styles.progressSection}>
            <svg width="180" height="180" viewBox="0 0 180 180">
              <circle cx="90" cy="90" r="80" fill="none" stroke="#1a1a2e" strokeWidth="12" />
              <circle
                cx="90" cy="90" r="80"
                fill="none"
                stroke="#f97316"
                strokeWidth="12"
                strokeDasharray={`${2 * Math.PI * 80}`}
                strokeDashoffset={`${2 * Math.PI * 80 * (1 - progressPct / 100)}`}
                strokeLinecap="round"
                transform="rotate(-90 90 90)"
                style={{ transition: 'stroke-dashoffset 1s ease' }}
              />
              <text x="90" y="85" textAnchor="middle" fill="#fff" fontSize="42" fontFamily="'Georgia', serif" fontWeight="bold">{days}</text>
              <text x="90" y="112" textAnchor="middle" fill="#f97316" fontSize="14" fontFamily="monospace">/ {TOTAL_DAYS} dias</text>
            </svg>
          </div>

          <div style={styles.quoteBox}>
            <p style={styles.quoteText}>"{quote}"</p>
          </div>

          {sensorAvailable && (
            <div style={{ ...styles.tiltStatus, borderColor: tiltAngle >= TILT_THRESHOLD ? '#4ade80' : '#ef4444' }}>
              <span style={{ color: tiltAngle >= TILT_THRESHOLD ? '#4ade80' : '#ef4444', fontSize: 13, fontFamily: 'monospace' }}>
                {tiltAngle >= TILT_THRESHOLD ? '✓ Postura correta' : `⚠ Incline mais! ${tiltAngle}°`}
              </span>
              {tiltWarning && (
                <span style={{ color: '#ef4444', marginLeft: 10, fontWeight: 'bold', fontFamily: 'monospace' }}>
                  Bloqueando em {blockCountdown}s...
                </span>
              )}
            </div>
          )}

          {!sensorAvailable && (
            <div style={styles.noSensor}>
              📱 Sensor de orientação não detectado.<br />
              <small>Use em dispositivo móvel para detecção automática de postura.</small>
            </div>
          )}

          {!checkedInToday ? (
            <button style={styles.checkinNow} onClick={() => setScreen('checkin')}>
              🦾 Fazer check-in de hoje
            </button>
          ) : (
            <div style={styles.checkedIn}>✓ Check-in feito hoje!</div>
          )}

          <div style={styles.dayMessage}>
            {days < 7 && 'Os primeiros dias são os mais difíceis. Segure firme.'}
            {days >= 7 && days < 21 && 'Uma semana completa! Você está mudando sua química cerebral.'}
            {days >= 21 && days < 30 && '21 dias! O hábito começa a quebrar de verdade.'}
            {days >= 30 && days < 60 && 'Um mês de liberdade. Você é mais forte do que pensava.'}
            {days >= 60 && days < 90 && 'Dois meses! A linha de chegada está próxima.'}
            {days >= 90 && '🏆 LIBERDADE CONQUISTADA! Você conseguiu!'}
          </div>
        </>
      )}
    </div>
  );
}

const styles = { /* compact styles included; expand if needed */
  splash: { minHeight: '100vh', background: '#0a0a0f', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: "'Georgia', serif" },
  splashInner: { textAlign: 'center' },
  splashIcon: { fontSize: 64, color: '#f97316', lineHeight: 1, marginBottom: 16 },
  splashTitle: { color: '#fff', fontSize: 52, letterSpacing: 12, margin: 0, fontWeight: 900 },
  splashSub: { color: '#666', fontSize: 16, fontFamily: 'monospace', marginTop: 8 },
  home: { minHeight: '100vh', background: '#0a0a0f', color: '#fff', fontFamily: "'Georgia', serif", padding: '0 0 40px', maxWidth: 420, margin: '0 auto' },
  header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '20px 24px', borderBottom: '1px solid #1a1a2e' },
  logo: { fontSize: 22, fontWeight: 900, letterSpacing: 6, color: '#f97316' },
  statsIcon: { background: 'none', border: 'none', cursor: 'pointer', fontSize: 22 },
  startSection: { padding: '60px 24px', textAlign: 'center' },
  bigIcon: { fontSize: 80, color: '#f97316', lineHeight: 1 },
  startTitle: { fontSize: 28, fontWeight: 700, margin: '20px 0 12px', color: '#fff' },
  startDesc: { color: '#aaa', lineHeight: 1.7, fontSize: 16, marginBottom: 40 },
  startBtn: { background: '#f97316', color: '#000', border: 'none', borderRadius: 4, padding: '18px 48px', fontSize: 18, fontWeight: 900, cursor: 'pointer', letterSpacing: 2, fontFamily: 'monospace', textTransform: 'uppercase' },
  progressSection: { display: 'flex', justifyContent: 'center', padding: '32px 0 16px' },
  quoteBox: { margin: '0 24px 20px', padding: '16px 20px', borderLeft: '3px solid #f97316', background: '#0f0f1a' },
  quoteText: { color: '#ccc', fontStyle: 'italic', margin: 0, lineHeight: 1.6, fontSize: 14 },
  tiltStatus: { margin: '0 24px 16px', padding: '10px 16px', border: '1px solid', borderRadius: 4, background: '#0f0f1a' },
  noSensor: { margin: '0 24px 16px', padding: '12px 16px', background: '#1a1a2e', color: '#888', fontSize: 13, fontFamily: 'monospace', lineHeight: 1.6, borderRadius: 4 },
  checkinNow: { display: 'block', margin: '0 24px 16px', width: 'calc(100% - 48px)', background: '#f97316', color: '#000', border: 'none', borderRadius: 4, padding: '16px', fontSize: 16, fontWeight: 900, cursor: 'pointer', letterSpacing: 1, fontFamily: 'monospace' },
  checkedIn: { margin: '0 24px 16px', color: '#4ade80', fontFamily: 'monospace', fontSize: 14, textAlign: 'center' },
  dayMessage: { margin: '0 24px', color: '#666', fontFamily: 'monospace', fontSize: 13, textAlign: 'center', lineHeight: 1.6 },
  blocked: { minHeight: '100vh', background: '#1a0000', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: "'Georgia', serif" },
  blockedContent: { padding: 32, textAlign: 'center', maxWidth: 380 },
  blockedIcon: { fontSize: 72, color: '#ef4444', lineHeight: 1, marginBottom: 16 },
  blockedTitle: { fontSize: 52, fontWeight: 900, color: '#ef4444', letterSpacing: 10, margin: '0 0 20px' },
  blockedMsg: { color: '#ccc', fontSize: 16, lineHeight: 1.7, marginBottom: 24 },
  blockedRule: { background: '#2a0000', border: '1px solid #ef4444', color: '#ef4444', padding: '12px 20px', fontFamily: 'monospace', fontSize: 14, marginBottom: 24, borderRadius: 4 },
  blockedInstruct: { color: '#888', fontFamily: 'monospace', fontSize: 13, marginBottom: 24 },
  tiltMeter: { background: '#0a0000', padding: 16, borderRadius: 4 },
  tiltLabel: { color: '#ccc', fontFamily: 'monospace', fontSize: 13, marginBottom: 8 },
  tiltBarOuter: { background: '#2a0000', borderRadius: 4, height: 12, overflow: 'hidden' },
  tiltBarInner: { height: '100%', borderRadius: 4, transition: 'width 0.3s, background 0.3s' },
  tiltHint: { color: '#666', fontFamily: 'monospace', fontSize: 11, marginTop: 6 },
  checkin: { minHeight: '100vh', background: '#0a0a0f', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: "'Georgia', serif" },
  checkinCard: { background: '#0f0f1a', border: '1px solid #f97316', padding: 32, maxWidth: 360, width: '90%', textAlign: 'center', borderRadius: 4 },
  checkinEmoji: { fontSize: 48, marginBottom: 16 },
  checkinTitle: { color: '#fff', fontSize: 24, fontWeight: 700, margin: '0 0 12px' },
  checkinMsg: { color: '#aaa', fontSize: 15, lineHeight: 1.6, marginBottom: 24 },
  checkinVow: { background: '#1a1a2e', padding: '16px 20px', marginBottom: 24, borderRadius: 4 },
  vowText: { color: '#ccc', fontStyle: 'italic', margin: 0, lineHeight: 1.7, fontSize: 14 },
  checkinBtn: { display: 'block', width: '100%', background: '#f97316', color: '#000', border: 'none', padding: '16px', fontSize: 16, fontWeight: 900, cursor: 'pointer', letterSpacing: 1, fontFamily: 'monospace', marginBottom: 12, borderRadius: 4 },
  backBtn: { background: 'none', border: '1px solid #333', color: '#666', padding: '12px 24px', cursor: 'pointer', fontFamily: 'monospace', fontSize: 13, borderRadius: 4 },
  stats: { minHeight: '100vh', background: '#0a0a0f', color: '#fff', fontFamily: "'Georgia', serif", padding: 24, maxWidth: 420, margin: '0 auto' },
  statsBack: { background: 'none', border: 'none', color: '#f97316', cursor: 'pointer', fontSize: 15, marginBottom: 24, padding: 0 },
  statsTitle: { fontSize: 28, fontWeight: 700, marginBottom: 24 },
  statsGrid: { display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12, marginBottom: 32 },
  statBox: { background: '#0f0f1a', border: '1px solid #1a1a2e', padding: 16, textAlign: 'center', borderRadius: 4 },
  statNum: { fontSize: 32, fontWeight: 900, color: '#f97316' },
  statLbl: { color: '#666', fontFamily: 'monospace', fontSize: 12, marginTop: 4 },
  milestoneTitle: { color: '#aaa', fontSize: 14, fontFamily: 'monospace', letterSpacing: 2, textTransform: 'uppercase', marginBottom: 16 },
  milestones: { display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 40 },
  milestone: { background: '#0f0f1a', padding: '12px 16px', display: 'flex', alignItems: 'center', gap: 12, borderRadius: 4, border: '1px solid #1a1a2e' },
  mIcon: { fontSize: 20 },
  mLabel: { flex: 1, fontFamily: 'monospace', fontSize: 14, color: '#ccc' },
  mCheck: { color: '#4ade80', fontWeight: 'bold' },
  resetBtn: { background: 'none', border: '1px solid #333', color: '#555', padding: '12px 24px', cursor: 'pointer', fontFamily: 'monospace', fontSize: 13, borderRadius: 4, display: 'block', margin: '0 auto' }
}
