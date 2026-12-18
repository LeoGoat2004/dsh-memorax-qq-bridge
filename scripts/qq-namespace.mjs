#!/usr/bin/env node
import { teamNamespaceForGroup } from '../src/qq-session.js'

const groupOpenId = process.argv[2]
if (!groupOpenId) {
  console.error('Usage: node scripts/qq-namespace.mjs <groupOpenId>')
  process.exitCode = 1
} else {
  console.log(teamNamespaceForGroup(groupOpenId))
}
