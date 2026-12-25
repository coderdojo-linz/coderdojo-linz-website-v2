export type ErrorCode = 'invalid' | 'not_signed_in' | 'forbidden' | 'not_found' | 'conflict' | 'too_many' | 'server_error';

const STATUS: Record<ErrorCode, number> = {
  invalid: 400,
  not_signed_in: 401,
  forbidden: 403,
  not_found: 404,
  conflict: 409,
  too_many: 429,
  server_error: 500,
};

export type FieldErrors = Record<string, string>;

/** An expected problem. The message is German, because the forms show it as it is. */
export class ApiError extends Error {
  readonly code: ErrorCode;
  readonly fields: FieldErrors | undefined;

  constructor(code: ErrorCode, message: string, fields?: FieldErrors) {
    super(message);
    this.code = code;
    this.fields = fields;
  }

  toResponse(): Response {
    return Response.json({ error: { code: this.code, message: this.message, fields: this.fields } }, { status: STATUS[this.code] });
  }
}

/** D1 reports broken constraints only as text. It names the table and columns, never the index. */
export const isUniqueError = (error: unknown, column: string) => {
  for (let e = error; e instanceof Error; e = e.cause)
    if (e.message.includes('UNIQUE constraint failed') && e.message.includes(column)) return true;
  return false;
};

/** Never logs the request or the values of a query, because they can contain names and addresses. */
export function logError(where: string, error: unknown) {
  const reasons: string[] = [];
  for (let e = error; e instanceof Error; e = e.cause)
    reasons.push(e.message.startsWith('Failed query') ? 'Datenbankabfrage' : (e.message.split('\n')[0] ?? ''));
  console.error(where, reasons.join(' < '));
}
