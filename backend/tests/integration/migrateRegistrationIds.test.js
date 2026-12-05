import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import Taller from '../../src/models/Taller.js';
import { isLocalMongoUri } from '../../src/utils/localMongoUri.js';
import { migrateRegistrationIds } from '../../src/utils/migrateRegistrationIds.js';

let mongoServer;

before(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
});

after(async () => {
  await mongoose.disconnect();
  await mongoServer?.stop();
});

describe('migrateRegistrationIds', () => {
  it('solo considera locales los hosts loopback de MongoDB', () => {
    assert.equal(isLocalMongoUri('mongodb://localhost:27017/talleres'), true);
    assert.equal(isLocalMongoUri('mongodb://127.0.0.1:27017/talleres'), true);
    assert.equal(isLocalMongoUri('mongodb://[::1]:27017/talleres'), true);
    assert.equal(isLocalMongoUri('mongodb+srv://cluster.example.net/talleres'), false);
    assert.equal(isLocalMongoUri('mongodb://localhost.example.net/talleres'), false);
    assert.equal(isLocalMongoUri('not-a-uri'), false);
  });

  it('adds IDs only to legacy registrations and is idempotent', async () => {
    const existingId = new mongoose.Types.ObjectId();
    const inserted = await Taller.collection.insertOne({
      nombre: 'Taller heredado',
      descripcion: 'Con inscripciones anteriores.',
      cupo: 5,
      fechaInicio: new Date('2027-03-15T12:00:00.000Z'),
      inscriptos: [
        { _id: existingId, nombre: 'Ada', email: 'ada@example.com' },
        { nombre: 'Grace', email: 'grace@example.com', apellido: 'Hopper' },
        { nombre: 'Katherine', email: 'katherine@example.com' }
      ]
    });

    const firstRun = await migrateRegistrationIds();
    const migrated = await Taller.collection.findOne({ _id: inserted.insertedId });

    assert.deepEqual(firstRun, { documentsUpdated: 1, registrationsUpdated: 2 });
    assert.deepEqual(migrated.inscriptos.map(({ nombre }) => nombre), ['Ada', 'Grace', 'Katherine']);
    assert.deepEqual(migrated.inscriptos.map(({ email }) => email), [
      'ada@example.com',
      'grace@example.com',
      'katherine@example.com'
    ]);
    assert.equal(migrated.inscriptos[0]._id.toString(), existingId.toString());
    assert.equal(migrated.inscriptos[1].apellido, 'Hopper');
    assert.ok(migrated.inscriptos.every(({ _id }) => _id instanceof mongoose.Types.ObjectId));

    const idsBeforeSecondRun = migrated.inscriptos.map(({ _id }) => _id.toString());
    const secondRun = await migrateRegistrationIds();
    const afterSecondRun = await Taller.collection.findOne({ _id: inserted.insertedId });

    assert.deepEqual(secondRun, { documentsUpdated: 0, registrationsUpdated: 0 });
    assert.deepEqual(afterSecondRun.inscriptos.map(({ _id }) => _id.toString()), idsBeforeSecondRun);
  });
});
