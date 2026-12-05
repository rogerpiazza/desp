// Configuração pública do Supabase.
// A "anon key" (ou "publishable key") é pública por design: quem protege os dados é o login + RLS (veja supabase/setup.sql).
// NUNCA coloque aqui a chave "service_role" / "secret".
window.DESP_CONFIG = {
  supabaseUrl: '',      // ex.: 'https://abcdefgh.supabase.co'
  supabaseAnonKey: '',  // ex.: 'eyJhbGciOi…' ou 'sb_publishable_…'
};
