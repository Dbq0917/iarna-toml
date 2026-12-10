'use strict'
module.exports = parseStream

const stream = require('stream')
const TOMLParser = require('./lib/toml-parser.js')
const prettyError = require('./parse-pretty-error.js')

function parseStream (stm) {
  if (stm) {
    return parseReadable(stm)
  } else {
    return parseTransform(stm)
  }
}

function parseReadable (stm) {
  const parser = new TOMLParser()
  let source = ''
  stm.setEncoding('utf8')
  return new Promise((resolve, reject) => {
    let readable
    let ended = false
    let errored = false
    function finish () {
      ended = true
      if (readable) return
      try {
        resolve(parser.finish())
      } catch (err) {
        reject(prettyError(err, source))
      }
    }
    function error (err) {
      errored = true
      reject(err)
    }
    stm.once('end', finish)
    stm.once('error', error)
    readNext()

    function readNext () {
      readable = true
      let data
      while ((data = stm.read()) !== null) {
        source += data
        try {
          parser.parse(data)
        } catch (err) {
          return error(prettyError(err, source))
        }
      }
      readable = false
      /* istanbul ignore if */
      if (ended) return finish()
      /* istanbul ignore if */
      if (errored) return
      stm.once('readable', readNext)
    }
  })
}

function parseTransform () {
  const parser = new TOMLParser()
  let source = ''
  return new stream.Transform({
    objectMode: true,
    transform (chunk, encoding, cb) {
      try {
        const encodingName = encoding === 'buffer' ? 'utf8' : encoding
        const data = typeof chunk === 'string' ? chunk : chunk.toString(encodingName)
        source += data
        parser.parse(data)
        cb()
      } catch (err) {
        cb(prettyError(err, source))
      }
    },
    flush (cb) {
      try {
        this.push(parser.finish())
        cb()
      } catch (err) {
        cb(prettyError(err, source))
      }
    }
  })
}
