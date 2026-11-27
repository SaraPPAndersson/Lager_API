// Resultatet av en åtgärd i en ruta (ta ut, ändra artikel osv). Sidan visar meddelandet och hämtar om listan.
export interface ActionResult {
  message: string
  isError: boolean
}
