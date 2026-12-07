import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, it } from 'node:test';
import express from 'express';
import mongoose from 'mongoose';
import { MongoMemoryReplSet } from 'mongodb-memory-server';
import request from 'supertest';
import { createApp } from '../../src/application.js';

let mongoReplSet;
let app;
let Taller;
const frontendOrigins = [
  'https://sistema-inscripcion-talleres-fronte.vercel.app',
  'https://sistema-inscripcion-talleres-frontend-55nb4jc36-exequiel9.vercel.app'
];
const originalFrontendOrigin = process.env.FRONTEND_ORIGIN;
const zonaHorariaNegocio = 'America/Argentina/Buenos_Aires';

function fechaCalendario(date) {
  const partes = new Intl.DateTimeFormat('en-CA', {
    timeZone: zonaHorariaNegocio,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).formatToParts(date);
  const valores = Object.fromEntries(partes.map(({ type, value }) => [type, value]));
  return `${valores.year}-${valores.month}-${valores.day}`;
}

function sumarDias(fecha, dias) {
  const date = new Date(`${fecha}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + dias);
  return date.toISOString().slice(0, 10);
}

function sumarAnios(fecha, anios) {
  const [anio, mes, dia] = fecha.split('-').map(Number);
  const anioFinal = anio + anios;
  const ultimoDiaDelMes = new Date(Date.UTC(anioFinal, mes, 0)).getUTCDate();
  return `${anioFinal}-${String(mes).padStart(2, '0')}-${String(Math.min(dia, ultimoDiaDelMes)).padStart(2, '0')}`;
}

before(async () => {
  process.env.FRONTEND_ORIGIN = frontendOrigins.join(', ');
  mongoReplSet = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await mongoose.connect(mongoReplSet.getUri());
  app = createApp(express);
  ({ default: Taller } = await import('../../src/models/Taller.js'));
  await Taller.init();
});

beforeEach(async () => {
  await Taller.deleteMany({});
});

after(async () => {
  await mongoose.disconnect();
  await mongoReplSet?.stop();
  if (originalFrontendOrigin === undefined) {
    delete process.env.FRONTEND_ORIGIN;
  } else {
    process.env.FRONTEND_ORIGIN = originalFrontendOrigin;
  }
});

describe('CORS', () => {
  it('permite ambos orígenes configurados y responde al preflight JSON', async () => {
    for (const frontendOrigin of frontendOrigins) {
      const response = await request(app)
        .options('/api/talleres')
        .set('Origin', frontendOrigin)
        .set('Access-Control-Request-Method', 'POST')
        .set('Access-Control-Request-Headers', 'content-type');

      assert.equal(response.status, 204);
      assert.equal(response.headers['access-control-allow-origin'], frontendOrigin);
      assert.match(response.headers['access-control-allow-methods'], /POST/u);
      assert.match(response.headers['access-control-allow-headers'], /content-type/iu);
    }
  });

  it('no habilita orígenes que no están configurados', async () => {
    const response = await request(app)
      .get('/api/talleres')
      .set('Origin', 'https://untrusted.example');

    assert.equal(response.status, 200);
    assert.equal(response.headers['access-control-allow-origin'], undefined);
  });

  it('mantiene compatibilidad con una configuración de un solo origen', async () => {
    const configuredOrigins = process.env.FRONTEND_ORIGIN;
    process.env.FRONTEND_ORIGIN = frontendOrigins[0];

    try {
      const singleOriginApp = createApp(express);
      const response = await request(singleOriginApp)
        .options('/api/talleres')
        .set('Origin', frontendOrigins[0])
        .set('Access-Control-Request-Method', 'GET');

      assert.equal(response.status, 204);
      assert.equal(response.headers['access-control-allow-origin'], frontendOrigins[0]);
    } finally {
      process.env.FRONTEND_ORIGIN = configuredOrigins;
    }
  });

  it('rechaza el comodín en la configuración', () => {
    const configuredOrigins = process.env.FRONTEND_ORIGIN;
    process.env.FRONTEND_ORIGIN = '*';

    try {
      assert.throws(() => createApp(express), /orígenes explícitos, no comodines/u);
    } finally {
      process.env.FRONTEND_ORIGIN = configuredOrigins;
    }
  });
});

describe('GET /api/talleres', () => {
  it('devuelve los talleres disponibles con los campos acordados y lugares calculados', async () => {
    const fechaInicio = new Date('2027-03-15T12:00:00.000Z');
    const taller = await Taller.create({
      nombre: 'Cerámica inicial',
      descripcion: 'Técnicas básicas de cerámica.',
      cupo: 8,
      inscriptos: [
        { nombre: 'Ana', email: 'ana@example.com' },
        { nombre: 'Luis', email: 'luis@example.com' }
      ],
      fechaInicio
    });

    const response = await request(app).get('/api/talleres');

    assert.equal(response.status, 200);
    assert.deepEqual(response.body, {
      success: true,
      data: [{
        _id: taller._id.toString(),
        nombre: 'Cerámica inicial',
        descripcion: 'Técnicas básicas de cerámica.',
        fechaInicio: fechaInicio.toISOString(),
        cantidadInscriptos: 2,
        lugaresDisponibles: 6
      }],
      message: 'Talleres disponibles obtenidos correctamente'
    });
    assert.equal('inscriptos' in response.body.data[0], false);
  });

  it('excluye los talleres completos', async () => {
    const talleres = await Taller.create([
      {
        nombre: 'Completo',
        descripcion: 'Sin lugares.',
        cupo: 1,
        inscriptos: [{ nombre: 'Ana', email: 'ana@example.com' }],
        fechaInicio: new Date('2027-03-15T12:00:00.000Z')
      },
      {
        nombre: 'Con lugar',
        descripcion: 'Queda un lugar.',
        cupo: 2,
        inscriptos: [{ nombre: 'Ana', email: 'ana@example.com' }],
        fechaInicio: new Date('2027-03-16T12:00:00.000Z')
      }
    ]);

    const response = await request(app).get('/api/talleres');

    assert.equal(response.status, 200);
    assert.deepEqual(response.body.data.map(({ nombre }) => nombre), ['Con lugar']);
    assert.equal(response.body.data[0]._id, talleres[1]._id.toString());
    assert.equal(response.body.data[0].cantidadInscriptos, 1);
    assert.equal(response.body.data[0].lugaresDisponibles, 1);
  });

  it('devuelve una lista vacía cuando no hay talleres disponibles', async () => {
    const response = await request(app).get('/api/talleres');

    assert.equal(response.status, 200);
    assert.deepEqual(response.body, {
      success: true,
      data: [],
      message: 'Talleres disponibles obtenidos correctamente'
    });
  });

  describe('POST /api/talleres', () => {
    it('crea un taller sin inscriptos y responde con disponibilidad inicial', async () => {
      const fecha = sumarDias(fechaCalendario(new Date()), 1);
      const fechaInicio = new Date(`${fecha}T00:00:00.000Z`);

      const response = await request(app).post('/api/talleres').send({
        nombre: 'Coro',
        descripcion: 'Turno mañana',
        cupo: 15,
        fechaInicio: fecha
      });

      assert.equal(response.status, 201);
      assert.match(response.type, /json/u);
      assert.deepEqual(response.body, {
        success: true,
        data: {
          _id: response.body.data._id,
          nombre: 'Coro',
          descripcion: 'Turno mañana',
          cupo: 15,
          fechaInicio: fechaInicio.toISOString(),
          cantidadInscriptos: 0,
          lugaresDisponibles: 15
        },
        message: 'Taller creado correctamente'
      });
      assert.match(response.body.data._id, /^[a-f\d]{24}$/iu);
      const guardado = await Taller.findById(response.body.data._id).lean();
      assert.deepEqual(guardado.inscriptos, []);

      const listado = await request(app).get('/api/talleres');
      assert.equal(listado.status, 200);
      assert.match(listado.type, /json/u);
      assert.deepEqual(listado.body.data.map(({ _id, nombre, lugaresDisponibles }) => ({
        _id, nombre, lugaresDisponibles
      })), [{
        _id: response.body.data._id,
        nombre: 'Coro',
        lugaresDisponibles: 15
      }]);
    });

    it('rechaza datos inválidos con errores JSON que identifican el campo', async () => {
      const base = {
        nombre: 'Dibujo',
        descripcion: 'Técnicas iniciales de dibujo.',
        cupo: 5,
        fechaInicio: sumarDias(fechaCalendario(new Date()), 1)
      };
      const casos = [
        { body: {}, mensaje: /nombre.*descripción.*cupo.*fecha de inicio/iu },
        { body: { ...base, nombre: '   ' }, mensaje: /nombre/iu },
        { body: { ...base, descripcion: '' }, mensaje: /descripción/iu },
        { body: { ...base, cupo: 0 }, mensaje: /cupo/iu },
        { body: { ...base, cupo: -1 }, mensaje: /cupo/iu },
        { body: { ...base, cupo: 1.5 }, mensaje: /cupo/iu },
        { body: { ...base, cupo: '5' }, mensaje: /cupo/iu },
        { body: { ...base, fechaInicio: 'no-es-una-fecha' }, mensaje: /fecha de inicio/iu },
        { body: { ...base, fechaInicio: '2027-02-30' }, mensaje: /fecha de inicio/iu },
        { body: { ...base, fechaInicio: sumarDias(fechaCalendario(new Date()), -1) }, mensaje: /fecha de inicio/iu },
        {
          body: { ...base, fechaInicio: sumarDias(sumarAnios(fechaCalendario(new Date()), 5), 1) },
          mensaje: /cinco años/iu
        },
        { body: { ...base, inscriptos: [] }, mensaje: /campos adicionales/iu },
        { body: { ...base, lugaresDisponibles: 500 }, mensaje: /campos adicionales/iu },
        { body: { ...base, cantidadInscriptos: 0 }, mensaje: /campos adicionales/iu }
      ];

      for (const { body, mensaje } of casos) {
        const response = await request(app).post('/api/talleres').send(body);

        assert.equal(response.status, 400);
        assert.match(response.type, /json/u);
        assert.equal(response.body.success, false);
        assert.equal(response.body.error.code, 'VALIDATION_ERROR');
        assert.match(response.body.error.message, mensaje);
      }

      assert.equal(await Taller.countDocuments(), 0);
    });

    it('acepta los límites calendario de hoy y cinco años, usando la zona horaria acordada', async () => {
      const hoy = fechaCalendario(new Date());
      const limite = sumarAnios(hoy, 5);
      const crear = (nombre, fechaInicio) => request(app).post('/api/talleres').send({
        nombre,
        descripcion: 'Descripción.',
        cupo: 2,
        fechaInicio
      });

      const hoyResponse = await crear('Taller de hoy', hoy);
      const limiteResponse = await crear('Taller límite', limite);

      assert.equal(hoyResponse.status, 201);
      assert.equal(hoyResponse.body.data.fechaInicio, `${hoy}T00:00:00.000Z`);
      assert.equal(limiteResponse.status, 201);
      assert.equal(limiteResponse.body.data.fechaInicio, `${limite}T00:00:00.000Z`);
    });

    it('rechaza nombres existentes sin distinguir mayúsculas ni espacios externos', async () => {
      const fechaInicio = sumarDias(fechaCalendario(new Date()), 1);
      const body = {
        nombre: '  Cerámica   inicial ',
        descripcion: 'Descripción.',
        cupo: 4,
        fechaInicio
      };
      const original = await request(app).post('/api/talleres').send(body);
      const duplicado = await request(app).post('/api/talleres').send({
        ...body,
        nombre: ' cerámica inicial '
      });

      assert.equal(original.status, 201);
      assert.equal(duplicado.status, 409);
      assert.equal(duplicado.body.error.code, 'DUPLICATE_WORKSHOP_NAME');
      assert.equal(await Taller.countDocuments(), 1);
    });

    it('evita crear nombres duplicados cuando las solicitudes llegan simultáneamente', async () => {
      const body = {
        descripcion: 'Descripción.',
        cupo: 4,
        fechaInicio: sumarDias(fechaCalendario(new Date()), 1)
      };
      const respuestas = await Promise.all([
        request(app).post('/api/talleres').send({ ...body, nombre: 'Tango' }),
        request(app).post('/api/talleres').send({ ...body, nombre: ' tango ' })
      ]);

      assert.deepEqual(respuestas.map(({ status }) => status).sort(), [201, 409]);
      assert.equal(await Taller.countDocuments(), 1);
    });
  });

  describe('GET /api/talleres/gestion', () => {
    it('incluye talleres disponibles y completos para la gestión sin cambiar el listado público', async () => {
      const talleres = await Taller.create([
        {
          nombre: 'Completo',
          descripcion: 'Sin lugares.',
          cupo: 1,
          inscriptos: [{ nombre: 'Ana', email: 'ana@example.com' }],
          fechaInicio: new Date('2027-03-15T12:00:00.000Z')
        },
        {
          nombre: 'Disponible',
          descripcion: 'Con lugares.',
          cupo: 3,
          fechaInicio: new Date('2027-03-16T12:00:00.000Z')
        }
      ]);

      const gestion = await request(app).get('/api/talleres/gestion');
      const disponibles = await request(app).get('/api/talleres');

      assert.equal(gestion.status, 200);
      assert.deepEqual(gestion.body.data.map(({ nombre }) => nombre).sort(), ['Completo', 'Disponible']);
      assert.equal(gestion.body.data.find(({ nombre }) => nombre === 'Completo').lugaresDisponibles, 0);
      assert.equal(gestion.body.data.find(({ nombre }) => nombre === 'Completo')._id, talleres[0]._id.toString());
      assert.equal(disponibles.body.data.length, 1);
      assert.equal(disponibles.body.data[0].nombre, 'Disponible');
      assert.equal('inscriptos' in gestion.body.data[0], false);
    });

    it('devuelve una lista vacía cuando no hay talleres registrados', async () => {
      const response = await request(app).get('/api/talleres/gestion');

      assert.equal(response.status, 200);
      assert.deepEqual(response.body, {
        success: true,
        data: [],
        message: 'Talleres obtenidos correctamente'
      });
    });
  });

  describe('DELETE /api/talleres', () => {
    async function crearTallerDePrueba(nombre) {
      return Taller.create({
        nombre,
        descripcion: 'Descripción.',
        cupo: 2,
        inscriptos: [{ nombre: 'Ana', email: 'ana@example.com' }],
        fechaInicio: new Date('2027-03-15T12:00:00.000Z')
      });
    }

    it('elimina uno o varios talleres y sus inscripciones de forma transaccional', async () => {
      const talleres = await Promise.all([
        crearTallerDePrueba('Cerámica'),
        crearTallerDePrueba('Dibujo')
      ]);

      const response = await request(app).delete('/api/talleres')
        .send({ ids: talleres.map(({ _id }) => _id.toString()) });

      assert.equal(response.status, 200);
      assert.deepEqual(response.body, {
        success: true,
        data: { deletedCount: 2, deletedIds: talleres.map(({ _id }) => _id.toString()) },
        message: 'Talleres eliminados correctamente'
      });
      assert.equal(await Taller.countDocuments(), 0);
    });

    it('permite eliminar un único taller', async () => {
      const taller = await crearTallerDePrueba('Eliminar uno');
      const response = await request(app).delete('/api/talleres')
        .send({ ids: [taller._id.toString()] });

      assert.equal(response.status, 200);
      assert.equal(response.body.data.deletedCount, 1);
      assert.deepEqual(response.body.data.deletedIds, [taller._id.toString()]);
      assert.equal(await Taller.countDocuments(), 0);
    });

    it('rechaza una solicitud con IDs inválidos o vacíos sin borrar talleres', async () => {
      const taller = await crearTallerDePrueba('Conservar');
      const casos = [
        { ids: [] },
        { ids: ['invalido'] },
        { ids: [taller._id.toString(), taller._id.toString()] }
      ];

      for (const body of casos) {
        const response = await request(app).delete('/api/talleres').send(body);
        assert.equal(response.status, 400);
        assert.equal(response.body.success, false);
        assert.equal(response.body.error.code, 'INVALID_WORKSHOP_IDS');
      }

      assert.equal(await Taller.countDocuments(), 1);
    });

    it('no elimina ninguno si algún taller solicitado ya no existe', async () => {
      const taller = await crearTallerDePrueba('Conservar');
      const idInexistente = new mongoose.Types.ObjectId().toString();
      const response = await request(app).delete('/api/talleres')
        .send({ ids: [taller._id.toString(), idInexistente] });

      assert.equal(response.status, 404);
      assert.equal(response.body.error.code, 'WORKSHOP_NOT_FOUND');
      assert.equal(await Taller.countDocuments(), 1);
    });
  });

  it('responde JSON 404 para rutas no registradas', async () => {
    const response = await request(app).post('/api/talleres/ruta-inexistente').send({});

    assert.equal(response.status, 404);
    assert.match(response.type, /json/u);
    assert.deepEqual(response.body, {
      success: false,
      error: {
        code: 'ROUTE_NOT_FOUND',
        message: 'La ruta solicitada no existe'
      }
    });
  });

  it('responde JSON 500 si ocurre un error interno al crear un taller', async () => {
    const crearOriginal = Taller.create;
    Taller.create = () => Promise.reject(new Error('detalle interno de creación'));

    try {
      const response = await request(app).post('/api/talleres').send({
        nombre: 'Coro',
        descripcion: 'Turno mañana',
        cupo: 15,
        fechaInicio: sumarDias(fechaCalendario(new Date()), 1)
      });

      assert.equal(response.status, 500);
      assert.match(response.type, /json/u);
      assert.deepEqual(response.body, {
        success: false,
        error: {
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Ocurrió un error interno del servidor'
        }
      });
      assert.equal(JSON.stringify(response.body).includes('detalle interno de creación'), false);
    } finally {
      Taller.create = crearOriginal;
    }
  });

  it('devuelve errores uniformes para JSON malformado', async () => {
    const response = await request(app)
      .post('/api/talleres')
      .set('Content-Type', 'application/json')
      .send('{"nombre":');

    assert.equal(response.status, 400);
    assert.deepEqual(response.body, {
      success: false,
      error: {
        code: 'INVALID_JSON',
        message: 'El cuerpo de la solicitud debe ser JSON válido'
      }
    });
  });

  it('responde con error uniforme HTTP 500 ante un error inesperado de consulta', async () => {
    const aggregateOriginal = Taller.aggregate;
    Taller.aggregate = () => Promise.reject(new Error('detalle interno de prueba'));

    try {
      const response = await request(app).get('/api/talleres');

      assert.equal(response.status, 500);
      assert.deepEqual(response.body, {
        success: false,
        error: {
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Ocurrió un error interno del servidor'
        }
      });
      assert.equal(JSON.stringify(response.body).includes('detalle interno de prueba'), false);
    } finally {
      Taller.aggregate = aggregateOriginal;
    }
  });
});
