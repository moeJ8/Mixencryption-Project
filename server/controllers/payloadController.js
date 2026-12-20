const Payload = require('../models/Payload');
const { writeAuditLog } = require('../services/auditLogService');
const getClientIp = require('../utils/getClientIp');
const { createPayloadSchema } = require('../validators/payloadSchemas');

function assertOwner(payload, userId) {
  return payload.ownerId.toString() === userId;
}

async function createPayload(req, res, next) {
  try {
    const body = createPayloadSchema.parse(req.body);
    const duplicate = await Payload.exists({
      ownerId: req.user.id,
      'metadata.fileName': body.metadata.fileName,
    });
    if (duplicate) {
      return res.status(409).json({
        message: 'An envelope with that file name already exists in your Vault.',
      });
    }
    const doc = await Payload.create({
      ownerId: req.user.id,
      pipeline: body.pipeline,
      ciphertext: body.ciphertext,
      iv: body.iv,
      authTag: body.authTag,
      wrappedKey: body.wrappedKey,
      metadata: {
        fileName: body.metadata.fileName,
        mimeType: body.metadata.mimeType,
        originalSize: body.metadata.originalSize,
        compressedSize: body.metadata.compressedSize ?? null,
      },
    });

    await writeAuditLog({
      userId: req.user.id,
      action: 'ENCRYPT_PAYLOAD',
      ipAddress: getClientIp(req),
      status: 'SUCCESS',
      details: `payloadId=${doc._id.toString()}`,
    });

    return res.status(201).json(doc.toEnvelopeJSON());
  } catch (err) {
    return next(err);
  }
}

async function listPayloads(req, res, next) {
  try {
    const rows = await Payload.find({ ownerId: req.user.id })
      .sort({ createdAt: -1 })
      .select('metadata pipeline createdAt updatedAt');

    return res.json({
      items: rows.map((row) => row.toListJSON()),
    });
  } catch (err) {
    return next(err);
  }
}

async function getPayload(req, res, next) {
  try {
    const payload = await Payload.findById(req.params.id);
    if (!payload) {
      return res.status(404).json({ message: 'Payload not found.' });
    }
    if (!assertOwner(payload, req.user.id)) {
      return res.status(403).json({ message: 'Access denied.' });
    }
    return res.json(payload.toEnvelopeJSON());
  } catch (err) {
    return next(err);
  }
}

async function deletePayload(req, res, next) {
  try {
    const payload = await Payload.findById(req.params.id);
    if (!payload) {
      return res.status(404).json({ message: 'Payload not found.' });
    }
    if (!assertOwner(payload, req.user.id)) {
      return res.status(403).json({ message: 'Access denied.' });
    }

    const payloadId = payload._id.toString();
    await payload.deleteOne();

    await writeAuditLog({
      userId: req.user.id,
      action: 'PAYLOAD_DELETED',
      ipAddress: getClientIp(req),
      status: 'SUCCESS',
      details: `payloadId=${payloadId}`,
    });

    return res.status(204).send();
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  createPayload,
  listPayloads,
  getPayload,
  deletePayload,
};