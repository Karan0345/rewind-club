import { Placed } from "@/lib/api"

// PayU's signed form is only needed for a moment, so it's never saved.
let waiting: Placed | null = null
export const startPayment = (order: Placed) => { waiting = order }
export const currentPayment = () => waiting
