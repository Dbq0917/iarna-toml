'use strict'
const TomlDate = require('./toml-date.js')

class Date extends TomlDate {
  constructor (value) {
    super(value, TomlDate.parseDate)
    this.isDate = true
  }

  toDateString () {
    return this._toml
  }

  toLocaleDateString () {
    return this._toml
  }

  toLocaleString () {
    return this._toml
  }
}

module.exports = value => {
  const date = new Date(value)
  /* istanbul ignore if */
  if (isNaN(date)) {
    throw new TypeError('Invalid Datetime')
  } else {
    return date
  }
}
