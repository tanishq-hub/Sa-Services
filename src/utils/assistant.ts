export type AssistantTarget = 'menu' | 'track' | 'consultation' | 'enquiry' | 'contact';
export function openAssistant(target: AssistantTarget, value = '') {
  window.dispatchEvent(new CustomEvent('sa:assistant', { detail: {target, value} }));
}
