import { request } from './customer-api';

export type HealthiansDetails = {
  name: string; parameters: string[]; parameterCount?: number | null; parameterNames?: string;
  description?: string; fasting?: string; reportTime?: string;
  recommendedGender?: string; recommendedAge?: string; sampleType?: string;
};
type ParameterResponse = { data: { name: string; parameters: string[] }[]; parameter?: number; details?: HealthiansDetails };
const knownCounts = new Map<string, number>();
/** Last count loaded this session, so a card scrolled back into view does not flicker. */
export const knownLabParameterCount = (code?: string, labId = 'redcliffe') => code ? knownCounts.get(`${labId}:${code}`) ?? null : null;
const cache = new Map<string, { expires: number; promise: Promise<ParameterResponse> }>();
export function loadLabParameters(code: string, labId = 'redcliffe'): Promise<ParameterResponse> {
  const key = `${labId}:${code}`;
  const cached = cache.get(key);
  if (cached && cached.expires > Date.now()) return cached.promise;
  const promise = labId === 'healthians'
    ? request<{ data: HealthiansDetails }>(`/healthians/products/${encodeURIComponent(code)}`)
        .then(({ data }) => ({ data: (data.parameters || []).map(name => ({ name, parameters: [name] })), parameter: data.parameterCount ?? data.parameters?.length ?? 0, details: data }))
    : request<ParameterResponse>(`/redcliffe/packages/${encodeURIComponent(code)}/parameters`);
  const safePromise = promise.then(response => { knownCounts.set(key, labParameterCount(response)); return response; }).catch(error => { cache.delete(key); throw error; });
  cache.set(key, { expires: Date.now() + 60000, promise: safePromise });
  return safePromise;
}
export function labParameterCount(response: ParameterResponse) {
  return typeof response.parameter === 'number' && Number.isInteger(response.parameter) && response.parameter >= 0
    ? response.parameter : response.data.reduce((sum, group) => sum + group.parameters.length, 0);
}
