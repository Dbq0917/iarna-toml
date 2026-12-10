'use strict'
const TomlDate = require('./toml-date.js')

class Time extends TomlDate {
  constructor (value) {
    super(value, TomlDate.parseTime)
    this.isTime = true
  }
}

module.exports = value => {
  const date = new Time(value)
  /* istanbul ignore if */
  if (isNaN(date)) {
    throw new TypeError('Invalid Datetime')
  } else {
    return date
  }
}
