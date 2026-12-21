import assert from 'node:assert/strict'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { normalizeBaseUrl, normalizeConfig } from '../dist/src/config.js'
import { resolveProjectBinding } from '../dist/src/binding-registry.js'
import { findQqGroupForSession, teamNamespaceForGroup } from '../dist/src/qq-session.js'

async function setup({ bindSecond = false } = {}) {
  const dir = await mkdtemp(join(tmpdir(), 'memorax-qq-bridge-'))
  const prefsPath = join(dir, 'model-prefs.json')
  const registryPath = join(dir, 'bindings.json')
  const nsA = teamNamespaceForGroup('GROUP_A')
  const nsB = teamNamespaceForGroup('GROUP_B')
  await writeFile(prefsPath, JSON.stringify({
    sessionIds: {
      'qqbot:123:group:GROUP_A': 'session-a',
      'qqbot:123:group:GROUP_B': 'session-b',
    },
  }))
  const bindings = {
    [nsA]: { projectId: 'project-a', projectName: 'Project A', credentialRef: 'KEY_A' },
  }
  if (bindSecond) {
    bindings[nsB] = { projectId: 'project-b', projectName: 'Project B', credentialRef: 'KEY_B' }
  }
  await writeFile(registryPath, JSON.stringify({ version: 1, defaultNamespace: nsA, bindings }))
  const config = normalizeConfig({ registryPath, qqPrefsPath: prefsPath })
  return { dir, prefsPath, registryPath, config, nsA, nsB }
}

test('normalises the official base URL', () => {
  assert.equal(normalizeBaseUrl('https://platform.memoraxai.com/'), 'https://platform.memoraxai.com')
  assert.equal(normalizeBaseUrl('https://platform.memoraxai.com/v1/'), 'https://platform.memoraxai.com')
})

test('maps a QQ group deterministically to an opaque namespace', () => {
  const first = teamNamespaceForGroup('GROUP_A')
  assert.equal(first, teamNamespaceForGroup('GROUP_A'))
  assert.match(first, /^t4-qqgroup-[0-9a-f]{16}$/)
  assert.equal(first.includes('GROUP_A'), false)
  assert.notEqual(first, teamNamespaceForGroup('GROUP_B'))
})

test('reads the group from dsh-qqbot sessionIds without another group store', async () => {
  const { dir, prefsPath } = await setup()
  try {
    assert.equal(await findQqGroupForSession('session-a', prefsPath), 'GROUP_A')
    assert.equal(await findQqGroupForSession('session-b', prefsPath), 'GROUP_B')
    assert.equal(await findQqGroupForSession('unknown-session', prefsPath), undefined)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test('a QQ group resolves to exactly its own project and credential reference', async () => {
  const { dir, config, nsA } = await setup()
  try {
    const target = await resolveProjectBinding({ sessionId: 'session-a', config })
    assert.deepEqual(target, {
      namespace: nsA,
      source: 'qq-group',
      projectId: 'project-a',
      projectName: 'Project A',
      credentialRef: 'KEY_A',
    })
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test('an unbound QQ group fails closed instead of sharing Project A', async () => {
  const { dir, config } = await setup()
  try {
    await assert.rejects(
      () => resolveProjectBinding({ sessionId: 'session-b', config }),
      /尚未绑定 MemoraX 项目和该项目的专属 API Key/,
    )
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test('the local Web fallback uses the registry defaultNamespace, not a hard-coded group', async () => {
  const { dir, config, nsA } = await setup()
  try {
    const target = await resolveProjectBinding({ sessionId: 'web-session', config })
    assert.equal(target.namespace, nsA)
    assert.equal(target.source, 'default')
    assert.equal(target.projectId, 'project-a')
    assert.equal(target.credentialRef, 'KEY_A')
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test('a binding registry missing a credential ref is rejected', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'memorax-qq-bridge-'))
  try {
    const registryPath = join(dir, 'bindings.json')
    await writeFile(registryPath, JSON.stringify({
      version: 1,
      defaultNamespace: 't4-qqgroup-0000000000000000',
      bindings: {
        't4-qqgroup-0000000000000000': { projectId: 'project-a', projectName: 'Project A' },
      },
    }))
    const config = normalizeConfig({
      registryPath,
      qqPrefsPath: join(dir, 'missing-prefs.json'),
    })
    await assert.rejects(
      () => resolveProjectBinding({ sessionId: 'web-session', config }),
      /尚未绑定 MemoraX 项目和该项目的专属 API Key/,
    )
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})
