// server.js
const express = require('express');
const path = require('path');

const app = express();

/* =========================
   CONFIG BÁSICA
   ========================= */
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'src', 'views'));
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.urlencoded({ extended: true }));
// (opcional) si algún día envías JSON desde forms/axios
// app.use(express.json());

/* =========================
   DATOS DEMO
   ========================= */
const CATEGORIES = ['perros', 'gatos', 'otros'];

const PRODUCTS = [
  // Perros
  { id: 1, name: 'BRANDEX 15 LBS',       price: 280000, img: '/img/cat/brandex15.png',   category: 'perros', age: 'adulto',   grade: 'premium' },
  { id: 2, name: 'PET FOOD PRO MAX 2LB', price: 40000,  img: '/img/cat/pro-max.png',     category: 'perros', age: 'cachorro', grade: 'concentrado' },
  { id: 3, name: 'CACHORRO FELIZ 2LB',   price: 43000,  img: '/img/cat/cachorro-feliz.png', category: 'perros', age: 'cachorro', grade: 'premium' },

  // Gatos
  { id: 4, name: 'CAT PET 15LB',         price: 12000,  img: '/img/cat/GATO1.png',       category: 'gatos',  age: 'cachorro', grade: 'concentrado' },
  { id: 5, name: 'CAT PRO MAX 4LB',      price: 58000,  img: '/img/cat/GATO2.png',       category: 'gatos',  age: 'adulto',   grade: 'premium' },
  { id: 6, name: 'KIT MICHI FELIZ',      price: 156000, img: '/img/cat/GATO3.png',       category: 'gatos',  age: 'adulto',   grade: 'otros' },

  // Otros
  { id: 7, name: 'KIT MI PRIMER PECECITO', price: 200000, img: '/img/cat/acuario.png',  category: 'otros', age: 'adulto', grade: 'otros' },
  { id: 8, name: 'KIT MAZE RUNNER',        price: 46000,  img: '/img/cat/hamster.png',  category: 'otros', age: 'adulto', grade: 'otros' },
  { id: 9, name: 'KIT PEPE EL PAJARO',     price: 30000,  img: '/img/cat/pajaro.png',   category: 'otros', age: 'adulto', grade: 'otros' },
];

/* =========================
   HELPERS
   ========================= */
function wantsJSON(req) {
  // Detecta llamadas AJAX/fetch
  const xrw  = (req.get('X-Requested-With') || '').toLowerCase();
  const acc  = (req.get('Accept') || '').toLowerCase();
  return req.xhr || xrw === 'xmlhttprequest' || acc.includes('application/json');
}

/* =========================
   RUTAS PRINCIPALES
   ========================= */
app.get('/', (req, res) => res.render('index', { error: null }));

/* ---------- LOGIN ---------- */
app.post('/login', (req, res) => {
  const { email, password } = req.body;        // ‘email’ es el <input name="email">

  // ✔️  Credenciales fijas de administrador
  if (email === 'admin' && password === '1234'){
    return res.redirect('/admin');             // <-- tu vista admin-dashboard.ejs
  }

  // ✔️  Cualquier otro usuario válido → dashboard normal
  if (email && password){
    return res.redirect('/dashboard');
  }

  // ❌  Faltan datos o son incorrectos
  return res.status(400).render('index', { error:'Credenciales inválidas' });
});


app.get('/dashboard', (req, res) => {
  res.render('dashboard', { userName: 'Mariana' });
});

app.get('/cita', (req, res) => {
  res.render('Menu', { userName: 'Mariana' });
});

/* =========================
   RECUPERACIÓN/REGISTRO
   ========================= */
app.get('/forgot', (req, res) => res.render('forgot', { sent: false, email: '' }));
app.post('/forgot', (req, res) => {
  const { email } = req.body;
  return res.render('forgot', { sent: true, email });
});
app.get('/reset', (req, res) => res.render('reset', { token: '', done: false }));
app.post('/reset', (req, res) => res.render('reset', { token: '', done: true }));
app.get('/register', (req, res) => res.render('register'));

/* =========================
   CATÁLOGO
   ========================= */
app.get('/catalogo', (req, res) => {
  // Tab activo por query (?cat=gatos). Si no coincide, usa 'perros'
  const cat = CATEGORIES.includes((req.query.cat || '').toLowerCase())
    ? req.query.cat.toLowerCase()
    : 'perros';

  // Mostramos TODOS los productos; el filtrado por categoría lo hace tu JS
  // con display:none (así no recargamos al cambiar tab).
  res.render('catalogo', {
    userName: 'Mariana',
    categories: CATEGORIES,
    products: PRODUCTS,
    activeCategory: cat,
    message: req.query.msg || null, // para fallback no-AJAX
  });
});

app.post('/catalogo/reservar', (req, res) => {
  const { productId, qty } = req.body;
  console.log('Reserva:', { productId, qty });

  const product = PRODUCTS.find(p => p.id == productId);
  const safeQty = parseInt(qty, 10) > 0 ? parseInt(qty, 10) : 1;
  const msg = product
    ? `Has reservado ${safeQty} unidad(es) de "${product.name}".`
    : 'Reserva realizada con éxito.';

  if (wantsJSON(req)) {
    // Respuesta para fetch/AJAX
    return res.json({ ok: true, message: msg });
  }

  // Fallback: navegación tradicional (si alguien quita el JS)
  const backCat = req.query.cat && CATEGORIES.includes(req.query.cat) ? req.query.cat : 'perros';
  return res.redirect(`/catalogo?cat=${backCat}&msg=${encodeURIComponent(msg)}`);
});

app.get('/perfil', (req, res) => {
  res.render('perfil', { userName: 'Mariana' });
});


// GET /cita/:type  -> renderiza la misma vista con distinta foto y textos
app.get('/cita/:type', (req, res) => {
  const t = (req.params.type || '').toLowerCase();

  // Ajusta las opciones y textos a tu gusto
  const viewDataByType = {
    vacuna: {
      h1: 'Programa la próxima vacuna de tu mascota',
      hero: '/img/citas/vacuna-hero.png',
      tipo: 'vacuna',
      labelTipo: 'Selecciona el tipo de vacuna',
      opcionesTipo: ['Antirrábica', 'Quíntuple', 'Sextuple'],
      recomendaciones: 'Trae el carné de vacunación. La mascota debe venir aseada.',
    },
    grooming: {
      h1: 'Programa tu servicio de grooming',
      hero: '/img/citas/grooming-hero.png',
      tipo: 'grooming',
      labelTipo: 'Selecciona el tipo de servicio',
      opcionesTipo: ['Baño', 'Corte', 'Baño + Corte'],
      recomendaciones: 'Llega 10 minutos antes. La mayoría de servicios duran ~1 hora.',
    },
    medica: {
      h1: 'Programa tu próxima visita de control',
      hero: '/img/citas/consulta-hero.png',
      tipo: 'medica',
      labelTipo: 'Selecciona el motivo',
      opcionesTipo: ['Control', 'Urgencia leve', 'Revisión general'],
      recomendaciones: 'Trae historia clínica si la tienes. Llega 10 minutos antes.',
    }
  };

  const data = viewDataByType[t] || viewDataByType.medica;

  res.render('cita', {
    ...data,
    userName: 'Mariana',
    especies: ['Perro', 'Gato', 'Otro'],
    horas: ['09:00','10:00','11:00','14:00','15:00','16:00'],
  });
});

// POST /cita/reservar  -> guarda la reserva (demo) y responde JSON si viene por fetch
app.post('/cita/reservar', (req, res) => {
  const { tipo, especie, servicio, dia, hora } = req.body || {};

  // Validación mínima
  if (!tipo || !especie || !servicio || !dia || !hora) {
    // Si llega por fetch/AJAX, responde JSON; si no, redirige con mensaje de error
    if (wantsJSON(req)) {
      return res.status(400).json({ ok: false, message: 'Faltan datos de la reserva.' });
    }
    return res.redirect(`/cita/${tipo || 'medica'}?err=1`);
  }

  // Aquí podrías guardar en DB; por ahora solo log
  console.log('💾 Reserva:', { tipo, especie, servicio, dia, hora });

  const msg = `¡Reserva confirmada! ${tipo} para ${especie} — ${servicio} el ${dia} a las ${hora}.`;

  // Si viene por fetch (tu frontend lo hace), responde JSON
  if (wantsJSON(req)) {
    return res.json({ ok: true, message: msg });
  }

  // Fallback tradicional (si alguien desactiva JS)
  return res.redirect(`/cita/${tipo}?ok=1&msg=${encodeURIComponent(msg)}`);
});
// --- Ver perfil ---
app.get('/perfil/info', (req, res) => {
  // Demo: datos mock; cuando tengas sesión, cárgalos desde DB
  const user = {
    nombre: 'Mariana Sierra',
    email: 'mariana@gmail.com',
    telefono: '+57 300 123 4567',
    avatar: '/img/perfil/user/mari.png',
    creado: '2024-01-12',
    actualizado: '2025-02-01',
  };

  const mascotas = [
    { id: 1, nombre: 'Luna', especie: 'Perro', raza: 'Beagle', edad: '3 años', foto: '/img/perfil/user/beagle.jpg' },
    { id: 2, nombre: 'Michi', especie: 'Gato',  raza: 'Mestizo', edad: '1 año',  foto: '/img/perfil/user/michi.png'  },
  ];

  res.render('perfil-ver', { userName: 'Mariana', user, mascotas });
});

app.get('/perfil/editar', (req, res) => {
  res.render('perfil-editar', { userName: 'Mariana' });
});

/* -------------------------------------------------
   POST /perfil/editar  – “guardar” datos de perfil
   ------------------------------------------------- */
app.post('/perfil/editar', (req, res) => {
  const { email='', pass='', tel='' } = req.body;

  // validación express
  const errors = [];
  if (!email.trim())              errors.push('El correo es obligatorio.');
  if (pass && pass.length < 6)    errors.push('La contraseña debe tener al menos 6 caracteres.');

  if (errors.length) {
    if (wantsJSON(req)) return res.status(400).json({ ok:false, errors });
    return res.redirect('/perfil/editar?err=1');
  }

  console.log('✅ PERFIL ACTUALIZADO ->', { email, pass: pass ? '***' : '(sin cambio)', tel });
  if (wantsJSON(req)) return res.json({ ok:true, message:'Perfil actualizado correctamente.' });
  return res.redirect('/perfil/info?ok=1');
});




/* ------ Cancelar (demo) ------ */
app.post('/cita/cancelar', (req, res) => {
  const { id } = req.body || {};
  console.log('🗑️  cancelar cita id', id);
  return res.json({ ok:true, message:'Cita cancelada correctamente.' });
});

/* --------  RESERVAS / CITAS / HISTORIAL (demo)  -------- */
app.get('/perfil/reservas', (req, res) => {
  const reservas = [
    { id:1, img:'/img/cat/brandex15.png', nombre:'BRANDEX 15 LBS', precio:260000, qty:1,  expira:'15/11/2025' },
    { id:2, img:'/img/cat/pro-max.png',   nombre:'CAT PRO MAX',     precio:50000,  qty:2,  expira:'15/11/2025' },
    { id:3, img:'/img/cat/acuario.png',   nombre:'KIT PEPE EL PAJARO', precio:30000, qty:1, expira:'15/11/2025' },
    ];

  const citas = [
   { id:4, tipo:'vacunas',  titulo:'Vacunación',        fecha:'15-Nov-2025', hora:'10:00', mascota:'Luna',  img:'/img/servicios/vacuna.png'   },
    { id:5, tipo:'grooming', titulo:'Servicio Grooming', fecha:'20-Nov-2025', hora:'14:00', mascota:'Michi', img:'/img/servicios/grooming.png' },
    { id:6, tipo:'consulta', titulo:'Consulta médica',   fecha:'30-Nov-2025', hora:'09:00', mascota:'Luna',  img:'/img/servicios/consulta.png' }
  ];

  /* 👉 historial ya finalizado */
  const historial = [
    { fecha:'10-Sep-2025',  detalle:'Consulta general',        mascota:'Michi', img:'/img/servicios/consulta.png' ,estado:'cancelada'},
    { fecha:'15-Oct-2025',  detalle:'Grooming — Corte',        mascota:'Luna',  img:'/img/servicios/grooming.png' ,estado:'completada'},
    { fecha:'22-Oct-20245',  detalle:'Reserva- brandex15', mascota:'Luna', img:'/img/cat/brandex15.png' ,estado:'vencida'},
  ];

  res.render('reservas', { userName:'Mariana', reservas, citas, historial });
});



/* --------  Cancelar (demo)  -------- */
app.post('/perfil/reserva/cancelar', (req, res) => {
  console.log('🗑️  cancelar', req.body.id);
  res.json({ ok: true, message: 'Reserva cancelada correctamente.' });
});


// --- ADMIN DASHBOARD ----------------------------------------------------
app.get('/admin', (req, res) => {
  // 🔹 Estos datos vendrán de tu BD; aquí están mockeados:
  const today      = (new Date()).toISOString().slice(0,10);   // YYYY-MM-DD
  const citasHoy   = [
    { id: 1, hora:'09:00',  cliente:'Mariana Sierra', mascota:'Luna',  motivo:'Vacuna',  vet:'Dr. Gómez' },
    { id: 2, hora:'11:30',  cliente:'Carlos Ruiz',    mascota:'Michi', motivo:'Control', vet:'Dra. Pérez'},
  ];
  const reservasHoy = [
    { id: 7, nombre:'BRANDEX 15 Lbs', qty:1,  cliente:'Mariana Sierra', total:280000 },
    { id: 9, nombre:'KIT PEPE EL PÁJARO', qty:2, cliente:'Ana López',  total:60000  },
  ];
  const productos = [
    { id:1, img:'/img/cat/brandex15.png', nombre:'BRANDEX 15 Lbs', stock:8 },
    { id:4, img:'/img/cat/GATO1.png',     nombre:'CAT PET 15 Lbs', stock:3 },   // bajo stock
    { id:6, img:'/img/cat/GATO3.png',     nombre:'KIT MICHI FELIZ', stock:15 },
  ];

  res.render('admin', {
    userName    : 'Administrador',
    fechaHoy    : today,
    citasHoy,
    reservasHoy,
    productos,
  });
});

// --- PATCH stock (AJAX) --------------------------------------------------
app.patch('/admin/productos/:id/stock', (req,res)=>{
  const { id } = req.params;
  const { stock } = req.body;           // nuevo valor
  console.log('✏️  Update stock', id, stock);
  // TODO: persistir en BD...
  res.json({ ok:true, message:'Stock actualizado' });
});























/* =========================
   LOGOUT
   ========================= */
app.post('/logout', (req, res) => res.redirect('/'));
app.get('/logout',  (req, res) => res.redirect('/'));

/* =========================
   404 / ERRORES
   ========================= */
app.use((req, res) => res.status(404).send('404 - Página no encontrada'));
app.use((err, req, res, next) => {
  console.error('Error no controlado:', err);
  res.status(500).send('Error interno del servidor');
});

/* =========================
   ARRANQUE
   ========================= */
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`✅ http://localhost:${PORT}`));
