import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, it } from 'node:test';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import request from 'supertest';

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
