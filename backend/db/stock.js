// The most copies of one book that are out on the SAME day, from start up to (not including) end.
// A day can only get busier when a booking starts, so those are the only days to check.
const HELD = "status IN ('confirmed','active')";

export const peakSql = (book, start, end, skip = "0") => `(
  SELECT (SELECT COUNT(*)::int FROM bookings k
          WHERE k.book_id = ${book} AND k.id <> ${skip} AND k.${HELD}
            AND k.start_date <= d.day AND k.end_date > d.day) AS n
  FROM (SELECT ${start} AS day
        UNION SELECT s.start_date FROM bookings s
        WHERE s.book_id = ${book} AND s.id <> ${skip} AND s.${HELD}
          AND s.start_date > ${start} AND s.start_date < ${end}) d
  ORDER BY n DESC LIMIT 1)`;
