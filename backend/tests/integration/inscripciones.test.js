import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, it } from 'node:test';
import express from 'express';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import request from 'supertest';
import { createApp } from '../../src/application.js';
import { migrateRegistrationIds } from '../../src/utils/migrateRegistrationIds.js';

const tallerId = '65a000000000000000000001';
const otroTallerId = '65a000000000000000000002';
let mongoServer;
let app;
let Taller;

before(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
  app = createApp(express);
  ({ default: Taller } = await import('../../src/models/Taller.js'));
});

beforeEach(async () => {
  await Taller.deleteMany({});
});

after(async () => {
  await mongoose.disconnect();
  await mongoServer?.stop();
});

async function crearTaller({ id = tallerId, cupo = 3, inscriptos = [] } = {}) {
  return Taller.create({
    _id: id,
    nombre: 'Cerámica',
    descripcion: 'Taller de cerámica.',
    cupo,
    inscriptos,
    fechaInicio: new Date('2027-03-15T12:00:00.000Z')
  });
}

const rutaInscripcion = (id = tallerId) => `/api/talleres/${id}/inscripciones`;
const datosValidos = { nombre: 'Ana María', email: 'ana@example.com' };

describe('POST /api/talleres/:id/inscripciones', () => {
  it('crea la inscripción y responde con la disponibilidad actualizada', async () => {
    await crearTaller({ cupo: 2, inscriptos: [{ nombre: 'Luis', email: 'luis@example.com' }] });

    const response = await request(app).post(rutaInscripcion()).send(datosValidos);

    assert.equal(response.status, 201);
    assert.deepEqual(response.body, {
      success: true,
      data: { tallerId, lugaresDisponibles: 0 },
      message: 'Inscripción realizada correctamente'
    });
    const tallerGuardado = await Taller.findById(tallerId).lean();
    assert.equal(tallerGuardado.inscriptos.length, 2);
    assert.deepEqual({
      nombre: tallerGuardado.inscriptos[1].nombre,
      email: tallerGuardado.inscriptos[1].email
    }, {
      nombre: 'Ana María',
      email: 'ana@example.com'
    });
    assert.match(tallerGuardado.inscriptos[1]._id.toString(), /^[a-f\d]{24}$/iu);
    const listado = await request(app).get('/api/talleres');
    assert.deepEqual(listado.body.data, []);
  });

  it('normaliza espacios del nombre y guarda el email en minúsculas', async () => {
    await crearTaller();

    const response = await request(app).post(rutaInscripcion()).send({
      nombre: '  Ana   María  ',
      email: '  Ana.Maria@Example.COM  '
    });

    assert.equal(response.status, 201);
    const [inscripto] = (await Taller.findById(tallerId).lean()).inscriptos;
    assert.equal(inscripto.nombre, 'Ana María');
    assert.equal(inscripto.email, 'ana.maria@example.com');
  });

  it('rechaza emails duplicados ignorando mayúsculas con un error uniforme 409', async () => {
    await crearTaller();
    const primera = await request(app).post(rutaInscripcion()).send({ nombre: 'Ana', email: 'persona@gmail.com' });
    assert.equal(primera.status, 201);

    for (const email of ['Persona@gmail.com', 'PERSONA@gmail.com']) {
      const response = await request(app).post(rutaInscripcion()).send({ nombre: 'Otra persona', email });
      assert.equal(response.status, 409);
      assert.deepEqual(response.body, {
        success: false,
        error: {
          code: 'DUPLICATE_INSCRIPTION',
          message: 'Este correo electrónico ya está inscripto en el taller'
        }
      });
    }

    const { inscriptos } = await Taller.findById(tallerId).lean();
    assert.equal(inscriptos.length, 1);
    assert.equal(inscriptos[0].email, 'persona@gmail.com');
  });

  it('detecta emails heredados con espacios periféricos', async () => {
    await crearTaller({ inscriptos: [{ nombre: 'Ana', email: 'persona@gmail.com' }] });
    await Taller.collection.updateOne(
      { _id: new mongoose.Types.ObjectId(tallerId) },
      { $set: { 'inscriptos.0.email': '  Persona@Gmail.com  ' } }
    );

    const response = await request(app).post(rutaInscripcion()).send({ nombre: 'Otra persona', email: 'persona@gmail.com' });

    assert.equal(response.status, 409);
    assert.equal(response.body.error.code, 'DUPLICATE_INSCRIPTION');
    assert.equal((await Taller.findById(tallerId).lean()).inscriptos.length, 1);
  });

  it('permite el mismo email en talleres diferentes', async () => {
    await crearTaller();
    await crearTaller({ id: otroTallerId });

    const respuestas = await Promise.all([
      request(app).post(rutaInscripcion(tallerId)).send({ nombre: 'Ana', email: 'persona@gmail.com' }),
      request(app).post(rutaInscripcion(otroTallerId)).send({ nombre: 'Ana', email: 'PERSONA@gmail.com' })
    ]);

    assert.deepEqual(respuestas.map(({ status }) => status), [201, 201]);
    assert.equal((await Taller.findById(tallerId).lean()).inscriptos.length, 1);
    assert.equal((await Taller.findById(otroTallerId).lean()).inscriptos.length, 1);
  });

  it('no registra emails duplicados ante solicitudes simultáneas con distinto casing', async () => {
    await crearTaller();

    const respuestas = await Promise.all([
      request(app).post(rutaInscripcion()).send({ nombre: 'Ana', email: 'persona@gmail.com' }),
      request(app).post(rutaInscripcion()).send({ nombre: 'Ana', email: 'PERSONA@gmail.com' })
    ]);

    assert.deepEqual(respuestas.map(({ status }) => status).sort(), [201, 409]);
    assert.equal(respuestas.find(({ status }) => status === 409).body.error.code, 'DUPLICATE_INSCRIPTION');
    assert.equal((await Taller.findById(tallerId).lean()).inscriptos.length, 1);
  });

  it('compara literalmente las direcciones con caracteres especiales', async () => {
    await crearTaller({ inscriptos: [{ nombre: 'Ana', email: 'ana.maria+tag@example.com' }] });

    const response = await request(app).post(rutaInscripcion()).send({
      nombre: 'Otra persona',
      email: 'anaXmaria+tag@example.com'
    });

    assert.equal(response.status, 201);
    assert.equal((await Taller.findById(tallerId).lean()).inscriptos.length, 2);
  });

  it('permite ocupar el último lugar disponible', async () => {
    await crearTaller({ cupo: 1 });

    const response = await request(app).post(rutaInscripcion()).send(datosValidos);

    assert.equal(response.status, 201);
    assert.equal(response.body.data.lugaresDisponibles, 0);
  });

  it('responde 400 si el identificador del taller tiene un formato inválido', async () => {
    const response = await request(app).post(rutaInscripcion('id-invalido')).send(datosValidos);

    assert.equal(response.status, 400);
    assert.equal(response.body.success, false);
    assert.equal(response.body.error.code, 'INVALID_WORKSHOP_ID');
    assert.equal(typeof response.body.error.message, 'string');
  });

  it('responde 400 si falta el nombre, el email o son inválidos', async () => {
    const casos = [
      { nombre: '   ', email: 'ana@example.com' },
      { nombre: 'Ana', email: 'no-es-un-email' },
      { nombre: 'Ana' },
      { email: 'ana@example.com' }
    ];

    for (const body of casos) {
      await Taller.deleteMany({});
      await crearTaller();
      const response = await request(app).post(rutaInscripcion()).send(body);
      assert.equal(response.status, 400);
      assert.equal(response.body.success, false);
      assert.equal(response.body.error.code, 'VALIDATION_ERROR');
      assert.equal((await Taller.findById(tallerId).lean()).inscriptos.length, 0);
    }
  });

  it('responde 404 si el taller no existe', async () => {
    const response = await request(app)
      .post(rutaInscripcion('65a000000000000000000002'))
      .send(datosValidos);

    assert.equal(response.status, 404);
    assert.equal(response.body.success, false);
    assert.equal(response.body.error.code, 'WORKSHOP_NOT_FOUND');
  });

  it('responde 409 si el taller está completo', async () => {
    await crearTaller({ cupo: 1, inscriptos: [{ nombre: 'Luis', email: 'luis@example.com' }] });

    const response = await request(app).post(rutaInscripcion()).send(datosValidos);

    assert.equal(response.status, 409);
    assert.equal(response.body.success, false);
    assert.equal(response.body.error.code, 'WORKSHOP_FULL');
    assert.equal((await Taller.findById(tallerId).lean()).inscriptos.length, 1);
  });

  it('no supera el cupo ante dos solicitudes simultáneas por el último lugar', async () => {
    await crearTaller({ cupo: 1 });

    const responses = await Promise.all([
      request(app).post(rutaInscripcion()).send({ nombre: 'Ana', email: 'ana@example.com' }),
      request(app).post(rutaInscripcion()).send({ nombre: 'Luis', email: 'luis@example.com' })
    ]);

    assert.deepEqual(responses.map(({ status }) => status).sort(), [201, 409]);
    assert.equal((await Taller.findById(tallerId).lean()).inscriptos.length, 1);
  });

  it('responde con error uniforme HTTP 500 ante un fallo inesperado', async () => {
    await crearTaller();
    const metodoOriginal = Taller.findOneAndUpdate;
    Taller.findOneAndUpdate = () => Promise.reject(new Error('detalle interno de prueba'));

    try {
      const response = await request(app).post(rutaInscripcion()).send(datosValidos);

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
      Taller.findOneAndUpdate = metodoOriginal;
    }
  });
});

describe('Gestión de inscriptos', () => {
  it('devuelve JSON con una lista vacía para un taller sin inscriptos', async () => {
    await crearTaller({ cupo: 2 });

    const response = await request(app).get(rutaInscripcion());

    assert.equal(response.status, 200);
    assert.match(response.type, /json/u);
    assert.deepEqual(response.body, {
      success: true,
      data: { tallerId, lugaresDisponibles: 2, inscriptos: [] },
      message: 'Inscriptos obtenidos correctamente'
    });
  });

  it('responde JSON 404 si el taller no existe', async () => {
    const response = await request(app)
      .get(rutaInscripcion('65a000000000000000000099'));

    assert.equal(response.status, 404);
    assert.match(response.type, /json/u);
    assert.deepEqual(response.body, {
      success: false,
      error: { code: 'WORKSHOP_NOT_FOUND', message: 'El taller no existe' }
    });
  });

  it('responde JSON 400 si el identificador tiene un formato inválido', async () => {
    const response = await request(app).get(rutaInscripcion('id-invalido'));

    assert.equal(response.status, 400);
    assert.match(response.type, /json/u);
    assert.equal(response.body.error.code, 'INVALID_WORKSHOP_ID');
  });

  it('lista el nombre completo y conserva legibles las inscripciones anteriores', async () => {
    const taller = await crearTaller({
      cupo: 4,
      inscriptos: [
        { nombre: 'Ada Lovelace', email: 'ada@example.com' },
        { nombre: 'Grace Hopper', email: 'grace@example.com' }
      ]
    });
    await Taller.collection.updateOne(
      { _id: taller._id },
      { $set: { 'inscriptos.1.apellido': 'Hopper' } }
    );

    const response = await request(app).get(rutaInscripcion());

    assert.equal(response.status, 200);
    assert.deepEqual(response.body.data, {
      tallerId,
      lugaresDisponibles: 2,
      inscriptos: [
        {
          _id: taller.inscriptos[0]._id.toString(),
          nombre: 'Ada Lovelace',
          email: 'ada@example.com'
        },
        {
          _id: taller.inscriptos[1]._id.toString(),
          nombre: 'Grace Hopper',
          email: 'grace@example.com'
        }
      ]
    });
    const almacenado = await Taller.collection.findOne({ _id: taller._id });
    assert.equal(almacenado.inscriptos[1].apellido, 'Hopper');
  });

  it('conserva y permite gestionar inscripciones heredadas después de asignarles IDs', async () => {
    const idExistente = new mongoose.Types.ObjectId();
    const tallerObjectId = new mongoose.Types.ObjectId(tallerId);
    await Taller.collection.insertOne({
      _id: tallerObjectId,
      nombre: 'Cerámica',
      descripcion: 'Taller de cerámica.',
      cupo: 4,
      inscriptos: [
        { nombre: 'Ada Lovelace', email: 'ADA@example.com' },
        { _id: idExistente, nombre: 'Grace Hopper', email: 'grace@example.com' }
      ],
      fechaInicio: new Date('2027-03-15T12:00:00.000Z')
    });

    const inicial = await request(app).get(rutaInscripcion());
    assert.equal(inicial.status, 200);
    assert.deepEqual(inicial.body.data.inscriptos, [
      { _id: null, nombre: 'Ada Lovelace', email: 'ada@example.com' },
      { _id: idExistente.toString(), nombre: 'Grace Hopper', email: 'grace@example.com' }
    ]);

    const edicionSinId = await request(app)
      .put(`${rutaInscripcion()}/undefined`)
      .send({ nombre: 'Ada', email: 'ada@example.com' });
    const bajaSinId = await request(app)
      .delete(`${rutaInscripcion()}/undefined`);
    assert.equal(edicionSinId.status, 400);
    assert.equal(edicionSinId.body.error.code, 'INVALID_INSCRIPTION_ID');
    assert.equal(bajaSinId.status, 400);
    assert.equal(bajaSinId.body.error.code, 'INVALID_INSCRIPTION_ID');

    const antesDeMigrar = await Taller.collection.findOne({ _id: tallerObjectId });
    assert.equal(antesDeMigrar.inscriptos[0]._id, undefined);
    assert.equal(antesDeMigrar.inscriptos[0].nombre, 'Ada Lovelace');
    assert.equal(antesDeMigrar.inscriptos[0].email, 'ADA@example.com');

    assert.deepEqual(await migrateRegistrationIds(Taller.collection), {
      documentsUpdated: 1,
      registrationsUpdated: 1
    });
    const migrado = await Taller.collection.findOne({ _id: tallerObjectId });
    const idAsignado = migrado.inscriptos[0]._id.toString();
    assert.ok(migrado.inscriptos[0]._id instanceof mongoose.Types.ObjectId);
    assert.equal(migrado.inscriptos[1]._id.toString(), idExistente.toString());
    assert.equal(migrado.inscriptos[0].nombre, 'Ada Lovelace');
    assert.equal(migrado.inscriptos[0].email, 'ADA@example.com');
    assert.deepEqual(await migrateRegistrationIds(Taller.collection), {
      documentsUpdated: 0,
      registrationsUpdated: 0
    });

    const edicion = await request(app)
      .put(`${rutaInscripcion()}/${idAsignado}`)
      .send({ nombre: 'Ada Byron', email: 'ada@example.com' });
    assert.equal(edicion.status, 200);

    const baja = await request(app)
      .delete(`${rutaInscripcion()}/${idAsignado}`);
    assert.equal(baja.status, 200);

    const final = await Taller.collection.findOne({ _id: tallerObjectId });
    assert.deepEqual(final.inscriptos, [
      { _id: idExistente, nombre: 'Grace Hopper', email: 'grace@example.com' }
    ]);
  });

  it('calcula inscriptos y disponibilidad con los datos reales tras inscribir y dar de baja', async () => {
    await crearTaller({
      cupo: 4,
      inscriptos: [{ nombre: 'Ana Pérez', email: 'ana@example.com' }]
    });

    const inicial = await request(app).get('/api/talleres');
    assert.equal(inicial.body.data[0].cantidadInscriptos, 1);
    assert.equal(inicial.body.data[0].lugaresDisponibles, 3);

    const inscripcion = await request(app).post(rutaInscripcion()).send({
      nombre: 'Luis Gómez',
      email: 'luis@example.com'
    });
    assert.equal(inscripcion.status, 201);

    const despuesDeInscribir = await request(app).get('/api/talleres');
    assert.equal(despuesDeInscribir.body.data[0].cantidadInscriptos, 2);
    assert.equal(despuesDeInscribir.body.data[0].lugaresDisponibles, 2);

    const inscripcionLuis = (await Taller.findById(tallerId).lean()).inscriptos[1];
    const baja = await request(app).delete(`${rutaInscripcion()}/${inscripcionLuis._id}`);
    assert.equal(baja.status, 200);

    const despuesDeBaja = await request(app).get('/api/talleres');
    assert.equal(despuesDeBaja.body.data[0].cantidadInscriptos, 1);
    assert.equal(despuesDeBaja.body.data[0].lugaresDisponibles, 3);
  });

  it('guarda el nombre completo en el campo existente', async () => {
    await crearTaller();

    const response = await request(app).post(rutaInscripcion()).send({
      nombre: 'Ana María López',
      email: 'ana@example.com'
    });

    assert.equal(response.status, 201);
    const [persona] = (await Taller.findById(tallerId).lean()).inscriptos;
    assert.equal(persona.nombre, 'Ana María López');
    assert.equal(persona.email, 'ana@example.com');
    assert.match(persona._id.toString(), /^[a-f\d]{24}$/iu);
  });

  it('edita una inscripción y normaliza el nuevo email', async () => {
    const taller = await crearTaller({ inscriptos: [{ nombre: 'Ana Pérez', email: 'ana@example.com' }] });
    const inscripcionId = taller.inscriptos[0]._id.toString();

    const response = await request(app)
      .put(`${rutaInscripcion()}/${inscripcionId}`)
      .send({ nombre: 'Laura Gómez', email: '  LAURA@Example.com  ' });

    assert.equal(response.status, 200);
    assert.equal(response.body.data.lugaresDisponibles, 2);
    const [persona] = (await Taller.findById(tallerId).lean()).inscriptos;
    assert.equal(persona._id.toString(), inscripcionId);
    assert.equal(persona.nombre, 'Laura Gómez');
    assert.equal(persona.email, 'laura@example.com');
  });

  it('rechaza editar con un email ya inscripto y conserva los datos', async () => {
    const taller = await crearTaller({ inscriptos: [
      { nombre: 'Ana Pérez', email: 'ana@example.com' },
      { nombre: 'Luis Díaz', email: 'luis@example.com' }
    ] });
    const inscripcionId = taller.inscriptos[0]._id.toString();

    const response = await request(app)
      .put(`${rutaInscripcion()}/${inscripcionId}`)
      .send({ nombre: 'Ana Pérez', email: 'LUIS@example.com' });

    assert.equal(response.status, 409);
    assert.equal(response.body.error.code, 'DUPLICATE_INSCRIPTION');
    const { inscriptos } = await Taller.findById(tallerId).lean();
    assert.equal(inscriptos[0].email, 'ana@example.com');
  });

  it('no permite emails duplicados ante ediciones concurrentes', async () => {
    const taller = await crearTaller({ inscriptos: [
      { nombre: 'Ana Pérez', email: 'ana@example.com' },
      { nombre: 'Luis Díaz', email: 'luis@example.com' }
    ] });
    const [primera, segunda] = taller.inscriptos.map(({ _id }) => _id.toString());

    const respuestas = await Promise.all([
      request(app)
        .put(`${rutaInscripcion()}/${primera}`)
        .send({ nombre: 'Ana Pérez', email: 'compartido@example.com' }),
      request(app)
        .put(`${rutaInscripcion()}/${segunda}`)
        .send({ nombre: 'Luis Díaz', email: 'COMPARTIDO@example.com' })
    ]);

    assert.deepEqual(respuestas.map(({ status }) => status).sort(), [200, 409]);
    assert.equal(
      (await Taller.findById(tallerId).lean()).inscriptos
        .filter(({ email }) => email === 'compartido@example.com').length,
      1
    );
  });

  it('responde 404 al editar una inscripción inexistente', async () => {
    await crearTaller();
    const response = await request(app)
      .put(`${rutaInscripcion()}/65a000000000000000000099`)
      .send({ nombre: 'Ana Pérez', email: 'ana@example.com' });

    assert.equal(response.status, 404);
    assert.equal(response.body.error.code, 'INSCRIPTION_NOT_FOUND');
  });

  it('responde 400 cuando el identificador de una inscripción tiene formato inválido', async () => {
    await crearTaller();
    const body = { nombre: 'Ana Pérez', email: 'ana@example.com' };
    const editar = await request(app)
      .put(`${rutaInscripcion()}/id-invalido`)
      .send(body);
    const baja = await request(app).delete(`${rutaInscripcion()}/id-invalido`);

    assert.equal(editar.status, 400);
    assert.equal(editar.body.error.code, 'INVALID_INSCRIPTION_ID');
    assert.equal(baja.status, 400);
    assert.equal(baja.body.error.code, 'INVALID_INSCRIPTION_ID');
  });

  it('da de baja una sola inscripción y libera un lugar', async () => {
    const taller = await crearTaller({ cupo: 3, inscriptos: [
      { nombre: 'Ana Pérez', email: '  Ana@Example.com  ' },
      { nombre: 'Duplicada', email: 'ana@example.com' },
      { nombre: 'Luis Díaz', email: 'luis@example.com' }
    ] });
    const inscripcionId = taller.inscriptos[0]._id.toString();

    const response = await request(app).delete(`${rutaInscripcion()}/${inscripcionId}`);

    assert.equal(response.status, 200);
    assert.equal(response.body.data.lugaresDisponibles, 1);
    const { inscriptos } = await Taller.findById(tallerId).lean();
    assert.equal(inscriptos.length, 2);
    assert.equal(inscriptos.filter(({ email }) => email.trim().toLowerCase() === 'ana@example.com').length, 1);
  });

  it('responde 404 al dar de baja una inscripción inexistente', async () => {
    await crearTaller();
    const response = await request(app).delete(`${rutaInscripcion()}/65a000000000000000000099`);

    assert.equal(response.status, 404);
    assert.equal(response.body.error.code, 'INSCRIPTION_NOT_FOUND');
  });

  it('limita a cero la disponibilidad de talleres con datos heredados inconsistentes', async () => {
    await Taller.collection.insertOne({
      _id: new mongoose.Types.ObjectId(tallerId),
      nombre: 'Taller excedido',
      descripcion: 'Registro heredado excedido.',
      cupo: 1,
      inscriptos: [
        { _id: new mongoose.Types.ObjectId(), nombre: 'Ana', email: 'ana@example.com' },
        { _id: new mongoose.Types.ObjectId(), nombre: 'Luis', email: 'luis@example.com' }
      ],
      fechaInicio: new Date('2027-03-15T12:00:00.000Z')
    });

    const response = await request(app).get(rutaInscripcion());

    assert.equal(response.status, 200);
    assert.equal(response.body.data.lugaresDisponibles, 0);
    assert.equal(response.body.data.inscriptos.length, 2);
  });

  it('dos bajas concurrentes de la misma inscripción solo eliminan una vez', async () => {
    const taller = await crearTaller({
      cupo: 2,
      inscriptos: [{ nombre: 'Ana', email: 'ana@example.com' }]
    });
    const inscripcionId = taller.inscriptos[0]._id.toString();

    const responses = await Promise.all([
      request(app).delete(`${rutaInscripcion()}/${inscripcionId}`),
      request(app).delete(`${rutaInscripcion()}/${inscripcionId}`)
    ]);

    assert.deepEqual(responses.map(({ status }) => status).sort(), [200, 404]);
    assert.equal((await Taller.findById(tallerId).lean()).inscriptos.length, 0);
  });
});
