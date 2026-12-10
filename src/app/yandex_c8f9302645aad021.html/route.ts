/** Подтверждение прав на сайт в Яндекс.Вебмастере (файл-визитка). */
export const dynamic = 'force-static'

export function GET() {
  const body = `<html>
    <head>
        <meta http-equiv="Content-Type" content="text/html; charset=UTF-8">
    </head>
    <body>Verification: c8f9302645aad021</body>
</html>
`
  return new Response(body, {
    headers: { 'Content-Type': 'text/html; charset=utf-8' },
  })
}
