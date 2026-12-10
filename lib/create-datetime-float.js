'use strict'
const TomlDate = require('./toml-date.js')

class FloatingDateTime extends TomlDate {
  constructor (value) {
    super(value, TomlDate.parseDateTime)
    this.isFloating = true
  }
}

module.exports = value => {
  const date = new FloatingDateTime(value)
  /* istanbul ignore if */
  if (isNaN(date)) {
    throw new TypeError('Invalid Datetime')
  } else {
    return date
  }
}
