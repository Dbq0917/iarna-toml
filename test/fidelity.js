'use strict'
const test = require('tap').test
const assert = require('assert')
const {Readable} = require('stream')
const TOML = require('../toml.js')

const lossless = `us = 1979-05-27T07:32:00.999999Z
offset = 1979-05-27T00:32:00.999999-07:00
date = 1979-05-27
time = 07:32:00.123456
local = 1979-05-27T07:32:00.123456
big = 9223372036854775807
values = [1979-05-27, 1979-05-27T07:32:00.999999-07:00, 9223372036854775807]
`

test('lossless values survive a round trip', t => {
  const parsed = TOML.parse(lossless)
  const output = TOML.stringify(parsed)
  const reparsed = TOML.parse(output)

  t.is(parsed.us.toISOString(), '1979-05-27T07:32:00.999999Z')
  t.is(parsed.offset.toISOString(), '1979-05-27T00:32:00.999999-07:00')
  t.is(parsed.date.toISOString(), '1979-05-27')
  t.is(parsed.time.toISOString(), '07:32:00.123456')
  t.is(parsed.local.toISOString(), '1979-05-27T07:32:00.123456')
  t.is(parsed.big, global.BigInt('9223372036854775807'))
  t.doesNotThrow(() => JSON.stringify(parsed))
  t.same(JSON.parse(JSON.stringify(parsed)).big, '9223372036854775807')
  t.doesNotThrow(() => assert.deepStrictEqual(reparsed, parsed))
  t.end()
})

test('serialized services stay within the size budget', t => {
  let source = ''
  for (let ii = 0; ii < 2000; ++ii) {
    source += `[service_${String(ii).padStart(4, '0')}]\n` +
      `name = "service-${ii}"\n` +
      'port = 8000\n' +
      'host = "127.0.0.1"\n' +
      'enabled = true\n' +
      'weight = 1.5\n'
  }
  const output = TOML.stringify(TOML.parse(source))
  t.ok(output.length <= source.length * 1.002, `${output.length} <= ${source.length * 1.002}`)
  t.doesNotThrow(() => assert.deepStrictEqual(TOML.parse(output), TOML.parse(source)))
  t.end()
})

test('all input paths report the same error location', t => {
  const source = 'ok = 1\n[section]\nkey = 1\nbad = [\n'
  const locate = err => ({line: err.line, col: err.col, pos: err.pos})
  const expected = (() => {
    try {
      TOML.parse(source)
    } catch (err) {
      return locate(err)
    }
  })()

  Promise.all([
    TOML.parse.async(source, {blocksize: 7}).then(() => null, locate),
    TOML.parse.stream(Readable.from([source.slice(0, 7), source.slice(7)])).then(() => null, locate),
    new Promise(resolve => {
      const parser = TOML.parse.stream()
      parser.once('error', err => resolve(locate(err)))
      parser.resume()
      parser.end(source)
    })
  ]).then(locations => {
    locations.forEach(location => t.same(location, expected))
    t.end()
  }, t.end)
})
