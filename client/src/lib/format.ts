// Meter → km med en decimal, som text. Samma omräkning visades på tre ställen.
export const formatKm = (meters: number) => `${Math.round(meters / 100) / 10} km`
