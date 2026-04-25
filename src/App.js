import { useEffect, useState } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';
import axios from 'axios';

const FRED_API_KEY = 'e52ef0ed9efe4f92bfb2581917602f0d';
const PROXY = 'https://corsproxy.io/?';

const card = {
  backgroundColor: '#111',
  border: '1px solid #222',
  borderRadius: '12px',
  padding: '24px',
  marginBottom: '24px'
};

const learnSections = [
  {
    id: 1,
    title: 'What is SOFR?',
    emoji: '📊',
    body: [
      'Every night, thousands of banks and institutions borrow cash from each other overnight using US Treasuries as collateral. Every single one of those trades has its own rate.',
      'The New York Fed takes all those trades, calculates the volume-weighted median, and publishes one number the next morning. That number is SOFR — Secured Overnight Financing Rate.',
      'Think of it like the average petrol price across every gas station in a city, published the next morning. Each station has its own price. SOFR is the citywide average.',
      'SOFR replaced LIBOR in 2023. Why? LIBOR was banks guessing what they thought they would pay. SOFR is actual real transactions. Much harder to manipulate.'
    ],
    video: { id: 'dflBpGRDL6s', label: 'What is SOFR? — 5 min explainer' },
    analogy: 'SOFR = average petrol price across the whole city. Each repo trade = one gas station.'
  },
  {
    id: 2,
    title: 'What is Repo?',
    emoji: '🔄',
    body: [
      'Repo is short for repurchase agreement. It sounds complicated. It is not.',
      'You need cash overnight. I need a safe place to park my cash overnight. So we do a deal — you give me your Treasury bond, I give you cash. Tomorrow morning you give me the cash back plus a small interest payment, and I return your bond.',
      'That interest rate = the repo rate. The full all-in rate on the transaction.',
      'This is how banks, hedge funds, and institutions fund themselves every single day. It is the plumbing of financial markets. Most people never see it. It never stops running.',
      'When repo markets break — like September 2019 — the whole system feels it. Overnight rates spiked to 10%. The Fed had to inject billions to calm things down.'
    ],
    video: { id: 'gzCkXNrjFQM', label: 'WSJ: How $1 Trillion Moves Overnight — 4 min' },
    analogy: 'Repo = you give me your house as collateral, I give you cash for the night, tomorrow we swap back plus a small fee.'
  },
  {
    id: 3,
    title: 'How Does a Prime Desk Make Money?',
    emoji: '💰',
    body: [
      'Simple. Borrow cheap, lend expensive. Pocket the difference.',
      'A hedge fund needs to borrow $500M overnight to fund their positions. They come to a prime broker. The desk lends them the cash at say 3.72%.',
      'But the desk does not use its own money. It funds itself in the repo market at roughly SOFR — say 3.63%.',
      'The 0.09% difference across $500M = $450,000. Per day. Across billions in client balances, that spread is serious revenue.',
      'The risk? Quarter end. Every March, June, September, December — banks pull back their balance sheets. Funding costs jump. The spread compresses. This is why the SOFR 30-day chart matters — you can see quarter end pressure building before it hits.'
    ],
    video: { id: 'BbHheJwOiPQ', label: 'The Repo Market Explained — 3 min' },
    analogy: 'Desk borrows at 3.63% → lends to client at 3.72% → pockets 0.09% x billions = real money.'
  },
  {
    id: 4,
    title: 'What is the Yield Curve?',
    emoji: '📈',
    body: [
      'The yield curve plots interest rates across different maturities — 3 months, 2 years, 5 years, 10 years, 30 years.',
      'Each point answers one question: what does the market demand to lend money for that long?',
      'Normally long-term rates are higher than short-term rates. You want more compensation for locking up your money for 30 years vs overnight. That is a normal curve — upward sloping.',
      'When short-term rates are higher than long-term rates, the curve inverts. The market is saying: things are bad right now, but we expect rates to fall because the economy will slow down.',
      'Every recession in the last 50 years was preceded by an inverted yield curve. Not a perfect signal. But the most reliable one we have.'
    ],
    video: { id: 'ofcSPqaRs88', label: 'The Yield Curve Explained — Normal vs Inverted' },
    analogy: 'Normal curve = upward slope, economy healthy. Inverted curve = short rates > long rates, recession signal.'
  },
  {
    id: 5,
    title: 'How to Read This Dashboard',
    emoji: '🖥️',
    body: [
      '1. SOFR Rate — Is overnight funding cheap or expensive? Stable or moving fast?',
      '2. 2Y/10Y Spread — Positive = normal. Negative = inverted = watch out.',
      '3. 2Y Treasury — Where markets expect the Fed to be over the next 2 years. Most sensitive to Fed policy.',
      '4. 10Y Treasury — Benchmark for mortgages, corporate bonds, long-term loans. Reflects growth and inflation expectations.',
      'Then check the SOFR 30-day trend. Is it drifting up or down? A spike around quarter end is normal. A spike mid-month means something is stressed.'
    ],
    video: null,
    analogy: 'SOFR = the pulse right now. Yield curve = the road ahead. Together they tell you if markets are calm or stressed.'
  }
];

function CurveLabel({ shape }) {
  const colors = { Normal: '#00ff88', Flat: '#ffcc00', Inverted: '#ff4444' };
  const desc = {
    Normal: 'Long-term rates > Short-term rates. Economy healthy.',
    Flat: 'Rates similar across maturities. Uncertainty ahead.',
    Inverted: 'Short-term rates > Long-term rates. Recession signal.'
  };
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
      <span style={{ color: colors[shape], fontSize: '28px', fontWeight: 'bold' }}>{shape}</span>
      <span style={{ color: '#888', fontSize: '14px' }}>{desc[shape]}</span>
    </div>
  );
}

function StatCard({ label, value, sub, color }) {
  return (
    <div style={{ ...card, flex: 1, minWidth: '180px' }}>
      <div style={{ color: '#888', fontSize: '13px', marginBottom: '8px' }}>{label}</div>
      <div style={{ color: color || '#00ff88', fontSize: '32px', fontWeight: 'bold' }}>{value}</div>
      {sub && <div style={{ color: '#555', fontSize: '12px', marginTop: '6px' }}>{sub}</div>}
    </div>
  );
}

const CustomDot = (props) => {
  const { cx, cy, payload } = props;
  return (
    <g>
      <circle cx={cx} cy={cy} r={5} fill="#00ff88" />
      <text x={cx} y={cy - 12} textAnchor="middle" fill="#00ff88" fontSize={12}>{payload.rate}%</text>
    </g>
  );
};

function VideoButton({ video }) {
  if (!video) return null;
  return (
    <div style={{ marginTop: '24px' }}>
      <p style={{ color: '#888', fontSize: '13px', marginBottom: '10px' }}>WATCH</p>
      <a
        href={"https://www.youtube.com/watch?v=" + video.id}
        target="_blank"
        rel="noopener noreferrer"
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '10px',
          backgroundColor: '#1a0000',
          border: '1px solid #ff4444',
          borderRadius: '8px',
          padding: '12px 20px',
          color: '#ff4444',
          textDecoration: 'none',
          fontSize: '14px',
          fontFamily: 'sans-serif',
          fontWeight: 'bold'
        }}
      >
        Watch on YouTube: {video.label}
      </a>
    </div>
  );
}

function LearnTab() {
  const [active, setActive] = useState(1);
  const section = learnSections.find(s => s.id === active);

  return (
    <div>
      <p style={{ color: '#888', marginBottom: '24px', fontSize: '14px' }}>
        Real explanations from someone who works in these markets. No jargon. No textbook definitions.
      </p>
      <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '32px' }}>
        {learnSections.map(s => (
          <button
            key={s.id}
            onClick={() => setActive(s.id)}
            style={{
              padding: '10px 16px',
              borderRadius: '8px',
              border: '1px solid',
              borderColor: active === s.id ? '#00ff88' : '#333',
              backgroundColor: active === s.id ? '#001a0e' : '#111',
              color: active === s.id ? '#00ff88' : '#888',
              cursor: 'pointer',
              fontSize: '13px',
              fontFamily: 'sans-serif'
            }}
          >
            {s.emoji} {s.title}
          </button>
        ))}
      </div>
      <div style={card}>
        <h2 style={{ color: '#fff', marginBottom: '16px' }}>{section.emoji} {section.title}</h2>
        {section.body.map((para, i) => (
          <p key={i} style={{ color: '#ccc', lineHeight: '1.8', marginBottom: '16px', fontSize: '15px' }}>{para}</p>
        ))}
        <div style={{ backgroundColor: '#0a1f13', border: '1px solid #00ff8833', borderRadius: '8px', padding: '16px', marginTop: '24px' }}>
          <span style={{ color: '#00ff88', fontSize: '13px', fontWeight: 'bold' }}>SIMPLE ANALOGY</span>
          <p style={{ color: '#ccc', margin: '8px 0 0', fontSize: '14px' }}>{section.analogy}</p>
        </div>
        <VideoButton video={section.video} />
      </div>
    </div>
  );
}

export default function App() {
  const [tab, setTab] = useState('dashboard');
  const [yieldCurve, setYieldCurve] = useState([]);
  const [sofr, setSofr] = useState(null);
  const [sofrHistory, setSofrHistory] = useState([]);
  const [curveShape, setCurveShape] = useState('');
  const [spread, setSpread] = useState(null);
  const [lastUpdated, setLastUpdated] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => { fetchData(); }, []);

  async function fetchData() {
    try {
      const maturities = [
        { label: '3M', series: 'DGS3MO' },
        { label: '2Y', series: 'DGS2' },
        { label: '5Y', series: 'DGS5' },
        { label: '10Y', series: 'DGS10' },
        { label: '30Y', series: 'DGS30' },
      ];
      const results = await Promise.all(
        maturities.map(m =>
          axios.get(PROXY + 'https://api.stlouisfed.org/fred/series/observations?series_id=' + m.series + '&api_key=' + FRED_API_KEY + '&sort_order=desc&limit=1&file_type=json')
        )
      );
      const curveData = results.map((res, i) => ({
        maturity: maturities[i].label,
        rate: parseFloat(res.data.observations[0].value)
      }));
      setYieldCurve(curveData);
      setLastUpdated(results[0].data.observations[0].date);
      const sofrRes = await axios.get(
        PROXY + 'https://api.stlouisfed.org/fred/series/observations?series_id=SOFR&api_key=' + FRED_API_KEY + '&sort_order=desc&limit=30&file_type=json'
      );
      const sofrObs = sofrRes.data.observations.reverse();
      setSofr(parseFloat(sofrObs[sofrObs.length - 1].value));
      setSofrHistory(sofrObs.map(o => ({ date: o.date.slice(5), value: parseFloat(o.value) })));
      const twoYear = curveData.find(d => d.maturity === '2Y')?.rate;
      const tenYear = curveData.find(d => d.maturity === '10Y')?.rate;
      if (twoYear && tenYear) {
        const sp = (tenYear - twoYear).toFixed(2);
        setSpread(sp);
        if (tenYear > twoYear + 0.5) setCurveShape('Normal');
        else if (Math.abs(tenYear - twoYear) <= 0.5) setCurveShape('Flat');
        else setCurveShape('Inverted');
      }
    } finally {
      setLoading(false);
    }
  }

  const tabStyle = (t) => ({
    padding: '10px 24px',
    borderRadius: '8px',
    border: '1px solid',
    borderColor: tab === t ? '#00ff88' : '#333',
    backgroundColor: tab === t ? '#001a0e' : 'transparent',
    color: tab === t ? '#00ff88' : '#888',
    cursor: 'pointer',
    fontSize: '14px',
    fontFamily: 'sans-serif',
    fontWeight: tab === t ? 'bold' : 'normal'
  });

  if (loading) return (
    <div style={{ backgroundColor: '#0a0a0a', minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#00ff88', fontSize: '20px' }}>
      Fetching live market data...
    </div>
  );

  return (
    <div style={{ padding: '40px', backgroundColor: '#0a0a0a', minHeight: '100vh', color: 'white', fontFamily: 'sans-serif', maxWidth: '1200px', margin: '0 auto' }}>
      <div style={{ marginBottom: '32px' }}>
        <h1 style={{ color: '#00ff88', margin: 0, fontSize: '28px' }}>SOFR & Yield Curve Dashboard</h1>
        <p style={{ color: '#555', margin: '6px 0 16px', fontSize: '13px' }}>Live data via FRED API · Last updated: {lastUpdated}</p>
        <div style={{ display: 'flex', gap: '10px' }}>
          <button style={tabStyle('dashboard')} onClick={() => setTab('dashboard')}>Dashboard</button>
          <button style={tabStyle('learn')} onClick={() => setTab('learn')}>Learn</button>
        </div>
      </div>
      {tab === 'dashboard' && (
        <>
          <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', marginBottom: '8px' }}>
            <StatCard label="SOFR Rate" value={sofr ? sofr + '%' : '—'} sub="Secured Overnight Financing Rate" />
            <StatCard label="2Y/10Y Spread" value={spread ? spread + '%' : '—'} sub={spread > 0 ? 'Positive — no inversion' : 'Negative — inverted'} color={spread > 0 ? '#00ff88' : '#ff4444'} />
            <StatCard label="2Y Treasury" value={yieldCurve.find(d => d.maturity === '2Y')?.rate + '%'} sub="Short end of curve" color="#fff" />
            <StatCard label="10Y Treasury" value={yieldCurve.find(d => d.maturity === '10Y')?.rate + '%'} sub="Long end benchmark" color="#fff" />
          </div>
          <div style={card}>
            <div style={{ marginBottom: '16px' }}>
              <div style={{ color: '#888', fontSize: '13px', marginBottom: '6px' }}>CURVE SHAPE</div>
              {curveShape && <CurveLabel shape={curveShape} />}
            </div>
            <h3 style={{ color: '#fff', marginBottom: '16px' }}>US Treasury Yield Curve</h3>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={yieldCurve}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1a1a1a" />
                <XAxis dataKey="maturity" stroke="#555" />
                <YAxis stroke="#555" domain={['auto', 'auto']} tickFormatter={v => v + '%'} />
                <Tooltip formatter={(v) => [v + '%', 'Yield']} contentStyle={{ backgroundColor: '#111', border: '1px solid #333' }} />
                <Line type="monotone" dataKey="rate" stroke="#00ff88" strokeWidth={2} dot={<CustomDot />} />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <div style={card}>
            <h3 style={{ color: '#fff', marginBottom: '16px' }}>SOFR — Last 30 Days</h3>
            <ResponsiveContainer width="100%" height={250}>
              <LineChart data={sofrHistory}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1a1a1a" />
                <XAxis dataKey="date" stroke="#555" tick={{ fontSize: 11 }} interval={4} />
                <YAxis stroke="#555" domain={['auto', 'auto']} tickFormatter={v => v + '%'} />
                <Tooltip formatter={(v) => [v + '%', 'SOFR']} contentStyle={{ backgroundColor: '#111', border: '1px solid #333' }} />
                <ReferenceLine y={sofr} stroke="#444" strokeDasharray="4 4" />
                <Line type="monotone" dataKey="value" stroke="#4da6ff" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </>
      )}
      {tab === 'learn' && <LearnTab />}
    </div>
  );
}
