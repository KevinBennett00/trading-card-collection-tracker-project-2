'use strict';

const maxFormBytes = 16 * 1024;

/** An input error with an HTTP status and a message suitable for the user. */
class FormRequestError extends Error {
  constructor(status, message) {
    super(message);
    this.name = 'FormRequestError';
    this.status = status;
  }
}

/**
 * Reads a standard browser form as text fields, buffering at most 16 KiB.
 * Rejects other content types and oversized bodies before any changes are saved.
 * @param {import('node:http').IncomingMessage} request Form submission.
 * @returns {Promise<URLSearchParams>} Decoded form fields.
 * @throws {FormRequestError} The request is not a supported form or is too large.
 */
async function readFormBody(request) {
  const contentType = request.headers['content-type']?.split(';', 1)[0].trim().toLowerCase();
  if (contentType !== 'application/x-www-form-urlencoded') {
    throw new FormRequestError(415, 'Use the form on the collection website to submit changes.');
  }
  if (Number(request.headers['content-length']) > maxFormBytes) {
    throw new FormRequestError(413, 'The form is too large. Shorten the card fields and try again.');
  }

  const chunks = [];
  let byteLength = 0;
  for await (const chunk of request.iterator({ destroyOnReturn: false })) {
    byteLength += chunk.length;
    if (byteLength > maxFormBytes) {
      // Stop collecting data and let the caller drain the rest of the stream.
      break;
    }
    chunks.push(chunk);
  }
  if (byteLength > maxFormBytes) {
    throw new FormRequestError(413, 'The form is too large. Shorten the card fields and try again.');
  }

  return new URLSearchParams(Buffer.concat(chunks).toString('utf8'));
}

module.exports = { FormRequestError, readFormBody };
