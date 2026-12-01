# Sanfe · Equipo Alevín

Aplicación estática para el equipo Alevín de Sanfe.

## Publicación e instalación

GitHub Pages sirve `index.html` con HTTPS. En iPhone, abre la URL publicada desde Safari y usa **Compartir → Añadir a pantalla de inicio**. En Android, también puedes descargar `Sanfe-movil.zip` y abrir `Sanfe-android.html` con Chrome.

El workflow `.github/workflows/deploy-pages.yml` compila y publica la web en GitHub Pages al subir cambios a `main` o `master`. Para activarlo, configura GitHub Pages del repositorio con **Build and deployment → Source: GitHub Actions**. La URL aparece en **Settings → Pages** y en la ejecución del workflow **Deploy website to GitHub Pages**.

El APK local se genera con `npm run android:apk` y queda en `android/app/build/outputs/apk/debug/app-debug.apk`. También se compila con GitHub Actions: tras subir los cambios al repositorio, abre **Actions → Build Android APK** y descarga el artefacto `sanfe-android-apk` de la ejecución más reciente. Es un APK debug instalable para pruebas; para publicarlo en Google Play hace falta generar y proteger una clave de firma release.

## Datos y acceso

Las fotos y eventos se guardan en el almacenamiento local del navegador. Las marcas de asistencia también se guardan localmente y se envían a la hoja compartida al pulsar **Confirmar**. El código del modo entrenador está en JavaScript del cliente, así que no protege datos confidenciales ni debe considerarse autenticación segura.

## Gestión del equipo

En **Convocatoria**, el entrenador gestiona por separado Fútbol 7 y fútbol sala; un jugador puede estar en ambas listas. Los no convocados admiten motivo libre y la fecha/hora de citación se guarda por partido. Padres y jugadores tienen vista de solo lectura. En **La plantilla**, el entrenador edita los partidos jugados y puede marcar o retirar el MVP; el distintivo dorado es visible para todos.

## Sincronización de partidos y calendario

La clasificación y el calendario oficial de la RFAF se sincronizan automáticamente cada 15 minutos mediante GitHub Actions y también se pueden actualizar manualmente desde **Actions → Sync RFAF standings → Run workflow**. El sincronizador comprueba que los marcadores de Sanfe coincidan con el balance oficial antes de publicar, y actualiza también los datos iniciales de la app. Cuando cambian los datos, el workflow los publica en la app; la versión web/PWA vuelve a consultarlos al abrirse, al recuperar el foco y cada 15 minutos mientras está abierta. Los partidos de Sanfe con fecha de hoy o anterior no se muestran como próximos.

Las sesiones de entrenamiento vencidas avanzan semanalmente en el calendario y en asistencia; al abrir o volver a la app se corrigen fechas que hayan quedado atrás. La PWA instalada desde una dirección HTTPS recibe las actualizaciones automáticamente y conserva la última clasificación/calendario disponible sin conexión. Cualquier página abierta como archivo local (`file://`), incluido `index.html` o `Sanfe-android.html`, muestra la última copia integrada, pero no puede consultar Internet en directo; para sincronización automática usa la versión alojada por HTTPS.

## Confirmación de asistencia

La plantilla, las estadísticas, las convocatorias, el calendario, la galería y las asistencias se comparten entre dispositivos mediante las pestañas `Datos compartidos` y `Asistencias` del Google Sheet indicado en `app.js`. Para activarlo, abre ese documento, entra en **Extensiones → Apps Script**, sustituye el código por `apps-script/Code.gs` y actualiza el despliegue web existente como aplicación ejecutada como tú (así se conserva la URL). La app pedirá la URL `/exec` una vez en cada dispositivo; al conectarse, cargará los cambios compartidos y publicará automáticamente las modificaciones del entrenador.

El despliegue debe permitir acceso a la aplicación web desde el navegador de la app. La URL queda guardada en el almacenamiento local de cada dispositivo. Como la app es estática y no tiene autenticación de servidor, cualquiera que conozca esa URL puede modificar los datos compartidos; compártela solo con el equipo. Cada confirmación de asistencia actualiza las filas existentes por fecha y dorsal, y añade solo las que falten.