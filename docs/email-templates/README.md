# Modèles d'e-mail Supabase Auth — Aurévia Horizon

Fichier : `supabase-auth-magic-link.html` (fr / en / es selon `{{ .Data.locale }}`, français par défaut).

À coller dans Supabase → Authentication → Emails → Templates, **dans les deux modèles** :
- **Magic Link** (connexion d'un compte existant) ;
- **Confirm signup** (premier lien d'un nouveau compte).

Sujet (identique pour les deux, le sujet ne dépend pas de la langue) :
`Votre lien de connexion · Your sign-in link · Su enlace de acceso`

Pré-requis : un SMTP personnalisé (Resend, point 5). Avec l'expéditeur par défaut de Supabase,
les modèles ne sont pas modifiables et les envois sont fortement limités.

Le lien utilise `token_hash` (`type=email`), vérifié par `/auth/callback` : il fonctionne même
s'il est ouvert sur un autre appareil ou navigateur que celui de la demande.

Limite connue : `{{ .Data.locale }}` est la langue enregistrée à la **création** du compte.
Un membre qui change ensuite de langue dans l'application reçoit encore ses e-mails de
connexion dans sa langue d'inscription (les e-mails d'alertes, eux, suivent le profil).
