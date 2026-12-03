/** Selects the data backend. `frappe` = authenticated AqarPro backend; `local` = browser-local prototype. */
export type DataMode = 'local' | 'frappe';
export const dataMode: DataMode = process.env.NEXT_PUBLIC_MAXPRO_DATA_MODE === 'frappe' ? 'frappe' : 'local';
export const isFrappeMode = dataMode === 'frappe';
