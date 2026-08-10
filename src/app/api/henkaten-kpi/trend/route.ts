import { NextResponse } from 'next/server';
import { henkatenSql } from '@/db/henkaten';

export const dynamic = 'force-dynamic';

const MONTHS_ID = [
  'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
  'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des',
];

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const yearParam = searchParams.get('year');
    const currentYear = new Date().getFullYear();
    const targetYear = yearParam ? parseInt(yearParam, 10) : currentYear;

    // date_start is a TEXT column in YYYY-MM-DD format — slice the string
    // rather than casting, so malformed rows can't abort the whole query.
    const rows = await henkatenSql`
      SELECT
        left(date_start, 4)::int                     AS year,
        substring(date_start from 6 for 2)::int      AS month,
        COUNT(*)::int                                AS total
      FROM henkaten_records
      WHERE date_start IS NOT NULL
        AND trim(date_start) <> ''
        AND length(date_start) >= 10
      GROUP BY 1, 2
      ORDER BY 1 DESC, 2 ASC
    `;

    const availableYears = Array.from(new Set(rows.map((r) => r.year))).sort(
      (a, b) => b - a,
    );

    const yearData = rows.filter((r) => r.year === targetYear);

    const monthly = MONTHS_ID.map((monthStr, index) => {
      const found = yearData.find((r) => r.month === index + 1);
      return {
        month: monthStr,
        total: found ? found.total : 0,
      };
    });

    return NextResponse.json(
      { years: availableYears, data: monthly },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  } catch (err) {
    console.error('[GET /api/henkaten-kpi/trend]', err);
    return NextResponse.json(
      { years: [], data: [] },
      { status: 500 },
    );
  }
}
