/** Only a line of backticks can close a report; backticks in JSON strings are evidence. */
export declare function closedAcceptanceReportFences(text: string): Generator<{
    start: number;
    end: number;
    explicit: boolean;
    body: string;
}, void, unknown>;
