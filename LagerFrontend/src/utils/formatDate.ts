// API:et sparar tider i UTC men skickar dem utan tidszon. Utan "Z" tolkar webbläsaren dem som lokal tid
// och visar fel klockslag, så vi lägger till "Z" när tidszonen saknas.
function parseUtc(value: string): Date {
  const hasZone = /Z$|[+-]\d{2}:\d{2}$/.test(value)
  return new Date(hasZone ? value : `${value}Z`)
}

export function formatTimestamp(value: string): string {
  return parseUtc(value).toLocaleString('sv-SE', { dateStyle: 'short', timeStyle: 'short' })
}

// Är tidpunkten idag (enligt datorns lokala tid)?
export function isToday(value: string): boolean {
  return parseUtc(value).toDateString() === new Date().toDateString()
}
