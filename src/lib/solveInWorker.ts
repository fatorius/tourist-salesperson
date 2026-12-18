import type { SolveInput, SolveOutput } from './tsp'

/** Runs the solver off the main thread so the loading animation stays smooth. */
export function solveInWorker(input: SolveInput): Promise<SolveOutput> {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL('./tsp.worker.ts', import.meta.url), { type: 'module' })
    worker.onmessage = (event: MessageEvent<SolveOutput>) => {
      resolve(event.data)
      worker.terminate()
    }
    worker.onerror = (event) => {
      reject(new Error(event.message || 'Route solver crashed'))
      worker.terminate()
    }
    worker.postMessage(input)
  })
}
