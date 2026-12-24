const log = require('./ai-log.cjs');

async function record(dir, context, diagnostic) {
  if (diagnostic.kind === 'response') {
    context.response = diagnostic;
    // Successful requests keep metadata only, including when a repair follows.
    return log.append(dir, {
      requestId: context.requestId,
      operation: context.operation,
      startedAt: context.startedAt,
      metadata: context.metadata,
      contextChars: context.contextChars,
      questionChars: context.questionChars,
      ...diagnostic
    }, { secrets: context.secrets || [] });
  }
  return log.append(dir, { ...context, ...diagnostic, secrets: undefined }, { secrets: context.secrets || [] });
}

module.exports = { record };
