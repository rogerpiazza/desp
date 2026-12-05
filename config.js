// Configuração pública do Supabase.
// A "anon key" (ou "publishable key") é pública por design: quem protege os dados é o login + RLS (veja supabase/setup.sql).
// NUNCA coloque aqui a chave "service_role" / "secret".
window.DESP_CONFIG = {
  supabaseUrl: 'https://mceoeeyzxvfubvyvrqrn.supabase.co',      // ex.: 'https://abcdefgh.supabase.co'
  supabaseAnonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1jZW9lZXl6eHZmdWJ2eXZycXJuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY0MzEzMDYsImV4cCI6MjExMjAwNzMwNn0.8hNkdJjYcFGVIiMpNrKYZFhEtcsoPRCEkINRd6HOfNU',  // ex.: 'eyJhbGciOi…' ou 'sb_publishable_…'
};
