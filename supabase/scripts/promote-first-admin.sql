-- =============================================================================
-- Aurevia Horizon — promotion du PREMIER compte administrateur
--
-- Quand : une seule fois, après les 7 migrations, le seed et la première
--         connexion du futur admin (son profil est créé à l'inscription).
-- Où    : Supabase > SQL Editor (rôle postgres). Jamais depuis l'application.
-- Sûreté :
--   - refuse si un administrateur existe déjà (les suivants se nomment depuis
--     l'application via admin_set_user_role(), tracé dans admin_audit_logs) ;
--   - refuse si l'adresse ne correspond à aucun compte, ou à plusieurs ;
--   - écrit une ligne dans admin_audit_logs (journal en ajout seul).
-- Remplacer UNIQUEMENT l'adresse e-mail ci-dessous.
-- =============================================================================
do $$
declare
  v_email constant text := 'vous@exemple.com';   -- <-- adresse du futur admin
  v_id    uuid;
  v_old   text;
  v_count int;
begin
  if exists (select 1 from public.profiles where role = 'admin') then
    raise exception 'Un administrateur existe déjà : utilisez admin_set_user_role() depuis /admin.';
  end if;

  select count(*) into v_count from auth.users where lower(email) = lower(v_email);
  if v_count <> 1 then
    raise exception 'Adresse % : % compte(s) trouvé(s). Le futur admin doit d''abord se connecter une fois.', v_email, v_count;
  end if;

  select p.id, p.role into v_id, v_old
    from public.profiles p join auth.users u on u.id = p.id
   where lower(u.email) = lower(v_email)
   for update of p;
  if v_id is null then
    raise exception 'Profil introuvable pour % (inscription incomplète ?).', v_email;
  end if;

  update public.profiles set role = 'admin' where id = v_id;

  -- Acteur « système » (uuid nul) : aucune session admin n'existait encore
  insert into public.admin_audit_logs (admin_id, action, target_type, target_id, payload_json)
  values ('00000000-0000-0000-0000-000000000000', 'user.role_bootstrap', 'profile', v_id::text,
          jsonb_build_object('from', v_old, 'to', 'admin', 'via', 'sql_editor'));

  raise notice 'Compte % promu administrateur (profil %). Aucun abonnement Stripe n''est nécessaire.', v_email, v_id;
end $$;

-- Vérification
select p.id, u.email, p.role, p.subscription_tier, p.subscription_status
  from public.profiles p join auth.users u on u.id = p.id
 where p.role = 'admin';
