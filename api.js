// Chọn bộ nối dữ liệu theo web/cau-hinh.json: "gia_lap" (PGlite trong trình duyệt) hoặc "supabase".
export async function khoiTaoApi() {
  let cfg = { che_do: 'gia_lap' };
  try {
    const r = await fetch(new URL('./cau-hinh.json', import.meta.url), { cache: 'no-store' });
    if (r.ok) cfg = { ...cfg, ...(await r.json()) };
  } catch { /* dùng mặc định */ }
  const ep = new URLSearchParams(location.search).get('che_do');
  if (ep === 'gia_lap') cfg.che_do = 'gia_lap';
  if (cfg.che_do === 'supabase') return (await import('./api-supabase.js')).taoApiSupabase(cfg);
  return (await import('./api-gia-lap.js')).taoApiGiaLap({ luu: new URLSearchParams(location.search).has('luu') });
}
