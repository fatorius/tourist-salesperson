import { solveTrip, type SolveInput } from './tsp'

self.onmessage = (event: MessageEvent<SolveInput>) => {
  self.postMessage(solveTrip(event.data))
}
