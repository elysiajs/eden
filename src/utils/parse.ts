const isISO8601 =
    /(\d{4}-[01]\d-[0-3]\dT[0-2]\d:[0-5]\d:[0-5]\d\.\d+([+-][0-2]\d:[0-5]\d|Z))|(\d{4}-[01]\d-[0-3]\dT[0-2]\d:[0-5]\d:[0-5]\d([+-][0-2]\d:[0-5]\d|Z))|(\d{4}-[01]\d-[0-3]\dT[0-2]\d:[0-5]\d([+-][0-2]\d:[0-5]\d|Z))/
const isFormalDate =
    /(?:Sun|Mon|Tue|Wed|Thu|Fri|Sat)\s(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s\d{2}\s\d{4}\s\d{2}:\d{2}:\d{2}\sGMT(?:\+|-)\d{4}\s\([^)]+\)/
const isShortenDate =
    /^(?:(?:(?:(?:0?[1-9]|[12][0-9]|3[01])[/\s-](?:0?[1-9]|1[0-2])[/\s-](?:19|20)\d{2})|(?:(?:19|20)\d{2}[/\s-](?:0?[1-9]|1[0-2])[/\s-](?:0?[1-9]|[12][0-9]|3[01]))))(?:\s(?:1[012]|0?[1-9]):[0-5][0-9](?::[0-5][0-9])?(?:\s[AP]M)?)?$/

/**
 * - `true` or `undefined`: turn any string that looks like a date into a Date
 * - `false`: keep every string
 * - function: called with each string, return a Date to use it or null to keep the string
 */
export type ParseDate = boolean | ((value: string) => Date | null | undefined)

export const isNumericString = (message: string) =>
    message.trim().length !== 0 && !Number.isNaN(Number(message))

export const parseStringifiedDate = (
    value: any,
    options?: { parseDate?: ParseDate }
) => {
    if (typeof value !== 'string') return null
    if (options?.parseDate === false) return null

    // Remove quote from stringified date
    const temp = value.replace(/"/g, '')

    if (typeof options?.parseDate === 'function') {
        const date = options.parseDate(temp)

        return date && !Number.isNaN(date.getTime()) ? date : null
    }

    if (
        isISO8601.test(temp) ||
        isFormalDate.test(temp) ||
        isShortenDate.test(temp)
    ) {
        const date = new Date(temp)

        if (!Number.isNaN(date.getTime())) return date
    }

    return null
}

export const isStringifiedObject = (value: string) => {
    const start = value.charCodeAt(0)
    const end = value.charCodeAt(value.length - 1)

    return (start === 123 && end === 125) || (start === 91 && end === 93)
}

export const parseStringifiedObject = (
    data: string,
    options?: { parseDate?: ParseDate }
) =>
    JSON.parse(data, (_, value) => {
        const date = parseStringifiedDate(value, options)

        if (date) {
            return date
        }

        return value
    })

export const parseStringifiedValue = (
    value: string,
    options?: { parseDate?: ParseDate }
) => {
    if (!value) return value
    if (isNumericString(value)) return +value
    if (value === 'true') return true
    if (value === 'false') return false

    if (options?.parseDate !== false) {
        const date = parseStringifiedDate(value, options)
        if (date) return date
    }

    if (isStringifiedObject(value)) {
        try {
            return parseStringifiedObject(value, options)
        } catch {}
    }

    return value
}

export const parseMessageEvent = (
    event: MessageEvent,
    options?: { parseDate?: ParseDate }
) => {
    const messageString = event.data.toString()

    return messageString === 'null'
        ? null
        : parseStringifiedValue(messageString, options)
}
