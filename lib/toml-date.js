'use strict'
const NativeDate = global.Date

function daysInMonth (year, month) {
  if (month === 2) {
    return (year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0)) ? 29 : 28
  }
  return month === 4 || month === 6 || month === 9 || month === 11 ? 30 : 31
}

function validDate (year, month, day) {
  return month >= 1 && month <= 12 && day >= 1 && day <= daysInMonth(year, month)
}

function validTime (hour, minute, second) {
  return hour >= 0 && hour <= 23 && minute >= 0 && minute <= 59 && second >= 0 && second <= 60
}

function validOffset (offset) {
  if (offset == null || offset === '' || offset === 'Z') return true
  if (offset.length !== 6 || (offset[0] !== '+' && offset[0] !== '-') || offset[3] !== ':') return false
  const hour = Number(offset.slice(1, 3))
  const minute = Number(offset.slice(4, 6))
  return hour <= 23 && minute <= 59
}

function digits (value, start, length) {
  let result = 0
  for (let ii = start; ii < start + length; ++ii) {
    const char = value.charCodeAt(ii)
    if (char < 48 || char > 57) return -1
    result = result * 10 + char - 48
  }
  return result
}

function fractionAt (value, start) {
  if (value.charCodeAt(start) !== 46) return {fraction: '', end: start}
  let end = start + 1
  while (end < value.length) {
    const char = value.charCodeAt(end)
    if (char < 48 || char > 57) break
    ++end
  }
  if (end === start + 1) return null
  return {fraction: value.slice(start + 1, end), end: end}
}

function parseDate (value) {
  if (value.length !== 10 || value[4] !== '-' || value[7] !== '-') {
    throw new TypeError('Invalid Datetime')
  }
  const year = digits(value, 0, 4)
  const month = digits(value, 5, 2)
  const day = digits(value, 8, 2)
  if (!validDate(year, month, day)) throw new TypeError('Invalid Datetime')
  return {
    time: NativeDate.parse(value + 'T00:00:00.000Z'),
    kind: 'date',
    fraction: '',
    offset: ''
  }
}

function parseTime (value) {
  if (value.length < 8 || value[2] !== ':' || value[5] !== ':') {
    throw new TypeError('Invalid Datetime')
  }
  const hour = digits(value, 0, 2)
  const minute = digits(value, 3, 2)
  const second = digits(value, 6, 2)
  const fractional = fractionAt(value, 8)
  if (!fractional || fractional.end !== value.length ||
      !validTime(hour, minute, second)) {
    throw new TypeError('Invalid Datetime')
  }
  return {
    time: NativeDate.parse('0000-01-01T' + value + 'Z'),
    kind: 'time',
    fraction: fractional.fraction,
    offset: ''
  }
}

function parseDateTime (value) {
  if (value.length < 19 || value[4] !== '-' || value[7] !== '-' ||
      (value[10] !== 'T' && value[10] !== ' ') ||
      value[13] !== ':' || value[16] !== ':') {
    throw new TypeError('Invalid Datetime')
  }
  const year = digits(value, 0, 4)
  const month = digits(value, 5, 2)
  const day = digits(value, 8, 2)
  const hour = digits(value, 11, 2)
  const minute = digits(value, 14, 2)
  const second = digits(value, 17, 2)
  const fractional = fractionAt(value, 19)
  if (!fractional || !validDate(year, month, day) ||
      !validTime(hour, minute, second)) {
    throw new TypeError('Invalid Datetime')
  }
  const offset = value.slice(fractional.end)
  if (!validOffset(offset)) throw new TypeError('Invalid Datetime')
  return {
    time: NativeDate.parse(value + (offset ? '' : 'Z')),
    kind: offset ? 'datetime' : 'datetime-local',
    fraction: fractional.fraction,
    offset: offset
  }
}

class TomlDate extends NativeDate {
  constructor (value, parser) {
    const parsed = parser(value)
    super(parsed.time)
    /* istanbul ignore if */
    if (isNaN(this.getTime())) throw new TypeError('Invalid Datetime')
    this._toml = value
    this._tomlKind = parsed.kind
    this._tomlFraction = parsed.fraction
    this._tomlOffset = parsed.offset
  }

  toISOString () {
    return this._toml
  }

  toJSON () {
    return this._toml
  }

  toString () {
    return this._toml
  }
}

module.exports = TomlDate
module.exports.parseDate = parseDate
module.exports.parseTime = parseTime
module.exports.parseDateTime = parseDateTime
