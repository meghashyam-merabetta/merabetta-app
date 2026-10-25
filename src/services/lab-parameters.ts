import { request } from './customer-api';

type ParameterResponse = { data: { name: string; parameters: string[] }[]; parameter?: number };
const cache = new Map<string, { expires: number; promise: Promise<ParameterResponse> }>();
export function loadLabParameters(code: string): Promise<ParameterResponse> {
  const cached = cache.get(code);
  if (cached && cached.expires > Date.now()) return cached.promise;
  const promise = request<ParameterResponse>(`/redcliffe/packages/${encodeURIComponent(code)}/parameters`)
    .catch(error => { cache.delete(code); throw error; });
  cache.set(code, { expires: Date.now() + 60000, promise });
  return promise;
}
export function labParameterCount(response: ParameterResponse) {
  return typeof response.parameter === 'number' && Number.isInteger(response.parameter) && response.parameter >= 0
    ? response.parameter : response.data.reduce((sum, group) => sum + group.parameters.length, 0);
}
