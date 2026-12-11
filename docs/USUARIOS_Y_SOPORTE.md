# Cuenta de piloto y soporte privado

## Cómo se identifica un piloto

- El **nombre de usuario** tiene entre 3 y 24 caracteres. Empieza por una letra ASCII o un número; el resto admite letras ASCII, números y guiones bajos. No distingue mayúsculas de minúsculas. Se usa una contraseña de al menos ocho caracteres.
- Supabase Auth utiliza internamente un identificador de correo sintético bajo un dominio reservado. No es un buzón real ni se muestra al jugador o en el ranking. No se envían correos de alta ni enlaces nativos para recuperar la cuenta.
- La cuenta y el invitado guardan sus datos por separado. Sin conexión de cuenta puedes jugar en solitario, en el mismo teclado o en LAN. Para Internet necesitas iniciar sesión.
- **Taquilla** permite combinar colores, estampados y formas en una vista previa gratis. Las opciones adicionales se desbloquean con neones antes de equiparlas. Los conjuntos previamente obtenidos se conservan. **Mejoras** guarda los niveles de salida comprados con neones. Al usar cuenta, ambos dependen de las migraciones de Supabase del entorno.

## Configurar acceso por usuario

1. Usa un proyecto Supabase de desarrollo dedicado al juego. Si un proyecto existente tiene cuentas que usen correos reales, acuerda cómo conservar su acceso **antes de cambiar el alta**.
2. Aplica las [migraciones del proyecto](../supabase/migrations/) en orden. La migración de usuario [`202612100002_username_only.sql`](../supabase/migrations/202612100002_username_only.sql) crea el filtro de alta y evita que una cuenta cambie o reasigne su identificador.
3. Configura Supabase Auth para acceso con email/contraseña. En **Auth Hooks → Before User Created**, activa la función `public.neon_before_user_created`. Solo después de comprobar que funciona, desactiva **Confirm email** en el entorno de desarrollo.
4. Verifica el alta por nombre de usuario y el rechazo de correos reales o nombres duplicados. Comprueba que un cambio de email desde la API no permite abandonar ni reasignar el identificador de piloto. Si el proveedor no puede garantizarlo, no actives esta modalidad en producción.
5. Completa la [prueba de aceptación online](../TESTING.md#aceptación-manual-online) antes de publicar cambios de cuenta, taquilla o salas.

## Recuperar el acceso

En **Piloto invitado → Olvidé mi contraseña**, el jugador indica su nombre de usuario y un correo donde recibir respuesta. El formulario **nunca pide ni envía contraseñas** y no restablece claves automáticamente. Verifica la titularidad antes de ayudar a recuperar una cuenta.

Para activarlo, configura el identificador público del formulario de Formspree en `NEON_SUPPORT_FORM_ID`. El buzón de destino se configura y verifica **solo** en el panel privado de Formspree; no se añade al repositorio, al endpoint público ni al código del navegador. Si no hay ID configurado, el formulario no envía nada. Activa los filtros contra spam y comprueba la entrega con datos sintéticos autorizados.

Ejecuta `node --test tests/username.test.cjs tests/locker.test.cjs` para revisar la validación y la persistencia de la taquilla. Estas pruebas no confirman por sí solas una entrega de Formspree ni una sesión de Supabase real.
