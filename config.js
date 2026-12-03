/* ============================================================================
   Supabase 连接配置（此文件会随站点一起公开，anon key 本身即公开凭据）
   ----------------------------------------------------------------------------
   - 从 Supabase 控制台 Project Settings → API 取得：
       Project URL       -> supabaseUrl
       anon public key   -> supabaseAnonKey
   - 留空时前端会自动回落到本机 Node 服务（/api/auth），便于本地开发。
   - 千万不要把 service_role key 写在这里。
   ========================================================================== */
window.SITE_CONFIG = {
  supabaseUrl: '',
  supabaseAnonKey: ''
};
