import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, it } from 'node:test';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import Taller from '../../src/models/Taller.js';
import { seedTalleres, talleresIniciales } from '../../src/utils/seedTalleres.js';

let mongoServer;

before(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
});

beforeEach(async () => {
  await Taller.deleteMany({});
});

after(async () => {
  await mongoose.disconnect();
  await mongoServer?.stop();
});

describe('seedTalleres', () => {
  it('crea talleres iniciales con los campos requeridos y sin inscriptos', async () => {
    const resultado = await seedTalleres();
    const talleres = await Taller.find().sort({ nombre: 1 }).lean();

    assert.equal(resultado.upsertedCount, talleresIniciales.length);
    assert.equal(talleres.length, talleresIniciales.length);
    for (const taller of talleres) {
      assert.equal(typeof taller.nombre, 'string');
      assert.equal(typeof taller.descripcion, 'string');
      assert.ok(Number.isInteger(taller.cupo) && taller.cupo > 0);
      assert.ok(taller.fechaInicio instanceof Date);
      assert.deepEqual(taller.inscriptos, []);
    }
  });

  it('es idempotente y no sobrescribe cambios ni inscripciones existentes', async () => {
    await seedTalleres();
    const tallerExistente = await Taller.findOne({ nombre: talleresIniciales[0].nombre });
    await Taller.updateOne(
      { _id: tallerExistente._id },
      { $set: { cupo: 99, inscriptos: [{ nombre: 'Ana', email: 'ana@example.com' }] } }
    );

    const segundaEjecucion = await seedTalleres();
    const talleres = await Taller.find().lean();
    const conservado = await Taller.findById(tallerExistente._id).lean();

    assert.equal(segundaEjecucion.upsertedCount, 0);
    assert.equal(talleres.length, talleresIniciales.length);
    assert.equal(conservado.cupo, 99);
    assert.equal(conservado.inscriptos.length, 1);
  });
});
