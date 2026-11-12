const api = process.env.API_URL;
const login = await fetch(`${api}/api/auth/login`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: 'admin@unithrift.edu.ph', password: process.env.ADMIN_PASSWORD ?? 'AdminPassword123!' }) });
const tok = (await login.json()).accessToken;
for (const p of ['/api/reports/orders-funnel?days=30', '/api/reports/overview', '/api/health']) {
  const t = Date.now();
  const r = await fetch(`${api}${p}`, { headers: { Authorization: `Bearer ${tok}` }, signal: AbortSignal.timeout(120000) }).catch((e) => ({ status: String(e) }));
  console.log(p, r.status, Date.now() - t, 'ms');
}
