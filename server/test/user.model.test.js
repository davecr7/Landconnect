import test from 'node:test'
import assert from 'node:assert/strict'
import { User } from '../src/models/User.js'

const profile = { name: 'Test User', email: 'test@example.com' }

test('new users receive the standard user role', () => {
  const user = new User({ ...profile, passwordHash: 'test-hash' })
  assert.deepEqual(user.roles, ['user'])
})

test('user requires a password or linked Google account', async () => {
  const user = new User(profile)
  await assert.rejects(user.validate(), error => {
    assert.equal(error.errors.passwordHash.message, 'A password or linked Google account is required')
    return true
  })
})

test('user can be created with a Google subject instead of a password', async () => {
  const user = new User({ ...profile, googleSubject: 'google-subject-id' })
  await assert.doesNotReject(user.validate())
})

test('existing users can update profile fields when credentials are not selected', async () => {
  const user = new User(profile)
  user.isNew = false
  user.bio = 'Profile update'
  await assert.doesNotReject(user.validate())
})
