// KalTrack service worker — red primero con respaldo en caché (offline total tras la primera visita)
const CACHE = 'kaltrack-v5';
const ASSETS = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './apple-touch-icon.png'];
// fotos de la biblioteca de ejercicios: se guardan para verlas sin señal en el gym (si alguna falla, no bloquea la instalación)
const EX_IMGS = ['./ex2/Ab_Crunch_Machine-0.jpg','./ex2/Ab_Crunch_Machine-1.jpg','./ex2/Barbell_Bench_Press_-_Medium_Grip-0.jpg','./ex2/Barbell_Bench_Press_-_Medium_Grip-1.jpg','./ex2/Barbell_Curl-0.jpg','./ex2/Barbell_Curl-1.jpg','./ex2/Barbell_Deadlift-0.jpg','./ex2/Barbell_Deadlift-1.jpg','./ex2/Barbell_Full_Squat-0.jpg','./ex2/Barbell_Full_Squat-1.jpg','./ex2/Barbell_Hip_Thrust-0.jpg','./ex2/Barbell_Hip_Thrust-1.jpg','./ex2/Barbell_Incline_Bench_Press_-_Medium_Grip-0.jpg','./ex2/Barbell_Incline_Bench_Press_-_Medium_Grip-1.jpg','./ex2/Bench_Dips-0.jpg','./ex2/Bench_Dips-1.jpg','./ex2/Bent-Arm_Dumbbell_Pullover-0.jpg','./ex2/Bent-Arm_Dumbbell_Pullover-1.jpg','./ex2/Bent_Over_Barbell_Row-0.jpg','./ex2/Bent_Over_Barbell_Row-1.jpg','./ex2/Butterfly-0.jpg','./ex2/Butterfly-1.jpg','./ex2/Cable_Rope_Overhead_Triceps_Extension-0.jpg','./ex2/Cable_Rope_Overhead_Triceps_Extension-1.jpg','./ex2/Cable_Crossover-0.jpg','./ex2/Cable_Crossover-1.jpg','./ex2/Cable_Crunch-0.jpg','./ex2/Cable_Crunch-1.jpg','./ex2/Dip_Machine-0.jpg','./ex2/Dip_Machine-1.jpg','./ex2/Dips_-_Chest_Version-0.jpg','./ex2/Dips_-_Chest_Version-1.jpg','./ex2/Dumbbell_Bench_Press-0.jpg','./ex2/Dumbbell_Bench_Press-1.jpg','./ex2/Dumbbell_Bicep_Curl-0.jpg','./ex2/Dumbbell_Bicep_Curl-1.jpg','./ex2/Dumbbell_Flyes-0.jpg','./ex2/Dumbbell_Flyes-1.jpg','./ex2/Dumbbell_Lunges-0.jpg','./ex2/Dumbbell_Lunges-1.jpg','./ex2/Dumbbell_Shoulder_Press-0.jpg','./ex2/Dumbbell_Shoulder_Press-1.jpg','./ex2/Dumbbell_Shrug-0.jpg','./ex2/Dumbbell_Shrug-1.jpg','./ex2/EZ-Bar_Skullcrusher-0.jpg','./ex2/EZ-Bar_Skullcrusher-1.jpg','./ex2/Face_Pull-0.jpg','./ex2/Face_Pull-1.jpg','./ex2/Front_Dumbbell_Raise-0.jpg','./ex2/Front_Dumbbell_Raise-1.jpg','./ex2/Goblet_Squat-0.jpg','./ex2/Goblet_Squat-1.jpg','./ex2/Hack_Squat-0.jpg','./ex2/Hack_Squat-1.jpg','./ex2/Hammer_Curls-0.jpg','./ex2/Hammer_Curls-1.jpg','./ex2/Hanging_Leg_Raise-0.jpg','./ex2/Hanging_Leg_Raise-1.jpg','./ex2/Incline_Dumbbell_Curl-0.jpg','./ex2/Incline_Dumbbell_Curl-1.jpg','./ex2/Incline_Dumbbell_Press-0.jpg','./ex2/Incline_Dumbbell_Press-1.jpg','./ex2/Leg_Extensions-0.jpg','./ex2/Leg_Extensions-1.jpg','./ex2/Leverage_Chest_Press-0.jpg','./ex2/Leverage_Chest_Press-1.jpg','./ex2/Leverage_High_Row-0.jpg','./ex2/Leverage_High_Row-1.jpg','./ex2/Leverage_Iso_Row-0.jpg','./ex2/Leverage_Iso_Row-1.jpg','./ex2/Lying_Leg_Curls-0.jpg','./ex2/Lying_Leg_Curls-1.jpg','./ex2/Lying_Machine_Squat-0.jpg','./ex2/Lying_Machine_Squat-1.jpg','./ex2/Machine_Shoulder_Military_Press-0.jpg','./ex2/Machine_Shoulder_Military_Press-1.jpg','./ex2/One-Arm_Dumbbell_Row-0.jpg','./ex2/One-Arm_Dumbbell_Row-1.jpg','./ex2/One-Legged_Cable_Kickback-0.jpg','./ex2/One-Legged_Cable_Kickback-1.jpg','./ex2/Preacher_Curl-0.jpg','./ex2/Preacher_Curl-1.jpg','./ex2/Pullups-0.jpg','./ex2/Pullups-1.jpg','./ex2/Pushups-0.jpg','./ex2/Pushups-1.jpg','./ex2/Romanian_Deadlift-0.jpg','./ex2/Romanian_Deadlift-1.jpg','./ex2/Seated_Bent-Over_Rear_Delt_Raise-0.jpg','./ex2/Seated_Bent-Over_Rear_Delt_Raise-1.jpg','./ex2/Seated_Cable_Rows-0.jpg','./ex2/Seated_Cable_Rows-1.jpg','./ex2/Seated_Calf_Raise-0.jpg','./ex2/Seated_Calf_Raise-1.jpg','./ex2/Seated_Leg_Curl-0.jpg','./ex2/Seated_Leg_Curl-1.jpg','./ex2/Side_Lateral_Raise-0.jpg','./ex2/Side_Lateral_Raise-1.jpg','./ex2/Split_Squat_with_Dumbbells-0.jpg','./ex2/Split_Squat_with_Dumbbells-1.jpg','./ex2/Standing_Biceps_Cable_Curl-0.jpg','./ex2/Standing_Biceps_Cable_Curl-1.jpg','./ex2/Standing_Calf_Raises-0.jpg','./ex2/Standing_Calf_Raises-1.jpg','./ex2/Standing_Dumbbell_Triceps_Extension-0.jpg','./ex2/Standing_Dumbbell_Triceps_Extension-1.jpg','./ex2/Standing_Low-Pulley_Deltoid_Raise-0.jpg','./ex2/Standing_Low-Pulley_Deltoid_Raise-1.jpg','./ex2/Standing_Military_Press-0.jpg','./ex2/Standing_Military_Press-1.jpg','./ex2/Straight-Arm_Pulldown-0.jpg','./ex2/Straight-Arm_Pulldown-1.jpg','./ex2/Thigh_Abductor-0.jpg','./ex2/Thigh_Abductor-1.jpg','./ex2/Thigh_Adductor-0.jpg','./ex2/Thigh_Adductor-1.jpg','./ex2/Tricep_Dumbbell_Kickback-0.jpg','./ex2/Tricep_Dumbbell_Kickback-1.jpg','./ex2/Triceps_Pushdown-0.jpg','./ex2/Triceps_Pushdown-1.jpg','./ex2/Triceps_Pushdown_-_Rope_Attachment-0.jpg','./ex2/Triceps_Pushdown_-_Rope_Attachment-1.jpg','./ex2/Wide-Grip_Lat_Pulldown-0.jpg','./ex2/Wide-Grip_Lat_Pulldown-1.jpg'];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE)
      .then(c => c.addAll(ASSETS).then(() => Promise.allSettled(EX_IMGS.map(u => c.add(u)))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  // solo archivos de la app: Firebase, Google y el login (/__/auth/…) van directo a la red, sin caché.
  // Si no, la ventana del login quedaba guardada como si fuera la app y sin internet se abría esa en su lugar.
  if (url.origin !== self.location.origin || url.pathname.startsWith('/__/')) return;
  // la página siempre se revalida con el servidor (sin esto el teléfono podía seguir mostrando la versión vieja)
  const live = e.request.mode === 'navigate' ? fetch(e.request.url, { cache: 'no-cache', credentials: 'same-origin' }) : fetch(e.request);
  e.respondWith(
    live
      .then(r => {
        if (r.ok && r.type === 'basic') { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
        return r;
      })
      .catch(() =>
        caches.match(e.request, { ignoreSearch: true })
          .then(m => m || caches.match('./index.html'))
      )
  );
});
