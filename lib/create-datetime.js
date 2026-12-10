'use strict'
const TomlDate = require('./toml-date.js')

module.exports = value => {
  const date = new TomlDate(value, TomlDate.parseDateTime)
  /* istanbul ignore if */
  if (isNaN(date)) {
    throw new TypeError('Invalid Datetime')
  } else {
    return date
  }
}
