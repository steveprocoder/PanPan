/* Helper, not on class diagram · base class of every entity model: defaults, validate, toJSON and fromJSON, all read from its schema */
import { isISODate, isISODateTime } from '../util/dates.js';

/**
 * Every entity model extends Model and sets two statics:
 *   static schema = FoodBatchSchema;     the single list of its fields (ARCHITECTURE.md section 4)
 *   static collection = 'foodBatches';   where LocalRepository keeps its records
 * A model never declares its fields itself: the schema does, so a new datapoint is one schema line.
 *
 * Field types: id, text, int, number, bool, date ('YYYY-MM-DD'), datetime (ISO 8601), enum (values),
 * ref (to: class name, holds that class's id), list (of: item type), map (plain object), object (of: class name).
 * Options: required, default, min, max, values, to, of, card, fromRelationship.
 */
export class Model {
  static schema = {};
  static collection = '';

  constructor(data = {}) {
    for (const [name, field] of Object.entries(this.constructor.schema)) {
      this[name] = data[name] !== undefined ? copy(data[name]) : defaultFor(field);
    }
  }

  /** Every problem with this record, as short sentences. An empty list means it is valid. */
  validate() {
    const errors = [];
    for (const [name, field] of Object.entries(this.constructor.schema)) {
      const value = this[name];
      if (value === null || value === undefined || value === '') {
        if (field.required) errors.push(`${name} is required`);
        continue;
      }
      const typeError = checkType(name, field, value);
      if (typeError) {
        errors.push(typeError);
        continue;
      }
      if (field.min !== undefined && value < field.min) errors.push(`${name} must be at least ${field.min}`);
      if (field.max !== undefined && value > field.max) errors.push(`${name} must be at most ${field.max}`);
      if (field.type === 'list' && field.required && value.length === 0) errors.push(`${name} needs at least one item`);
    }
    return errors;
  }

  /** A plain object with exactly the schema's fields. */
  toJSON() {
    const json = {};
    for (const name of Object.keys(this.constructor.schema)) json[name] = copy(this[name]);
    return json;
  }

  /** A new model from a plain object (a seed row or a saved record). */
  static fromJSON(json) {
    return new this(json);
  }
}

function defaultFor(field) {
  if (field.default !== undefined) return copy(field.default);
  if (field.type === 'bool') return false;
  if (field.type === 'list') return [];
  if (field.type === 'map') return {};
  return null;
}

function copy(value) {
  return value !== null && typeof value === 'object' ? structuredClone(value) : value;
}

const isPlainObject = (v) => typeof v === 'object' && v !== null && !Array.isArray(v);

const CHECKS = {
  id: (v) => typeof v === 'string',
  text: (v) => typeof v === 'string',
  ref: (v) => typeof v === 'string',
  int: (v) => Number.isInteger(v),
  number: (v) => typeof v === 'number' && Number.isFinite(v),
  bool: (v) => typeof v === 'boolean',
  date: (v) => isISODate(v),
  datetime: (v) => isISODateTime(v),
  map: isPlainObject,
  object: isPlainObject,
};

function checkType(name, field, value) {
  if (field.type === 'enum') {
    return field.values?.includes(value) ? null : `${name} must be one of ${(field.values ?? []).join(', ')}`;
  }
  if (field.type === 'list') {
    if (!Array.isArray(value)) return `${name} must be a list`;
    const itemCheck = CHECKS[field.of];
    if (itemCheck && !value.every(itemCheck)) return `${name} must hold only ${field.of} values`;
    return null;
  }
  const check = CHECKS[field.type];
  if (!check) return `${name} has an unknown type '${field.type}'`;
  return check(value) ? null : `${name} must be ${field.type}`;
}
