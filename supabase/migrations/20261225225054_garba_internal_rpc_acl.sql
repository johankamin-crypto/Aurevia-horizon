-- GARBA : trois fonctions SECURITY DEFINER internes ne sont pas des RPC publiques.
-- Les deux triggers existants sont conservés sans changement. Les fonctions admin
-- SECURITY DEFINER (même propriétaire) appellent toujours log_admin_action ; les
-- appels directs depuis les rôles applicatifs sont bloqués. Aucune donnée changée.
revoke execute on function public.assets_emit_events() from public, anon, authenticated;
revoke execute on function public.asset_details_audit_composition() from public, anon, authenticated;
revoke execute on function public.log_admin_action(text,text,text,jsonb) from public, anon, authenticated;
