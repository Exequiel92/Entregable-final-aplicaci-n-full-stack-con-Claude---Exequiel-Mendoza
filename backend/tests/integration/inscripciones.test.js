import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, it } from 'node:test';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import request from 'supertest';

const tallerId = '65a000000000000000000001';
let mongoServer;
let app;
let Taller;

before(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
  ({ default: app } = await import('../../src/app.js'));
  ({ default: Taller } = await import('../../src/models/Taller.js'));
});

beforeEach(async () => {
  await Taller.deleteMany({});
});

after(async () => {
  await mongoose.disconnect();
  await mongoServer?.stop();
});

async function crearTaller({ cupo = 3, inscriptos = [] } = {}) {
  return Taller.create({
    _id: tallerId,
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
    assert.deepEqual(tallerGuardado.inscriptos[1], {
      nombre: 'Ana María',
      email: 'ana@example.com'
    });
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
