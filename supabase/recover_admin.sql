-- FRBacktest: Admin-Account wiederherstellen/erstellen.
--
-- Umgeht den E-Mail-Versand (und damit das "email rate limit exceeded"):
-- das Konto wird direkt in auth.users mit email_confirmed_at = now() angelegt,
-- es ist also SOFORT bestätigt und login-fähig. Das Profil (inkl. Admin-Rolle)
-- entsteht automatisch über den on_auth_user_created-Trigger und wird danach
-- auf admin/elite gesetzt.
--
-- ACHTUNG: Das Passwort hier steht im Klartext in diesem SQL. Nach der
-- Wiederherstellung im Dashboard (Account -> Password) ändern.
--
-- Sicher: mehrfach ausführbar (löscht vorher eventuelle Reste derselben E-Mail).

delete from auth.users where email = 'muhammad18hd@gmail.com';

insert into auth.users (
  id, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data,
  aud, role, created_at, updated_at, is_sso_user
)
values (
  gen_random_uuid(),
  'muhammad18hd@gmail.com',
  crypt('DEIN_PASSWORT_HIER', gen_salt('bf')),
  now(),
  jsonb_build_object('provider', 'email', 'providers', array['email']),
  jsonb_build_object('display_name', 'Mo'),
  'authenticated', 'authenticated', now(), now(), false
);

update public.profiles
   set role = 'admin', plan = 'elite', display_name = 'Mo'
 where email = 'muhammad18hd@gmail.com';
