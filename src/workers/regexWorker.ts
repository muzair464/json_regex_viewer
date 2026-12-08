import { executeRegexSync, type RegexWorkerRequest, type RegexWorkerResponse } from '../utils/regex';

self.onmessage = (event: MessageEvent<RegexWorkerRequest>) => {
  const { requestId, ...params } = event.data;
  const result = executeRegexSync(params);
  const response: RegexWorkerResponse = { requestId, result };
  self.postMessage(response);
};
