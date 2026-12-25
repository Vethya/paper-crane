import mongoose, { type Schema } from 'mongoose'

/**
 * Registers a model, or reuses the registered one. A development server keeps
 * models across hot reloads, and Mongoose drops fields a schema lacks without
 * an error, so there the new schema always replaces the old one.
 */
export function defineModel<T>(name: string, schema: Schema<T>) {
  if (process.env.NODE_ENV === 'development')
    mongoose.model<T>(name, schema, undefined, { overwriteModels: true })
  return mongoose.models[name] ?? mongoose.model<T>(name, schema)
}
