import assert from 'node:assert/strict';
import { it } from 'node:test';
import Taller from '../../src/models/Taller.js';
import { registrarInscripcion } from '../../src/services/tallerService.js';

it('aplica la exclusión case-insensitive de emails en la actualización atómica y escapa metacaracteres', async () => {
  const originalFindOneAndUpdate = Taller.findOneAndUpdate;
  let capturedFilter;
  let capturedUpdate;

  Taller.findOneAndUpdate = async (filter, update) => {
    capturedFilter = filter;
    capturedUpdate = update;
    return {
      _id: '65a000000000000000000001',
      cupo: 3,
      inscriptos: [{ email: 'a.b+tag@example.com' }]
    };
  };

  try {
    await registrarInscripcion('65a000000000000000000001', {
      nombre: 'Ana',
      email: 'A.B+tag@Example.com'
    });

    const emailPredicate = capturedFilter.inscriptos.$not.$elemMatch.email;
    assert.equal(emailPredicate.$regex, '^\\s*a\\.b\\+tag@example\\.com\\s*$');
    assert.equal(emailPredicate.$options, 'i');
    assert.equal(capturedFilter.$expr.$lt[0].$size.$ifNull[0], '$inscriptos');
    assert.deepEqual(capturedUpdate, {
      $push: { inscriptos: { nombre: 'Ana', email: 'a.b+tag@example.com' } }
    });
  } finally {
    Taller.findOneAndUpdate = originalFindOneAndUpdate;
  }
});
