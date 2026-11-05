// D-087: the columns each admin list can be sorted by; the API accepts the same.

export const REPORT_SORTS = ["CREATED_AT", "REPORTED", "STATUS"] as const;

export const PLAYER_SORTS = ["NAME", "EMAIL", "CREATED_AT", "STATUS"] as const;

export const CLUB_SORTS = ["NAME", "CITY", "PLAYERS", "STATUS"] as const;

export const LOG_SORTS = ["CREATED_AT"] as const;
