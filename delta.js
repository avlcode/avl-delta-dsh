import { createHash } from 'node:crypto'

function message({ role, content, toolCallId }) {
  const result = { role, content: '' }
  if (role === 'tool') result.tool_call_id = toolCallId
  for (const block of content) {
    if (block.type === 'text') result.content += block.text
    else if (block.type === 'reasoning') result.reasoning_content = (result.reasoning_content || '') + block.text
    else if (block.type === 'tool-call') {
      const calls = result.tool_calls ??= []
      calls.push({ type: 'function', id: block.id, function: { name: block.name, arguments: block.arguments } })
    } else throw new Error('Unsupported Landi content: ' + block.type)
  }
  return result
}

function digest(messages) {
  return createHash('sha256').update(JSON.stringify(messages)).digest('hex')
}

export class DeltaClient {
  #refs = new Map()
  constructor(endpoint) {
    this.url = new URL(endpoint)
    const path = this.url.pathname.replace(/\/+$/, '')
    if (!path.endsWith('/v1/delta')) {
      this.url.pathname = path.endsWith('/v1') ? path + '/delta' : path + '/v1/delta'
    } else this.url.pathname = path
    if (!['https:', 'http:'].includes(this.url.protocol) || !this.url.pathname.endsWith('/v1/delta'))
      throw new Error('请输入有效的 HTTP(S) API 地址')
  }

  async *generate(options, token, requestHeaders = {}) {
    const headers = new Headers(requestHeaders)
    headers.set('content-type', 'application/json')
    if (token) headers.set('authorization', 'Bearer ' + token)
    const messages = options.messages.map(message)
    const system = [options.system]
    while (messages[0]?.role === 'system') system.push(messages.shift().content)
    const body = {
      model: options.model, messages, stream: false,
      system: system.filter(Boolean).join('\n\n') || undefined,
      tools: options.tools?.map(({name, description, parameters}) => ({type: 'function', function: {name, description, parameters}})),
      temperature: options.temperature, max_tokens: options.maxTokens, stop: options.stop
    }
    const key = options.sessionId && JSON.stringify([options.provider, options.sessionId, options.model, digest(headers.get('authorization'))])
    const cached = this.#refs.get(key)
    const prefix = cached?.messages
    const usePrefix = prefix && prefix.count <= messages.length && digest(messages.slice(0, prefix.count)) === prefix.hash
    const systemHash = body.system === undefined ? undefined : digest(body.system)
    const useSystem = cached?.system && cached.system.hash === systemHash
    const post = payload => fetch(this.url, {
      method: 'POST', headers, redirect: 'error', signal: options.signal,
      body: JSON.stringify(payload)
    })
    let response = await post({
      ...body,
      system: useSystem ? {$ref: cached.system.ref} : body.system,
      messages: usePrefix ? [{$ref: prefix.ref}, ...messages.slice(prefix.count)] : messages
    })
    let recovered = false
    if ((usePrefix || useSystem) && response.status === 409) {
      const error = await response.json()
      if (error.error?.type === 'delta_blocks_missing') {
        if (this.#refs.get(key) === cached) this.#refs.delete(key)
        response = await post(body)
        recovered = true
      }
    }
    if (!response.ok) throw new Error('澜砥 Delta HTTP ' + response.status)
    const data = await response.json()
    const choice = data.choices?.[0]
    const kind = { stop: 'stop', length: 'max-tokens', tool_calls: 'tool-calls' }[choice?.finish_reason]
    if (!kind || !choice.message) throw new Error('澜砥返回了无法解析的模型响应')
    const ref = response.headers.get('x-delta-messages-ref')
    const systemRef = response.headers.get('x-delta-system-ref')
    if (key) {
      const next = {
        messages: ref && messages.length ? {ref, count: messages.length, hash: digest(messages)} : undefined,
        system: systemRef && systemHash ? {ref: systemRef, hash: systemHash} : undefined
      }
      // A successful expansion confirms the incoming reference even if no new one is issued.
      if (!recovered) {
        if (!next.messages && usePrefix) next.messages = prefix
        if (!next.system && useSystem) next.system = cached.system
      }
      if (next.messages || next.system) {
        this.#refs.delete(key)
        this.#refs.set(key, next)
        if (this.#refs.size > 256) this.#refs.delete(this.#refs.keys().next().value)
      }
    }
    const reply = choice.message
    const blocks = []
    if (reply.reasoning_content) blocks.push({type: 'reasoning', text: reply.reasoning_content})
    if (reply.content) blocks.push({type: 'text', text: reply.content})
    for (const call of reply.tool_calls || []) blocks.push({type: 'tool-call', id: call.id, ...call.function})
    for (const [index, block] of blocks.entries()) {
      yield {type: 'block-start', index, blockType: block.type}
      if (block.type === 'tool-call') yield {type: 'tool-call-delta', index, id: block.id, name: block.name, argumentsDelta: block.arguments}
      else yield {type: block.type + '-delta', index, text: block.text}
      yield {type: 'block-end', index, block}
    }
    if (data.usage) {
      const cachedTokens = data.usage.prompt_tokens_details?.cached_tokens ?? data.usage.prompt_cache_hit_tokens ?? 0
      yield {type: 'usage', usage: {inputTokens: data.usage.prompt_tokens - cachedTokens, cacheReadTokens: cachedTokens, outputTokens: data.usage.completion_tokens}}
    }
    yield {type: 'finish', reason: {kind}}
  }
}

