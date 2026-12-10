-- Add hook before disabling email confirmation; register it in Auth Hooks.
CREATE FUNCTION public.neon_before_user_created(event jsonb)
RETURNS jsonb LANGUAGE sql STABLE SET search_path = '' AS $$
 SELECT CASE
  WHEN (event->'user'->>'email') ~ '^[a-z0-9][a-z0-9_]{2,23}@pilots[.]neon-survivor[.]example[.]com$'
   AND (event->'user'->'user_metadata'->>'display_name') =
       split_part(event->'user'->>'email', '@', 1)
  THEN '{}'::jsonb
  ELSE jsonb_build_object('error',jsonb_build_object('http_code',400,'message','Regístrate con un nombre de usuario desde NEON SURVIVOR.'))
 END
$$;
REVOKE EXECUTE ON FUNCTION public.neon_before_user_created(jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.neon_before_user_created(jsonb) TO supabase_auth_admin;
-- A player identifier must not be changed through the Auth email-change flow.
CREATE FUNCTION neon_private.neon_preserve_pilot_login()
RETURNS trigger LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
 IF (pg_catalog.split_part(COALESCE(OLD.email,''),'@',2) = 'pilots.neon-survivor.example.com'
     OR pg_catalog.split_part(COALESCE(NEW.email,''),'@',2) = 'pilots.neon-survivor.example.com'
     OR pg_catalog.split_part(COALESCE(NEW.email_change,''),'@',2) = 'pilots.neon-survivor.example.com')
    AND (NEW.email IS DISTINCT FROM OLD.email
      OR (NEW.email_change IS DISTINCT FROM OLD.email_change AND COALESCE(NEW.email_change,'') <> ''))
 THEN
  RAISE EXCEPTION 'El identificador de piloto no se puede cambiar';
 END IF;
 RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION neon_private.neon_preserve_pilot_login() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER neon_preserve_pilot_login
BEFORE UPDATE OF email, email_change ON auth.users
FOR EACH ROW EXECUTE FUNCTION neon_private.neon_preserve_pilot_login();
