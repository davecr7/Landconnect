import test from 'node:test'
import assert from 'node:assert/strict'
import mongoose from 'mongoose'
import { Property } from '../src/models/Property.js'
import { VerificationRequest } from '../src/models/VerificationRequest.js'
import { isValidDocumentContent } from '../src/modules/verifications/verification.routes.js'

test('properties default to an unsubmitted document-review status', () => {
  const property = new Property()
  assert.equal(property.verificationStatus, 'not_submitted')
})

test('verification requests keep storage identifiers excluded from normal queries', () => {
  const documentSchema = VerificationRequest.schema.path('documents').schema
  assert.equal(documentSchema.path('publicId').options.select, false)
})

test('verification requests reject unsupported decision statuses', async () => {
  const verification = new VerificationRequest({
    property: new mongoose.Types.ObjectId(),
    seller: new mongoose.Types.ObjectId(),
    status: 'approved'
  })
  await assert.rejects(verification.validate(), error => {
    assert.ok(error.errors.status)
    return true
  })
})

test('document validation checks file signatures against the declared type', () => {
  assert.equal(isValidDocumentContent({
    mimetype: 'application/pdf',
    buffer: Buffer.from('%PDF-1.7')
  }), true)
  assert.equal(isValidDocumentContent({
    mimetype: 'application/pdf',
    buffer: Buffer.from('not a PDF')
  }), false)
  assert.equal(isValidDocumentContent({
    mimetype: 'image/webp',
    buffer: Buffer.from('RIFF0000WEBP')
  }), true)
})
