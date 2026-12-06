import { AppError } from './AppError.js';

export function parsePositiveId(value, label = 'ID') {
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    throw new AppError(`${label} inválido.`, 400);
  }
  return parsed;
}
