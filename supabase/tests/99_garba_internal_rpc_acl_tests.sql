-- Ne crée ni compte ni donnée : vérifie les ACL finales et le maintien des triggers.
DO $$
DECLARE f text;
BEGIN
  FOREACH f IN ARRAY ARRAY['public.assets_emit_events()','public.asset_details_audit_composition()','public.log_admin_action(text,text,text,jsonb)'] LOOP
    IF has_function_privilege('authenticated', f, 'EXECUTE') OR has_function_privilege('anon', f, 'EXECUTE') THEN
      RAISE EXCEPTION 'Accès RPC interne inattendu : %', f;
    END IF;
  END LOOP;
  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname='assets_emit_events_trg' AND NOT tgisinternal AND tgenabled <> 'D') OR
     NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname='asset_details_audit_composition_trg' AND NOT tgisinternal AND tgenabled <> 'D') THEN
     RAISE EXCEPTION 'Trigger métier absent ou désactivé';
  END IF;
  RAISE NOTICE 'OK fonctions internes non exécutables directement, triggers conservés';
END $$;
