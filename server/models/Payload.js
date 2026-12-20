const mongoose = require('mongoose');

const metadataSchema = new mongoose.Schema(
  {
    fileName: { type: String, required: true, trim: true, maxlength: 255 },
    mimeType: { type: String, required: true, trim: true, maxlength: 127 },
    originalSize: { type: Number, required: true, min: 0 },
    compressedSize: { type: Number, default: null, min: 0 },
  },
  { _id: false },
);

const VAULT_PIPELINE_IDS = ['hybrid-aes-gcm-rsa', 'hybrid-chacha-rsa'];

const payloadSchema = new mongoose.Schema(
  {
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    pipeline: {
      type: String,
      required: true,
      default: 'hybrid-aes-gcm-rsa',
      enum: VAULT_PIPELINE_IDS,
    },
    ciphertext: { type: String, required: true },
    iv: { type: String, required: true },
    authTag: { type: String, required: true },
    wrappedKey: { type: String, required: true },
    metadata: { type: metadataSchema, required: true },
  },
  { timestamps: true },
);

payloadSchema.index({ ownerId: 1, 'metadata.fileName': 1 }, { unique: true });

payloadSchema.methods.toListJSON = function toListJSON() {
  return {
    id: this._id.toString(),
    pipeline: this.pipeline || 'hybrid-aes-gcm-rsa',
    metadata: this.metadata,
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
  };
};

payloadSchema.methods.toEnvelopeJSON = function toEnvelopeJSON() {
  return {
    id: this._id.toString(),
    pipeline: this.pipeline || 'hybrid-aes-gcm-rsa',
    ciphertext: this.ciphertext,
    iv: this.iv,
    authTag: this.authTag,
    wrappedKey: this.wrappedKey,
    metadata: this.metadata,
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
  };
};

module.exports = mongoose.model('Payload', payloadSchema);