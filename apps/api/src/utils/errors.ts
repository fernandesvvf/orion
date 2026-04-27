export class AppError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly statusCode: number,
    public readonly details?: Record<string, string[]>,
  ) {
    super(message)
    this.name = this.constructor.name
  }
}

export class ValidationError extends AppError {
  constructor(message: string, details?: Record<string, string[]>) {
    super('VALIDATION_ERROR', message, 422, details)
  }
}

export class NotFoundError extends AppError {
  constructor(message: string) {
    super('NOT_FOUND', message, 404)
  }
}

export class InternalError extends AppError {
  constructor(message = 'Erro interno do servidor') {
    super('INTERNAL_ERROR', message, 500)
  }
}

export class AgentError extends AppError {
  constructor(message = 'Falha ao processar a pergunta') {
    super('AGENT_ERROR', message, 502)
  }
}

export class JwtError extends AppError {
  constructor(message = 'Token inválido ou expirado') {
    super('JWT_ERROR', message, 401)
  }
}
