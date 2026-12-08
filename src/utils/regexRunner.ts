import {
  executeRegexSync,
  type RegexWorkerRequest,
  type RegexWorkerResponse,
} from './regex';
import type { RegexExecutionResult } from '../types/playground';

const REGEX_TIMEOUT_MS = 300;

/**
 * Runs regex evaluation inside a dedicated Web Worker with a hard timeout guard.
 * If catastrophic backtracking occurs, the worker is terminated immediately so the UI never freezes.
 */
export class SafeRegexRunner {
  private worker: Worker | null = null;
  private latestRequestId = 0;

  private ensureWorker(): Worker | null {
    if (typeof Worker === 'undefined') {
      return null;
    }
    if (!this.worker) {
      this.worker = new Worker(new URL('../workers/regexWorker.ts', import.meta.url), {
        type: 'module',
      });
    }
    return this.worker;
  }

  private resetWorker(): void {
    if (this.worker) {
      this.worker.terminate();
      this.worker = null;
    }
  }

  public evaluate(params: Omit<RegexWorkerRequest, 'requestId'>): Promise<RegexExecutionResult> {
    const requestId = ++this.latestRequestId;
    const worker = this.ensureWorker();

    if (!worker) {
      return Promise.resolve(executeRegexSync(params));
    }

    return new Promise((resolve) => {
      let settled = false;

      const timer = window.setTimeout(() => {
        if (settled) return;
        settled = true;
        // Terminate hung worker to abort catastrophic backtracking
        this.resetWorker();
        resolve({
          valid: true,
          timedOut: true,
          error: `Evaluation aborted after ${REGEX_TIMEOUT_MS}ms (possible catastrophic backtracking). Simplify quantifiers or reduce input size.`,
          matches: [],
          durationMs: REGEX_TIMEOUT_MS,
        });
      }, REGEX_TIMEOUT_MS);

      const handleMessage = (event: MessageEvent<RegexWorkerResponse>) => {
        if (event.data.requestId !== requestId || settled) {
          return;
        }
        settled = true;
        window.clearTimeout(timer);
        worker.removeEventListener('message', handleMessage);
        worker.removeEventListener('error', handleError);
        resolve(event.data.result);
      };

      const handleError = (err: ErrorEvent) => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timer);
        worker.removeEventListener('message', handleMessage);
        worker.removeEventListener('error', handleError);
        this.resetWorker();
        resolve({
          valid: false,
          timedOut: false,
          error: err.message || 'Regex worker execution error',
          matches: [],
          durationMs: 0,
        });
      };

      worker.addEventListener('message', handleMessage);
      worker.addEventListener('error', handleError);

      const payload: RegexWorkerRequest = { requestId, ...params };
      worker.postMessage(payload);
    });
  }

  public dispose(): void {
    this.resetWorker();
  }
}
