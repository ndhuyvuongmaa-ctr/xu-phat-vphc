// Chế độ THẬT (Supabase). Cùng giao diện với api-gia-lap.js.
// Cấu hình lấy từ web/cau-hinh.json: { "che_do": "supabase", "supabase_url": "...", "supabase_khoa_cong_khai": "..." }.
// Khoá công khai (publishable/anon) của Supabase được thiết kế để nằm ở trình duyệt; bảo vệ dữ liệu là việc của RLS ở migrations/004.
// supabase-js KHÔNG nạp từ CDN: bản dựng (dev/dung-dist.mjs) chép đúng bản cố định trong package-lock vào vendor/supabase.js
// và ghi mã băm SHA-384 vào cau-hinh.json (supabase_js_sha384) để trình duyệt kiểm khi nạp.

import { mayChuSong, laLoiMatNoi, loiMayTat } from './may-chu-tat.js';

const BANG_DOC = new Set(['kh_kiem_tra', 'cuoc_kiem_tra', 'phu_luc_ky', 'phu_luc_gui', 'sao_luu_nhat_ky', 'bao_mat_ghi_chu', 'linh_vuc', 'loai_han', 'ngay_nghi', 'nhac_mail_don_vi', 'don_vi', 'tai_khoan', 'vu', 'lan_nop', 'ma_vu_cap', 'de_nghi', 'nhat_ky', 'moc_khoa', 'bao_cao_ngoai', 'danh_muc_hanh_vi', 'cau_hinh']);

function napSupabaseJs(cfg) {
  if (window.supabase?.createClient) return Promise.resolve(window.supabase);
  return new Promise((xong, loi) => {
    const s = document.createElement('script');
    s.src = new URL('./vendor/supabase.js', import.meta.url).href;
    if (cfg.supabase_js_sha384) { s.integrity = `sha384-${cfg.supabase_js_sha384}`; s.crossOrigin = 'anonymous'; }
    s.onload = () => (window.supabase?.createClient ? xong(window.supabase) : loi(new Error('supabase-js nạp xong nhưng không thấy createClient')));
    s.onerror = () => loi(new Error('Không nạp được vendor/supabase.js (sai đường dẫn hoặc mã băm không khớp)'));
    document.head.append(s);
  });
}

export async function taoApiSupabase(cfg) {
  if (!cfg.supabase_url || !cfg.supabase_khoa_cong_khai) throw new Error('Thiếu supabase_url hoặc supabase_khoa_cong_khai trong cau-hinh.json');
  // XP-L1a: máy chủ tự host không chạy 24/7 → kiểm trước, tắt thì báo rõ (không đợi lỗi kỹ thuật)
  if (!(await mayChuSong(cfg.supabase_url, cfg.supabase_khoa_cong_khai))) throw loiMayTat();
  const { createClient } = await napSupabaseJs(cfg);
  const sb = createClient(cfg.supabase_url, cfg.supabase_khoa_cong_khai, { auth: { detectSessionInUrl: true, persistSession: true } });
  const loi = (e) => { if (e) { if (laLoiMatNoi(e)) throw loiMayTat(); throw new Error(e.message || String(e)); } };

  return {
    che_do: 'supabase',
    async dangNhap() {
      // Quay lại đúng trang này (không kèm #…); đường dẫn gốc có thể là /xu-phat-vphc/ trên GitHub Pages
      // prompt=select_account: Google LUÔN hiện màn chọn tài khoản → điện thoại đổi được tài khoản (XP-R4)
      const { error } = await sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + location.pathname, queryParams: { prompt: 'select_account' } } });
      loi(error);
    },
    // Xoá phiên trên máy này (scope local) rồi về trang đăng nhập
    async dangXuat() { loi((await sb.auth.signOut({ scope: 'local' })).error); },
    emailHienTai: () => null,

    async nguoiDung() {
      const { data, error } = await sb.auth.getUser();
      if (error && laLoiMatNoi(error)) throw loiMayTat();   // đừng báo nhầm "chưa đăng nhập" khi máy tắt
      const email = data?.user?.email?.toLowerCase();
      if (!email) return null;
      const r = await sb.from('tai_khoan').select('*').eq('email', email).maybeSingle();
      loi(r.error);
      return r.data || { email, vai: null, don_vi: null, khong_co_tai_khoan: true };
    },

    async lay(bang, { sapXep, giamDan = false, gioiHan } = {}) {
      if (!BANG_DOC.has(bang)) throw new Error(`Bảng không được đọc: ${bang}`);
      let q = sb.from(bang).select('*');
      if (sapXep) q = q.order(sapXep, { ascending: !giamDan });
      q = q.limit(gioiHan || 5000);
      const r = await q;
      loi(r.error);
      return r.data;
    },

    async rpc(ten, tham = {}) {
      const r = await sb.rpc(ten, tham);
      loi(r.error);
      return r.data;
    },
  };
}
