import test from 'node:test'
import assert from 'node:assert/strict'
import mongoose from 'mongoose'
import { ConsultantProfile } from '../src/models/Consultant.js'

test('consultant profiles default to a private, unsubmitted review state', () => {
  const profile = new ConsultantProfile({
    user: new mongoose.Types.ObjectId(),
    headline: 'Land surveyor'
  })
  assert.equal(profile.reviewStatus, 'not_submitted')
  assert.equal(profile.reviewNote, '')
})

test('consultant profile review status is constrained to known states', async () => {
  const profile = new ConsultantProfile({
    user: new mongoose.Types.ObjectId(),
    headline: 'Land surveyor',
    reviewStatus: 'approved'
  })
  await assert.rejects(profile.validate(), error => {
    assert.ok(error.errors.reviewStatus)
    return true
  })
})
