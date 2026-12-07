import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, it } from 'node:test';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import Taller from '../../src/models/Taller.js';
import { migrateWorkshopNames } from '../../src/utils/migrateWorkshopNames.js';

let mongoServer;

before(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
  await Taller.createCollection();
});

beforeEach(async () => {
  const indices = await Taller.collection.indexes();
  if (indices.some(({ name }) => name === 'nombre_normalizado_unique')) {
    await Taller.collection.dropIndex('nombre_normalizado_unique');
  }
  await Taller.collection.deleteMany({});
});

after(async () => {
  await mongoose.disconnect();
  await mongoServer?.stop();
});

describe('migrateWorkshopNames', () => {
  it('normaliza documentos existentes y es idempotente', async () => {
    await Taller.collection.insertMany([
      { nombre: '  Cerámica   Inicial ', descripcion: 'Descripción', cupo: 5, inscriptos: [] },
      { nombre: 'Dibujo', descripcion: 'Descripción', cupo: 5, inscriptos: [] }
    ]);

    const primera = await migrateWorkshopNames(Taller.collection);
    const segunda = await migrateWorkshopNames(Taller.collection);
    const documentos = await Taller.collection.find({}).sort({ nombre: 1 }).toArray();

    assert.equal(primera.documentsUpdated, 2);
    assert.equal(primera.indexName, 'nombre_normalizado_unique');
    assert.equal(segunda.documentsUpdated, 0);
    assert.deepEqual(documentos.map(({ nombreNormalizado }) => nombreNormalizado), [
      'cerámica inicial',
      'dibujo'
    ]);
    assert.deepEqual(documentos.map(({ nombre }) => nombre), ['  Cerámica   Inicial ', 'Dibujo']);
    const indice = (await Taller.collection.indexes())
      .find(({ name }) => name === 'nombre_normalizado_unique');
    assert.equal(indice.unique, true);
    assert.deepEqual(indice.partialFilterExpression, {
      nombreNormalizado: { $type: 'string' }
    });
  });

  it('detiene la migración ante nombres duplicados sin modificar documentos', async () => {
    await Taller.collection.insertMany([
      { nombre: 'Coro', descripcion: 'Mañana', cupo: 5, inscriptos: [] },
      { nombre: '  coro ', descripcion: 'Tarde', cupo: 5, inscriptos: [] }
    ]);

    await assert.rejects(migrateWorkshopNames(Taller.collection), /nombre\(s\) duplicado\(s\)/u);

    const documentos = await Taller.collection.find({}).toArray();
    assert.equal(documentos.every(({ nombreNormalizado }) => nombreNormalizado === undefined), true);
    assert.equal(await Taller.collection.indexes().then((indices) => (
      indices.some(({ name }) => name === 'nombre_normalizado_unique')
    )), false);
  });
});
