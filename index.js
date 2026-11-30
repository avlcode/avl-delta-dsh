import { registerHooks } from 'node:module'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

const adapterURL = new URL('./adapter.js', import.meta.url).href

async function loadAdapter() {
  if (!process.versions.electron || !process.resourcesPath) return import(adapterURL)

  // Desktop ships the adapter's peer packages inside the application's ASAR.
  const hostURL = pathToFileURL(join(process.resourcesPath, 'app.asar', 'dsh', 'package.json')).href
  const hook = registerHooks({
    resolve(specifier, context, nextResolve) {
      if (context.parentURL === adapterURL &&
          (specifier.startsWith('@deepseek-ai/') || specifier.startsWith('@earendil-works/'))) {
        return nextResolve(specifier, { ...context, parentURL: hostURL })
      }
      return nextResolve(specifier, context)
    }
  })
  try {
    return await import(adapterURL)
  } finally {
    hook.deregister()
  }
}

const delta = await loadAdapter()

export const inject = ['loader', 'llm']
export function apply(ctx) {
  const ready = ctx.get('appReady')
  let stopped = false
  let restore
  async function activate() {
    if (stopped || restore) return
    const entry = [...ctx.loader.entries()].find(e => e.options.id === 'llm-pi-ai')
    if (!entry?.fiber || entry.disabled) throw Error('找不到已启用的 DSH 第三方模型适配器')
    const previous = entry.moduleNamespace
    const registry = entry.ctx.registry
    async function swap(module) {
      const old = entry.fiber
      const runtime = old.ctx.fiber.runtime
      if (runtime.fibers.length !== 1) throw Error('模型适配器有多个活动实例')
      registry.delete(runtime.callback)
      await old.ctx.fiber.await()
      if (module === delta && !ctx.get("landiDeltaHostSeat")) ctx.reflect.provide("landiDeltaHostSeat", {})
      const wrapper = registry.plugin(entry.loader.unwrapExports(module), entry.options.config)
      wrapper.ctx.fiber.entry = entry
      entry.fiber = wrapper
      entry.moduleNamespace = module
      await wrapper.ctx.fiber.await()
    }
    restore = async () => {
      if (entry.moduleNamespace === delta && entry.ctx.fiber.uid) await swap(previous)
    }
    try { await swap(delta) } catch (error) { await restore(); throw error }
  }
  let work = Promise.resolve()
  const start = () => { work = activate().catch(error => ctx.logger.error(error)) }
  const unsubscribe = ready?.onReady(start)
  if (!ready) ctx.on('ready', start)
  ctx.on('dispose', async () => {
    stopped = true
    unsubscribe?.()
    await work
    if (ctx.root.fiber.uid) await restore?.()
  })
}
