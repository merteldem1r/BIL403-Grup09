/**
 * Route'lardan fırlatılır; app.js'teki hata yakalayıcı bunu
 * `res.status(status).json({ error: message })` yanıtına çevirir.
 */
export class HttpError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}
